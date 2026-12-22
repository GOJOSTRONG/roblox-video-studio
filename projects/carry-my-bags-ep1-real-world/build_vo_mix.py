#!/usr/bin/env python3
"""
Slot-Locked Edge TTS Voiceover, Sidechain Audio Mixer & Active-Word Karaoke
Subtitle Generator for Blender 5.3 Cycles Shorts ('carry-my-bags-ep1-real-world').

- Synthesizes every spoken segment in blender/Timing.json using the locked
  channel voice: en-US-AndrewMultilingualNeural, +16% rate, +38Hz pitch, 1.09x sparkle lift.
- Places every segment at its exact [start, end] slot from Timing.json so spoken
  narration and word-level karaoke captions stay frame-locked to the 5,205-frame
  Blender animation with zero cut drift and zero bleed into silence drops.
- Mixes voiceover over the packed Review.flac music/SFX bed with FFmpeg sidechain
  ducking, masters to -14 LUFS / -1.65 dBTP (leaving 0.65 dB AAC headroom so final
  MP4 true peak stays <= -1.0 dBTP), and hard-zeroes all 3 silence drops to exact
  0.000000 RMS AFTER mastering.
- Emits both SRT and native 1080x1920 container-less active-word karaoke ASS
  subtitles styled in Lilita One (#FFFFFF / #FFE14D gold / #FF4264 crimson pop).
"""

import argparse
import asyncio
import hashlib
import json
import os
import re
import subprocess
import sys
import wave
from pathlib import Path

import numpy as np

SR = 48000
CH = 2

IMPACT_WORDS = {
    "TRASH", "BAGS", "REVOKED", "UNMEASURABLE", "ERROR", "LOCKED", "TWELVE",
    "FORTY", "POWER", "GOLDEN", "STRAY", "DOG", "NEVER", "WOKE", "PACK",
    "MULE", "INK", "QI", "SYSTEM", "CRIMSON", "KING", "CONTRACT", "BLAZING",
}


def clean_alnum(s):
    return re.sub(r"[^a-z0-9']+", "", (s or "").lower())


def fmt_srt_time(sec):
    ms = max(0, int(round(sec * 1000)))
    h, ms = divmod(ms, 3600000)
    m, ms = divmod(ms, 60000)
    s, ms = divmod(ms, 1000)
    return f"{h:02d}:{m:02d}:{s:02d},{ms:03d}"


def fmt_ass_time(sec):
    cs = max(0, int(round(sec * 100)))
    h, cs = divmod(cs, 360000)
    m, cs = divmod(cs, 6000)
    s, cs = divmod(cs, 100)
    return f"{h}:{m:02d}:{s:02d}.{cs:02d}"


def ass_escape(text):
    return (text or "").replace("\\", "\\\\").replace("{", "\\{").replace("}", "\\}")


def decode_audio(path, filter_str=None):
    cmd = ["ffmpeg", "-nostdin", "-v", "error", "-i", str(path)]
    if filter_str:
        cmd += ["-af", filter_str]
    cmd += ["-f", "s16le", "-ar", str(SR), "-ac", str(CH), "-"]
    raw = subprocess.check_output(cmd)
    return np.frombuffer(raw, dtype="<i2").copy().reshape(-1, CH)


def write_wav(path, pcm_i16):
    path.parent.mkdir(parents=True, exist_ok=True)
    with wave.open(str(path), "wb") as wf:
        wf.setnchannels(CH)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(pcm_i16.astype("<i2").tobytes())


def energy_bounds(pcm_i16, thresh_db=-42.0, win_s=0.01):
    n = len(pcm_i16)
    if n == 0:
        return 0, 0
    win = max(1, int(SR * win_s))
    thr = (10.0 ** (thresh_db / 20.0)) * 32767.0
    mono = np.abs(pcm_i16.astype(np.float32)).mean(axis=1)
    first = 0
    for i in range(0, n, win):
        if mono[i : i + win].mean() >= thr:
            first = max(0, i - int(SR * 0.012))
            break
    last = n
    for i in range(n - win, -1, -win):
        if mono[i : i + win].mean() >= thr:
            last = min(n, i + win + int(SR * 0.020))
            break
    if last <= first:
        return 0, n
    return first, last


async def synth_all_segments(segments, voice, default_rate, default_pitch, cache_dir):
    import edge_tts

    cache_dir.mkdir(parents=True, exist_ok=True)
    sem = asyncio.Semaphore(3)

    async def synth_one(seg):
        text = (seg.get("text") or "").strip()
        if not text:
            return seg["id"], None, []
        rate = seg.get("rate") or default_rate
        pitch = seg.get("pitch") or default_pitch
        key = hashlib.sha1(f"{voice}|{rate}|{pitch}|{text}".encode()).hexdigest()[:16]
        mp3 = cache_dir / f"{seg['id']}-{key}.mp3"
        meta = cache_dir / f"{seg['id']}-{key}.json"
        if mp3.exists() and meta.exists() and mp3.stat().st_size > 400:
            return seg["id"], mp3, json.loads(meta.read_text(encoding="utf-8"))
        async with sem:
            last_err = None
            for attempt in range(5):
                try:
                    comm = edge_tts.Communicate(
                        text, voice, rate=rate, pitch=pitch, boundary="WordBoundary"
                    )
                    words = []
                    with open(mp3, "wb") as f:
                        async for chunk in comm.stream():
                            if chunk["type"] == "audio":
                                f.write(chunk["data"])
                            elif chunk["type"] == "WordBoundary":
                                st = chunk["offset"] / 1e7
                                words.append(
                                    {
                                        "text": chunk["text"],
                                        "start": st,
                                        "end": st + chunk["duration"] / 1e7,
                                    }
                                )
                    if not words or mp3.stat().st_size < 400:
                        raise RuntimeError("empty TTS output")
                    meta.write_text(json.dumps(words, indent=2), encoding="utf-8")
                    print(f"  [tts] {seg['id']}: {len(words)} words", flush=True)
                    return seg["id"], mp3, words
                except Exception as exc:
                    last_err = exc
                    await asyncio.sleep(2.0 * (attempt + 1))
            raise RuntimeError(f"Edge TTS failed for {seg['id']}: {last_err}")

    results = await asyncio.gather(*(synth_one(s) for s in segments))
    return {sid: (mp3, words) for sid, mp3, words in results}


def attach_punctuation(words, text):
    toks = text.split()
    ci = 0
    out = []
    for w in words:
        raw = (w.get("text") or "").strip()
        kw = clean_alnum(raw)
        disp = raw
        if ci < len(toks):
            for j in range(ci, min(len(toks), ci + 4)):
                kt = clean_alnum(toks[j])
                if kt == kw or (kw and kw in kt):
                    disp = toks[j]
                    ci = j + 1
                    break
        w2 = dict(w)
        w2["display"] = disp
        out.append(w2)
    return out


def build_karaoke_chunks(words, silence_windows):
    chunks = []
    cur = []

    def flush():
        nonlocal cur
        if not cur:
            return
        st = cur[0]["start"]
        en = cur[-1]["end"]
        for sa, sb in silence_windows:
            if en > sa and st < sa:
                en = max(st + 0.08, sa - 0.03)
        chunks.append({"start": st, "end": en, "words": cur})
        cur = []

    for w in words:
        if cur:
            prev = cur[-1]
            same_seg = prev["seg"] == w["seg"]
            gap = w["start"] - prev["end"]
            cur_chars = sum(len(x["display"]) for x in cur) + len(cur)
            ends_sentence = prev["display"].endswith((".", "!", "?", "—", ":"))
            if (
                not same_seg
                or gap > 0.35
                or len(cur) >= 3
                or (cur_chars + len(w["display"]) > 22 and len(cur) >= 2)
                or ends_sentence
            ):
                flush()
        cur.append(w)
    flush()
    return chunks


def write_srt(chunks, srt_path):
    srt_path.parent.mkdir(parents=True, exist_ok=True)
    lines = []
    for idx, ch in enumerate(chunks, 1):
        txt = " ".join(w["display"] for w in ch["words"])
        lines.append(f"{idx}\n{fmt_srt_time(ch['start'])} --> {fmt_srt_time(ch['end'])}\n{txt}\n")
    srt_path.write_text("\n".join(lines), encoding="utf-8")


def write_karaoke_ass(chunks, ass_path):
    ass_path.parent.mkdir(parents=True, exist_ok=True)
    header = """[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
WrapStyle: 2
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Karaoke,Lilita One,66,&H00FFFFFF,&H004DE1FF,&H000D0807,&HAA000000,0,0,0,0,100,100,1,0,1,7,4,2,78,78,320,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
    events = []
    for ch in chunks:
        ws = ch["words"]
        total_chars = sum(len(w["display"]) for w in ws) + max(0, len(ws) - 1)
        scale_fit = min(100, int(100 * (21.0 / max(21.0, total_chars))))
        for i, w in enumerate(ws):
            st = w["start"]
            en = ws[i + 1]["start"] if i + 1 < len(ws) else ch["end"]
            if en <= st + 0.02:
                en = st + 0.04
            parts = []
            for j, tok in enumerate(ws):
                upper = tok["display"].upper()
                esc = ass_escape(upper)
                if j == i:
                    is_imp = clean_alnum(upper).upper() in IMPACT_WORDS
                    col = "&H006442FF&" if is_imp else "&H004DE1FF&"
                    pop = min(114, scale_fit + (10 if is_imp else 6))
                    parts.append(f"{{\\c{col}\\fscx{pop}\\fscy{pop}}}{esc}{{\\c&H00FFFFFF&\\fscx{scale_fit}\\fscy{scale_fit}}}")
                else:
                    parts.append(f"{{\\c&H00FFFFFF&\\fscx{scale_fit}\\fscy{scale_fit}}}{esc}")
            text_line = " ".join(parts)
            events.append(f"Dialogue: 0,{fmt_ass_time(st)},{fmt_ass_time(en)},Karaoke,,0,0,0,,{text_line}")
    ass_path.write_text(header + "\n".join(events) + "\n", encoding="utf-8")


def main():
    ap = argparse.ArgumentParser(description="Build slot-locked voiceover mix & karaoke captions")
    ap.add_argument("--timing", required=True, help="Path to blender/Timing.json")
    ap.add_argument("--bed", required=True, help="Path to Review.flac music/SFX bed")
    ap.add_argument("--out-dir", required=True, help="Output directory for master-mix.wav & vo-words.json")
    ap.add_argument("--srt-out", required=True, help="Output SRT path")
    ap.add_argument("--ass-out", required=True, help="Output ASS karaoke path")
    ap.add_argument("--voice", default="en-US-AndrewMultilingualNeural")
    ap.add_argument("--rate", default="+16%")
    ap.add_argument("--pitch", default="+38Hz")
    ap.add_argument("--skip-tts", action="store_true", help="Keep music/SFX bed only (no TTS)")
    args = ap.parse_args()

    timing_path = Path(args.timing).resolve()
    bed_path = Path(args.bed).resolve()
    out_dir = Path(args.out_dir).resolve()
    out_dir.mkdir(parents=True, exist_ok=True)
    cache_dir = out_dir / ".tts-cache"

    timing = json.loads(timing_path.read_text(encoding="utf-8"))
    duration = float(timing["duration"])
    total_samples = int(round(duration * SR))
    segments = timing["script"]
    silence_windows = [
        (float(s["start"]), float(s["end"]))
        for s in segments
        if s.get("silence") or s.get("silence_drop")
    ]

    if args.skip_tts:
        bed_pcm = decode_audio(bed_path)
        if len(bed_pcm) < total_samples:
            pad = np.zeros((total_samples - len(bed_pcm), CH), dtype="<i2")
            bed_pcm = np.vstack([bed_pcm, pad])
        else:
            bed_pcm = bed_pcm[:total_samples]
        for sa, sb in silence_windows:
            bed_pcm[int(round(sa * SR)) : int(round(sb * SR))] = 0
        write_wav(out_dir / "master-mix.wav", bed_pcm)
        print(f"[mix] Wrote BGM/SFX-only master-mix.wav ({duration:.2f}s)")
        return

    print(f"[tts] Synthesizing {sum(1 for s in segments if (s.get('text') or '').strip())} segments...", flush=True)
    synthed = asyncio.run(synth_all_segments(segments, args.voice, args.rate, args.pitch, cache_dir))

    vo_canvas = np.zeros((total_samples, CH), dtype=np.float32)
    all_words = []
    seg_report = []

    sparkle_filter = "asetrate=48000*1.09,aresample=48000,atempo=0.91743119"

    for idx, seg in enumerate(segments):
        text = (seg.get("text") or "").strip()
        if not text:
            continue
        mp3, raw_words = synthed[seg["id"]]
        s_start = float(seg["start"])
        s_end = float(seg["end"])
        next_is_silence = idx + 1 < len(segments) and bool(
            segments[idx + 1].get("silence") or segments[idx + 1].get("silence_drop")
        )
        guard = 0.08 if (next_is_silence or idx == len(segments) - 1) else min(0.24, float(seg.get("pause", 0.35)) * 0.55)
        max_slot = max(0.30, (s_end - s_start) - guard)

        pcm = decode_audio(mp3, sparkle_filter)
        a, b = energy_bounds(pcm)
        lead_s = a / SR
        trimmed = pcm[a:b]
        dur_s = len(trimmed) / SR

        tempo = 1.0
        if dur_s > max_slot:
            tempo = min(1.32, (dur_s / max_slot) * 1.01)
            filt = f"{sparkle_filter},atempo={tempo:.5f}"
            pcm2 = decode_audio(mp3, filt)
            a2, b2 = energy_bounds(pcm2)
            lead_s = a2 / SR
            trimmed = pcm2[a2:b2]
            dur_s = len(trimmed) / SR

        max_samp = int(round(max_slot * SR))
        if len(trimmed) > max_samp:
            trimmed = trimmed[:max_samp].copy()
            fade = min(400, len(trimmed))
            trimmed[-fade:] = (trimmed[-fade:].astype(np.float32) * np.linspace(1.0, 0.0, fade)[:, None]).astype("<i2")
            dur_s = len(trimmed) / SR

        pos0 = int(round(s_start * SR))
        pos1 = min(total_samples, pos0 + len(trimmed))
        if pos1 > pos0:
            vo_canvas[pos0:pos1] += trimmed[: pos1 - pos0].astype(np.float32)

        enriched = attach_punctuation(raw_words, text)
        for w in enriched:
            wst = max(0.0, (w["start"] / tempo) - lead_s)
            wen = max(wst + 0.04, (w["end"] / tempo) - lead_s)
            abs_st = min(s_start + max_slot - 0.04, s_start + wst)
            abs_en = min(s_start + max_slot, s_start + wen)
            all_words.append(
                {
                    "text": w["text"],
                    "display": w["display"],
                    "start": round(abs_st, 3),
                    "end": round(abs_en, 3),
                    "seg": seg["id"],
                }
            )
        seg_report.append(
            {"id": seg["id"], "start": s_start, "end": s_end, "speech_dur": round(dur_s, 3), "tempo": round(tempo, 3)}
        )
        print(f"  [slot] {seg['id']}: {s_start:.2f}-{s_end:.2f}s (speech {dur_s:.2f}s, tempo {tempo:.2f}x)", flush=True)

    vo_wav = out_dir / "vo-signature.wav"
    vo_i16 = np.clip(vo_canvas, -32767, 32767).astype("<i2")
    write_wav(vo_wav, vo_i16)

    # Mix voiceover + sidechain-ducked Review.flac + -14 LUFS / -1.65 dBTP mastering
    print("[mix] Sidechain-ducking BGM/SFX under narrator voice & mastering to -14 LUFS / -1.65 dBTP...", flush=True)
    fc = (
        "[0:a]highpass=f=85,acompressor=threshold=-18dB:ratio=2.8:attack=8:release=110:makeup=3dB,"
        "volume=1.18,asplit=2[vo_mix][vo_sc];"
        "[1:a]volume=0.82[bed_in];"
        "[bed_in][vo_sc]sidechaincompress=threshold=0.022:ratio=5.5:attack=25:release=260:makeup=1[bed_duck];"
        "[vo_mix][bed_duck]amix=inputs=2:duration=first:dropout_transition=0:normalize=0,"
        "loudnorm=I=-14:LRA=11:TP=-1.65,aresample=48000[out]"
    )
    raw_master = subprocess.check_output(
        [
            "ffmpeg", "-nostdin", "-v", "error",
            "-i", str(vo_wav),
            "-i", str(bed_path),
            "-filter_complex", fc,
            "-map", "[out]",
            "-t", f"{duration:.6f}",
            "-f", "s16le", "-ar", str(SR), "-ac", str(CH), "-",
        ]
    )
    master = np.frombuffer(raw_master, dtype="<i2").copy().reshape(-1, CH)
    if len(master) < total_samples:
        master = np.vstack([master, np.zeros((total_samples - len(master), CH), dtype="<i2")])
    else:
        master = master[:total_samples]

    # Enforce exact 0.000000 RMS silence drops AFTER loudnorm resampler
    for sa, sb in silence_windows:
        ia = max(0, int(round(sa * SR)))
        ib = min(total_samples, int(round(sb * SR)))
        ramp = min(480, ia)
        if ramp > 0:
            master[ia - ramp : ia] = (
                master[ia - ramp : ia].astype(np.float32) * np.linspace(1.0, 0.0, ramp)[:, None]
            ).astype("<i2")
        master[ia:ib] = 0
        ramp_out = min(480, total_samples - ib)
        if ramp_out > 0:
            master[ib : ib + ramp_out] = (
                master[ib : ib + ramp_out].astype(np.float32) * np.linspace(0.0, 1.0, ramp_out)[:, None]
            ).astype("<i2")
        peak = int(np.abs(master[ia:ib]).max()) if ib > ia else 0
        assert peak == 0, f"Silence drop {sa}-{sb} leaked peak={peak}"
        print(f"  [silence] {sa:.2f}-{sb:.2f}s verified RMS=0.000000", flush=True)

    master_wav = out_dir / "master-mix.wav"
    write_wav(master_wav, master)

    chunks = build_karaoke_chunks(all_words, silence_windows)
    write_srt(chunks, Path(args.srt_out))
    write_karaoke_ass(chunks, Path(args.ass_out))

    meta_out = {
        "duration": duration,
        "voice": args.voice,
        "segments": seg_report,
        "words": all_words,
        "karaoke_chunks": chunks,
        "silence_windows": silence_windows,
    }
    (out_dir / "vo-words.json").write_text(json.dumps(meta_out, indent=2), encoding="utf-8")
    print(f"[ok] Master audio: {master_wav} ({duration:.2f}s, {len(all_words)} words, {len(chunks)} karaoke chunks)")


if __name__ == "__main__":
    main()
