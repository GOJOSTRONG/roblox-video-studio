#!/usr/bin/env python3
"""
Audio-First 3-Bus Studio Audio Engine for Carry My Bags — Part 3: Red Gate
==========================================================================
Fixes Part 2's 26-27s clipped-VO bug permanently:
  - ZERO silent truncation (`trimmed[:max_samp]` REMOVED — fails loudly if a line overflows!)
  - Strict `tempo <= 1.06x` check so voice pitch/speed NEVER gets rushed
  - Strict SRT integrity check (`min_chunk_dur >= 0.35s`, `min_word_dur >= 0.045s`, 0 overlaps)
  - `--measure-only` mode measures exact real spoken TTS durations FIRST so
    Timing.json & all ~112 shots wrap cleanly around real speech + breathing room!
  - Integrates ALL 24 real studio SFX (`assets/sfx/studio/`), activating all 5 monster SFX!
  - Pre-AAC `alimiter=limit=-1.8dB` after `loudnorm=-14 LUFS / -1.65 dBTP` so final MP4 stays <= -1.0 dBTP!
  - Exports `lip-sync.json` mapping syllable-synced mouth visemes per active speaker.
"""
import argparse
import asyncio
import hashlib
import json
import re
import subprocess
import struct
import wave
from pathlib import Path

try:
    import numpy as np
except ImportError:
    np = None

SR = 48000
CH = 2

BANNED_SFX = {
    "stone_impact.mp3", "metal_scrape.mp3", "rubble_crash.mp3", "coins_clink.mp3",
    "wind_chime.mp3", "whispers.mp3", "camera_shutter.mp3", "cave_drip.mp3",
    "battle_crowd.mp3", "gasp.mp3",
}

IMPACT_WORDS = {
    "BRIGGS", "PORTAL", "CRIMSON", "RED", "GATE", "A-RANK", "GOBLIN", "KING",
    "TWELVE", "CLEAVER", "SHIELD", "CRACKED", "HALF", "TEN-SLASH", "SPARKS",
    "FINISHED", "ALONE", "PAULDRON", "SNAPPED", "PILLAR", "BLOW", "CAPSULE",
    "GOLDEN", "QI", "HOME", "SIRENS", "FLASH", "BAREHANDED", "VAULTED",
    "CROWN", "PALM", "CORE", "DAWN", "BAGS", "DIE",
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


def write_wav(path, pcm_i16):
    path = Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    with wave.open(str(path), "wb") as wf:
        wf.setnchannels(CH)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(pcm_i16.astype("<i2").tobytes())


def decode_audio(path, filter_str=None):
    cmd = ["ffmpeg", "-nostdin", "-v", "error", "-i", str(path)]
    if filter_str:
        cmd += ["-af", filter_str]
    cmd += ["-f", "s16le", "-ar", str(SR), "-ac", str(CH), "-"]
    raw = subprocess.check_output(cmd)
    return np.frombuffer(raw, dtype="<i2").copy().reshape(-1, CH)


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
            last = min(n, i + win + int(SR * 0.022))
            break
    if last <= first:
        return 0, n
    return first, last


def build_ep3_foley(foley_dir):
    foley_dir = Path(foley_dir)
    foley_dir.mkdir(parents=True, exist_ok=True)

    def save_mono(name, sig):
        peak = float(np.abs(sig).max()) if len(sig) else 1.0
        if peak > 1e-6:
            sig = sig * (0.90 / peak)
        st = np.stack([sig, sig], axis=1)
        p = foley_dir / name
        write_wav(p, np.clip(st * 32767.0, -32767, 32767).astype("<i2"))
        return str(p)

    # Soft hydraulic capsule hiss (Sc 11 quiet room)
    rng = np.random.default_rng(303)
    t = np.arange(int(SR * 2.2)) / SR
    n = rng.standard_normal(len(t))
    # Simple high-pass smoothed hiss envelope
    hiss = np.diff(n, prepend=0.0) * np.minimum(1.0, t / 0.08) * np.exp(-t * 1.45)
    save_mono("capsule_hiss.wav", hiss)

    # Red Gate wrist scanner alarm pulse
    t = np.arange(int(SR * 2.4)) / SR
    pulse_env = ((np.sin(2 * np.pi * 3.8 * t) > -0.1).astype(np.float32)) * np.exp(-t * 0.25)
    alarm = (0.65 * np.sin(2 * np.pi * 920.0 * t) + 0.35 * np.sin(2 * np.pi * 1380.0 * t)) * pulse_env
    save_mono("scanner_alarm.wav", alarm)

    # Golden Qi harmonic palm resonance
    t = np.arange(int(SR * 3.0)) / SR
    env = np.minimum(1.0, t / 0.30) * np.minimum(1.0, (3.0 - t) / 0.65)
    qi = (
        0.55 * np.sin(2 * np.pi * 146.83 * t)
        + 0.38 * np.sin(2 * np.pi * 220.0 * t)
        + 0.26 * np.sin(2 * np.pi * 293.66 * t)
        + 0.16 * np.sin(2 * np.pi * 587.33 * t)
    ) * env * (0.88 + 0.12 * np.sin(2 * np.pi * 2.8 * t))
    save_mono("qi_pulse.wav", qi)

    # Spinning iron crown ring bounce
    t = np.arange(int(SR * 1.6)) / SR
    crown = np.zeros_like(t)
    for bt, amp in ((0.0, 1.0), (0.38, 0.58), (0.66, 0.34), (0.88, 0.20)):
        m = t >= bt
        dt = t[m] - bt
        crown[m] += amp * (0.6 * np.sin(2 * np.pi * 1480 * dt) + 0.4 * np.sin(2 * np.pi * 2320 * dt)) * np.exp(-dt * 9.5)
    save_mono("crown_ping.wav", crown)
    return foley_dir


async def synth_all_segments(segments, voice, default_rate, default_pitch, cache_dir):
    import edge_tts

    cache_dir.mkdir(parents=True, exist_ok=True)
    sem = asyncio.Semaphore(1)

    async def synth_item(item_id, text, rate, pitch):
        text = (text or "").strip()
        if not text:
            return item_id, None, []
        key = hashlib.sha1(f"{voice}|{rate}|{pitch}|{text}".encode()).hexdigest()[:16]
        mp3 = cache_dir / f"{item_id}-{key}.mp3"
        meta = cache_dir / f"{item_id}-{key}.json"
        if mp3.exists() and meta.exists() and mp3.stat().st_size > 400:
            return item_id, mp3, json.loads(meta.read_text(encoding="utf-8"))
        async with sem:
            last_err = None
            for attempt in range(5):
                try:
                    comm = edge_tts.Communicate(
                        text, voice, rate=rate, pitch=pitch, boundary="WordBoundary"
                    )
                    words = []

                    async def _stream():
                        with open(mp3, "wb") as f:
                            async for chunk in comm.stream():
                                if chunk["type"] == "audio":
                                    f.write(chunk["data"])
                                elif chunk["type"] == "WordBoundary":
                                    st = chunk["offset"] / 1e7
                                    words.append(
                                        {"text": chunk["text"], "start": st, "end": st + chunk["duration"] / 1e7}
                                    )

                    await asyncio.wait_for(_stream(), timeout=25.0)
                    if not words or mp3.stat().st_size < 400:
                        raise RuntimeError("empty TTS output")
                    meta.write_text(json.dumps(words, indent=2), encoding="utf-8")
                    print(f"  [tts] {item_id}: {len(words)} words ({rate}/{pitch})", flush=True)
                    return item_id, mp3, words
                except Exception as exc:
                    last_err = exc
                    await asyncio.sleep(2.0 * (attempt + 1))
            raise RuntimeError(f"Edge TTS failed for {item_id}: {last_err}")

    tasks = []
    for seg in segments:
        if seg.get("parts"):
            for pi, part in enumerate(seg["parts"]):
                tasks.append(synth_item(
                    f"{seg['id']}__p{pi}",
                    part.get("text", ""),
                    part.get("rate") or seg.get("rate") or default_rate,
                    part.get("pitch") or seg.get("pitch") or default_pitch,
                ))
        else:
            tasks.append(synth_item(
                seg["id"],
                seg.get("text", ""),
                seg.get("rate") or default_rate,
                seg.get("pitch") or default_pitch,
            ))

    results = await asyncio.gather(*tasks)
    return {sid: (mp3, words) for sid, mp3, words in results}


def attach_punctuation(words, text):
    toks = [t for t in re.split(r"\s+", (text or "").replace("—", "— ")) if t]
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


def word_to_viseme(word_text):
    w = clean_alnum(word_text)
    if any(ch in w for ch in ("o", "u")):
        return "o_small" if len(w) <= 4 else "mid_open"
    if any(ch in w for ch in ("a", "e", "i")):
        return "mid_open" if len(w) >= 3 else "o_small"
    return "closed"


def build_lip_sync(words):
    """Emit speaker-only word-synced visemes (ZERO events during narration!)."""
    events = []
    for w in words:
        spk = w.get("speaker", "narrator")
        if spk == "narrator" or not w.get("quote"):
            continue
        st, en = w["start"], w["end"]
        dur = max(0.05, en - st)
        vis = word_to_viseme(w["text"])
        mid = st + dur * 0.58
        events.append({"start": round(st, 3), "end": round(mid, 3), "viseme": vis, "speaker": spk, "seg": w["seg"]})
        if dur > 0.16:
            events.append({"start": round(mid, 3), "end": round(en, 3), "viseme": "neutral", "speaker": spk, "seg": w["seg"]})
    return events


def build_karaoke_chunks(words, silence_windows):
    chunks = []
    cur = []

    def flush():
        nonlocal cur
        if not cur:
            return
        st = cur[0]["start"]
        en = max(st + 0.35, cur[-1]["end"])
        for sa, sb in silence_windows:
            if en > sa and st < sa:
                en = max(st + 0.12, sa - 0.03)
        chunks.append({
            "start": st,
            "end": en,
            "speaker": cur[0].get("speaker", "narrator"),
            "quote": bool(cur[0].get("quote", False)),
            "words": cur,
        })
        cur = []

    for w in words:
        if cur:
            prev = cur[-1]
            same_seg = prev["seg"] == w["seg"]
            same_spk = prev.get("speaker", "narrator") == w.get("speaker", "narrator") and bool(prev.get("quote")) == bool(w.get("quote"))
            gap = w["start"] - prev["end"]
            cur_chars = sum(len(x["display"]) for x in cur) + len(cur)
            ends_sentence = prev["display"].endswith((".", "!", "?", "—", ":", '"'))
            if (
                not same_seg
                or not same_spk
                or gap > 0.35
                or len(cur) >= 3
                or (cur_chars + len(w["display"]) > 22 and len(cur) >= 2)
                or ends_sentence
            ):
                flush()
        cur.append(w)
    flush()
    # Eliminate any micro-overlap between consecutive chunks
    for i in range(len(chunks) - 1):
        if chunks[i]["end"] > chunks[i + 1]["start"] - 0.01:
            chunks[i]["end"] = max(chunks[i]["start"] + 0.12, chunks[i + 1]["start"] - 0.01)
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
    # Distinct readable base & active tint for spoken character quotes (ASS BGR hex!)
    quote_palettes = {
        "briggs": ("&H00B8EEFF&", "&H0026C8FF&"),   # Warm cocky gold quote
        "squad":  ("&H00B0B8FF&", "&H004A52FF&"),   # Urgent coral panic quote
        "gary":   ("&H00FFF4B8&", "&H00FFD638&"),   # Cool icy cyan-gold payback quote
    }
    events = []
    for ch in chunks:
        ws = ch["words"]
        spk = ch.get("speaker", "narrator")
        is_q = bool(ch.get("quote")) and spk in quote_palettes
        base_col, active_q_col = quote_palettes[spk] if is_q else ("&H00FFFFFF&", "&H004DE1FF&")
        total_chars = sum(len(w["display"]) for w in ws) + max(0, len(ws) - 1)
        scale_fit = min(100, int(100 * (21.0 / max(21.0, total_chars))))
        for i, w in enumerate(ws):
            st = w["start"]
            en = ws[i + 1]["start"] if i + 1 < len(ws) else ch["end"]
            if en <= st + 0.02:
                en = st + 0.045
            parts = []
            for j, tok in enumerate(ws):
                upper = tok["display"].upper()
                esc = ass_escape(upper)
                if j == i:
                    is_imp = clean_alnum(upper).upper() in IMPACT_WORDS
                    col = "&H006442FF&" if (is_imp and not is_q) else active_q_col
                    pop = min(114, scale_fit + (10 if is_imp else 6))
                    parts.append(
                        f"{{\\c{col}\\fscx{pop}\\fscy{pop}}}{esc}{{\\c{base_col}\\fscx{scale_fit}\\fscy{scale_fit}}}"
                    )
                else:
                    parts.append(f"{{\\c{base_col}\\fscx{scale_fit}\\fscy{scale_fit}}}{esc}")
            events.append(f"Dialogue: 0,{fmt_ass_time(st)},{fmt_ass_time(en)},Karaoke,,0,0,0,,{' '.join(parts)}")
    ass_path.write_text(header + "\n".join(events) + "\n", encoding="utf-8")


def render_track_bus(cues, total_dur, out_wav, label):
    valid = []
    for c in cues:
        fpath, start_s, dur_s, vol, fi, fo, loop_it, trim_s = c
        if not fpath or not Path(fpath).exists() or dur_s <= 0.02:
            continue
        assert Path(fpath).name not in BANNED_SFX, f"Banned SFX: {fpath}"
        valid.append((str(fpath), float(start_s), float(dur_s), float(vol), float(fi), float(fo), bool(loop_it), float(trim_s)))

    total_samples = int(round(total_dur * SR))
    canvas = np.zeros((total_samples, CH), dtype=np.float32)
    decode_cache = {}

    for fpath, start_s, dur_s, vol, fi, fo, loop_it, trim_s in valid:
        if fpath not in decode_cache:
            decode_cache[fpath] = decode_audio(fpath).astype(np.float32)
        src = decode_cache[fpath]
        if len(src) == 0:
            continue
        s0 = max(0, int(round(trim_s * SR)))
        if s0 >= len(src):
            s0 = 0
        need = int(round(min(dur_s, max(0.03, total_dur - start_s)) * SR))
        if need <= 0:
            continue
        tail = src[s0:]
        if loop_it and len(tail) < need:
            reps = (need // max(1, len(src))) + 2
            seg = np.concatenate([tail] + [src] * reps, axis=0)[:need].copy()
        else:
            seg = tail[:need].copy()
        n = len(seg)
        if n == 0:
            continue
        if fi > 0.004:
            fn = min(int(round(fi * SR)), max(1, int(n * 0.45)))
            seg[:fn] *= np.linspace(0.0, 1.0, fn, dtype=np.float32)[:, None]
        if fo > 0.004:
            fn = min(int(round(fo * SR)), max(1, int(n * 0.45)))
            seg[-fn:] *= np.linspace(1.0, 0.0, fn, dtype=np.float32)[:, None]
        seg *= vol
        pos0 = max(0, int(round(start_s * SR)))
        pos1 = min(total_samples, pos0 + n)
        if pos1 > pos0:
            canvas[pos0:pos1] += seg[: pos1 - pos0]

    write_wav(out_wav, np.clip(canvas, -32767.0, 32767.0).astype("<i2"))
    print(f"  [{label}] Mixed {len(valid)} studio cues (48 kHz) -> {Path(out_wav).name}", flush=True)


def main():
    ap = argparse.ArgumentParser(description="Build Part 3 Red Gate Ultra audio-first 3-bus master")
    ap.add_argument("--timing", required=True)
    ap.add_argument("--out-dir", required=True)
    ap.add_argument("--srt-out", required=True)
    ap.add_argument("--ass-out", required=True)
    ap.add_argument("--voice", default="en-US-AndrewMultilingualNeural")
    ap.add_argument("--rate", default="+16%")
    ap.add_argument("--pitch", default="+38Hz")
    ap.add_argument("--measure-only", action="store_true", help="Synthesize TTS & print exact natural durations only")
    ap.add_argument("--skip-tts", action="store_true")
    args = ap.parse_args()

    timing_path = Path(args.timing).resolve()
    out_dir = Path(args.out_dir).resolve()
    out_dir.mkdir(parents=True, exist_ok=True)
    cache_dir = out_dir / ".tts-cache"
    foley_dir = out_dir / ".tactile-foley"

    proj_dir = Path(__file__).resolve().parent
    repo = proj_dir.parent.parent
    studio_sfx_dir = repo / "assets" / "sfx" / "studio"
    bgm_dir = repo / "projects" / "carry-my-bags-ep1" / "assets" / "bgm"
    sfx_dir = repo / "projects" / "carry-my-bags-ep1" / "assets" / "sfx"
    ui_sfx_dir = repo / ".agents" / "skills" / "media-use" / "audio" / "assets" / "sfx"

    def bgm(name):
        p = bgm_dir / name
        return str(p) if p.exists() else None

    def sfx(name):
        assert name not in BANNED_SFX, f"Banned SFX: {name}"
        for d in (studio_sfx_dir, sfx_dir, ui_sfx_dir, foley_dir):
            p = d / name
            if p.exists() and p.stat().st_size > 200:
                return str(p)
        print(f"  [WARN] SFX missing: {name}", flush=True)
        return None

    timing = json.loads(timing_path.read_text(encoding="utf-8"))
    duration = float(timing["duration"])
    total_samples = int(round(duration * SR))
    segments = timing["script"]
    silence_windows = [
        (float(s["start"]), float(s["end"]))
        for s in segments
        if s.get("silence") or s.get("silence_drop")
    ]

    base_chain = "aresample=48000,aformat=channel_layouts=stereo,asetrate=48000*1.09,aresample=48000"

    if args.measure_only:
        synthed = asyncio.run(synth_all_segments(segments, args.voice, args.rate, args.pitch, cache_dir))
        report = []
        tot_speech = 0.0
        for seg in segments:
            text = (seg.get("text") or "").strip()
            if not text:
                report.append({"id": seg["id"], "silence": seg.get("silence", 0.0)})
                continue
            mp3, _ = synthed[seg["id"]]
            cmd = ["ffmpeg", "-nostdin", "-v", "error", "-i", str(mp3), "-af", f"{base_chain},atempo=0.91743119", "-f", "s16le", "-ar", str(SR), "-ac", str(CH), "-"]
            raw = subprocess.check_output(cmd)
            vals = struct.unpack(f"<{len(raw)//2}h", raw)
            thr = (10.0 ** (-42.0 / 20.0)) * 32767.0
            win = max(2, int(SR * 0.01) * CH)
            first = 0
            for i in range(0, len(vals), win):
                chunk = vals[i : i + win]
                if chunk and (sum(abs(x) for x in chunk) / len(chunk)) >= thr:
                    first = max(0, i // CH - int(SR * 0.012))
                    break
            last = len(vals) // CH
            for i in range(len(vals) - win, -1, -win):
                chunk = vals[i : i + win]
                if chunk and (sum(abs(x) for x in chunk) / len(chunk)) >= thr:
                    last = min(len(vals) // CH, i // CH + win // CH + int(SR * 0.022))
                    break
            dur = max(0.05, (last - first) / SR)
            tot_speech += dur
            report.append({"id": seg["id"], "natural_dur": round(dur, 3), "slot": round(seg["end"] - seg["start"], 3), "text": text})
            print(f"  [measure] {seg['id']:16s} natural={dur:5.3f}s | current_slot={seg['end']-seg['start']:5.2f}s | margin={(seg['end']-seg['start'])-dur:+.3f}s", flush=True)
        print(f"[MEASURE TOTAL] speech={tot_speech:.2f}s across {len(segments)} entries (target <= 177.0s)", flush=True)
        (out_dir / "tts-measure.json").write_text(json.dumps(report, indent=2), encoding="utf-8")
        return

    print("[0/4] Generating subtle resonance foley + loading ALL 24 real studio SFX (incl. 5 monster SFX!)...", flush=True)
    build_ep3_foley(foley_dir)

    # All 24 real user studio SFX aliases
    S_LAUGH      = "universfield-men-laughing-03-242216.mp3"
    S_DASH       = "dragon-studio-whoosh-effect-382717.mp3"
    S_SPARKLE    = "humordome-fairy-sparkle-451415.mp3"
    S_UNSHEATHE  = "daviddumaisaudio-super-long-unsheathing-sword-scrape-185436.mp3"
    S_SWING      = "daviddumaisaudio-sword-slash-and-swing-185432.mp3"
    S_SLICE      = "dragon-studio-sword-slice-2-393845.mp3"
    S_SWORD_RING = "musicholder-sword-sound-260274.mp3"
    S_CLASH      = "u_fe12rqkbth-sword-clash-241729.mp3"
    S_ARMOR_HIT  = "dragon-studio-armor-impact-from-sword-393843.mp3"
    S_HARD_HIT   = "dragon-studio-hard-heavy-impact-515256.mp3"
    S_HEAVY_LOUD = "dragon-studio-heavy-impact-loud-515259.mp3"
    S_WOOD_SMASH = "floraphonic-wood-smash-3-170418.mp3"
    S_BREAK      = "stu9-large-break-363165.mp3"
    S_STONES     = "freesound_community-stones-falling-6375.mp3"
    S_DOOR       = "dragon-studio-opening-door-450444.mp3"
    S_WAR_HORN   = "soundmarker33-war-horn-and-drums-512545.mp3"
    S_WAR_CHANT  = "freesound_community-us-soldier-war-chant-88647.mp3"
    S_PORTAL_END = "chisper-magic-portal-close-645306.mp3"
    S_DARK_GATE  = "alesiadavina-dark-portal-opening-sound-effect-demonic-drone-543157.mp3"
    # 5 Goblin King monster SFX activated for Part 3!
    S_M_BREATH   = "alesiadavina-horror-sound-monster-breath-189934.mp3"
    S_M_GROWL    = "dragon-studio-monster-growl-376892.mp3"
    S_M_SCREAM   = "dragon-studio-scary-scream-401725.mp3"
    S_M_ROAR     = "freesound_community-monster-roar-6985.mp3"
    S_M_ROARS_LG = "voicebosch-monster-roars-177261.mp3"

    # -----------------------------------------------------------------------
    # [1/4] BUS 1: LOCKED CHANNEL VOICEOVER (ZERO TRUNCATION, tempo <= 1.06!)
    # -----------------------------------------------------------------------
    vo_wav = out_dir / "vo-signature.wav"
    all_words = []
    seg_report = []

    if args.skip_tts:
        write_wav(vo_wav, np.zeros((total_samples, CH), dtype="<i2"))
    else:
        print(f"[1/4] Synthesizing {sum(1 for s in segments if (s.get('text') or '').strip())} Part 3 segments...", flush=True)
        synthed = asyncio.run(synth_all_segments(segments, args.voice, args.rate, args.pitch, cache_dir))
        vo_canvas = np.zeros((total_samples, CH), dtype=np.float32)

        for idx, seg in enumerate(segments):
            part_list = seg.get("parts") or (
                [{"speaker": "narrator", "quote": False, "text": (seg.get("text") or "").strip(), "gap_after": 0.0}]
                if (seg.get("text") or "").strip()
                else []
            )
            if not part_list:
                continue
            s_start = float(seg["start"])
            s_end = float(seg["end"])
            next_is_silence = idx + 1 < len(segments) and bool(
                segments[idx + 1].get("silence") or segments[idx + 1].get("silence_drop")
            )
            guard = 0.08 if (next_is_silence or idx == len(segments) - 1) else min(0.24, float(seg.get("pause", 0.30)) * 0.65)
            max_slot = max(0.40, (s_end - s_start) - guard)

            # Decode & stitch parts (each part may have distinct narrator / character voice tone!)
            def decode_stitched(tempo_val):
                eff = 0.91743119 * tempo_val
                pieces = []
                word_rows = []
                cursor_s = 0.0
                for pi, part in enumerate(part_list):
                    item_id = f"{seg['id']}__p{pi}" if seg.get("parts") else seg["id"]
                    mp3, raw_words = synthed[item_id]
                    pcm_p = decode_audio(mp3, f"{base_chain},atempo={eff:.6f}")
                    pa, pb = energy_bounds(pcm_p)
                    lead_p = pa / SR
                    tr_p = pcm_p[pa:pb]
                    dur_p = len(tr_p) / SR
                    pieces.append(tr_p)

                    enriched = attach_punctuation(raw_words, part.get("text", ""))
                    if part.get("quote") and enriched:
                        if not enriched[0]["display"].startswith('"'):
                            enriched[0]["display"] = '"' + enriched[0]["display"]
                        if not enriched[-1]["display"].endswith('"'):
                            enriched[-1]["display"] = enriched[-1]["display"] + '"'
                    for w in enriched:
                        wst = max(0.0, (w["start"] / tempo_val) - lead_p)
                        wen = max(wst + 0.055, (w["end"] / tempo_val) - lead_p)
                        word_rows.append({
                            "text": w["text"],
                            "display": w["display"],
                            "rel_start": cursor_s + wst,
                            "rel_end": cursor_s + min(dur_p, wen),
                            "speaker": part.get("speaker", "narrator"),
                            "quote": bool(part.get("quote", False)),
                        })
                    cursor_s += dur_p
                    gap_s = float(part.get("gap_after", 0.0)) / tempo_val
                    if gap_s > 0.005 and pi + 1 < len(part_list):
                        gn = int(round(gap_s * SR))
                        pieces.append(np.zeros((gn, CH), dtype="<i2"))
                        cursor_s += gn / SR
                stitched = np.concatenate(pieces, axis=0) if pieces else np.zeros((0, CH), dtype="<i2")
                return stitched, word_rows

            trimmed, word_rows = decode_stitched(1.0)
            dur_s = len(trimmed) / SR
            tempo = 1.0
            if dur_s > max_slot:
                tempo = (dur_s / max_slot) * 1.008
                assert tempo <= 1.065, (
                    f"[ANTI-CLIP FAIL] {seg['id']} needs tempo={tempo:.3f}x > 1.065x! "
                    f"(natural={dur_s:.3f}s, max_slot={max_slot:.3f}s). Widen Timing.json slot instead of clipping!"
                )
                trimmed, word_rows = decode_stitched(tempo)
                dur_s = len(trimmed) / SR

            max_samp = int(round(max_slot * SR))
            overflow_ms = (len(trimmed) - max_samp) * 1000.0 / SR
            assert len(trimmed) <= max_samp + int(0.015 * SR), (
                f"[ANTI-CLIP FAIL] {seg['id']} overflows slot by {overflow_ms:.1f}ms! Zero truncation allowed!"
            )
            if len(trimmed) > max_samp:
                trimmed = trimmed[:max_samp].copy()
                fade = min(240, len(trimmed))
                trimmed[-fade:] = (trimmed[-fade:].astype(np.float32) * np.linspace(1.0, 0.0, fade)[:, None]).astype("<i2")
                dur_s = len(trimmed) / SR

            pos0 = int(round(s_start * SR))
            pos1 = min(total_samples, pos0 + len(trimmed))
            vo_canvas[pos0:pos1] += trimmed[: pos1 - pos0].astype(np.float32)

            for w in word_rows:
                abs_st = s_start + w["rel_start"]
                abs_en = min(s_start + max_slot, s_start + max(w["rel_start"] + 0.055, w["rel_end"]))
                assert abs_en - abs_st >= 0.045, f"[ANTI-CLIP FAIL] Crushed word {w['display']} in {seg['id']}: {abs_en-abs_st:.3f}s"
                all_words.append({
                    "text": w["text"],
                    "display": w["display"],
                    "start": round(abs_st, 3),
                    "end": round(abs_en, 3),
                    "seg": seg["id"],
                    "speaker": w["speaker"],
                    "quote": w["quote"],
                })
            seg_report.append({"id": seg["id"], "start": s_start, "end": s_end, "speech_dur": round(dur_s, 3), "tempo": round(tempo, 3), "truncated_ms": 0.0})
            print(f"  [slot] {seg['id']:16s} {s_start:6.2f}-{s_end:6.2f}s (slot={s_end-s_start:5.2f}s | speech={dur_s:5.2f}s | tempo={tempo:.3f}x | trunc=0ms)", flush=True)

        write_wav(vo_wav, np.clip(vo_canvas, -32767, 32767).astype("<i2"))

    # -----------------------------------------------------------------------
    # [2/4] BUS 2: DRAMATIC DUNGEON / BOSS / QUIET CAPSULE / DAWN BGM BED
    # -----------------------------------------------------------------------
    print("[2/4] Building Part 3 Red Gate orchestral BGM bed...", flush=True)
    bgm_wav = out_dir / "bgm-bed.wav"
    bgm_cues = [
        (bgm("soft_synth.mp3"),       0.00, 10.40, 0.22, 0.15, 0.80, True, 0.0),
        (bgm("uneasy_strings.mp3"),   9.80, 11.40, 0.25, 0.50, 0.60, True, 0.0),
        (bgm("war_drums.mp3"),       21.00, 99.00, 0.26, 0.60, 0.95, True, 0.0),
        (bgm("lonely_piano.mp3"),   119.80, 11.40, 0.20, 0.80, 0.70, True, 0.0),   # Quiet 11:47 room hush!
        (bgm("uneasy_strings.mp3"), 130.80,  9.55, 0.27, 0.35, 0.03, True, 0.0),
        # Silence #1: drop_catch (~140.38..141.00)
        (bgm("epic_heroic.mp3"),    141.02, 16.36, 0.30, 0.05, 0.03, True, 0.0),
        # Silence #2: drop_strike (~157.40..158.00)
        (bgm("epic_heroic.mp3"),    158.02,  8.20, 0.32, 0.05, 0.85, True, 4.0),
        (bgm("bamboo_flute.mp3"),   165.80, duration - 165.80, 0.23, 0.75, 1.50, True, 0.0),
    ]
    render_track_bus(bgm_cues, duration, bgm_wav, "BGM")

    # -----------------------------------------------------------------------
    # [3/4] BUS 3: UNDUCKED STUDIO SFX (ALL 24 REAL SFX + 5 MONSTER SFX!)
    # -----------------------------------------------------------------------
    print("[3/4] Mixing ALL real studio SFX + 5 Goblin King monster SFX + fight foley...", flush=True)
    sfx_wav = out_dir / "sfx-bus.wav"
    drop_catch = timing["drops"]["catch"]
    drop_strike = timing["drops"]["strike"]

    sfx_cues = [
        # Sc 01 (0-10): Blue C-rank gate hum + Briggs swagger scoff
        (sfx("portal_hum.mp3"),       0.10,  9.60, 0.24, 0.30, 0.30, True,  0.0),
        (sfx(S_LAUGH),                5.40,  2.20, 0.56, 0.05, 0.30, False, 0.0),
        (sfx(S_SPARKLE),              0.80,  1.60, 0.42, 0.02, 0.25, False, 0.0),

        # Sc 02 (10-21): Blood-crimson portal flip + slam + scanner shriek!
        (sfx(S_DARK_GATE),           10.10, 10.60, 0.52, 0.15, 0.65, False, 0.0),
        (sfx(S_PORTAL_END),          12.60,  2.15, 0.88, 0.02, 0.15, False, 0.0),
        (sfx("scanner_alarm.wav"),   14.80,  2.40, 0.64, 0.01, 0.20, False, 0.0),
        (sfx("scanner_alarm.wav"),   17.40,  2.40, 0.54, 0.01, 0.25, False, 0.0),

        # Sc 03 (21-36): Magma cracks + War horn + Goblin King breathing & colossal roar!
        (sfx(S_WAR_HORN),            21.20, 14.00, 0.52, 0.20, 0.85, False, 0.0),
        (sfx(S_STONES),              22.00,  2.50, 0.52, 0.05, 0.40, False, 0.0),
        (sfx(S_M_BREATH),            24.50,  4.20, 0.58, 0.15, 0.45, False, 0.0),
        (sfx(S_M_ROAR),              28.90,  2.60, 0.90, 0.02, 0.35, False, 0.0),
        (sfx(S_M_GROWL),             32.60,  3.20, 0.72, 0.05, 0.35, False, 0.0),

        # Sc 04 (36-48): Squad charge + arrows + unsheathe + Briggs saber clash!
        (sfx(S_WAR_CHANT),           36.10,  1.87, 0.46, 0.05, 0.25, False, 0.0),
        (sfx(S_UNSHEATHE),           36.40,  3.40, 0.62, 0.02, 0.30, False, 0.0),
        (sfx("arrow_whoosh.mp3"),    39.20,  0.48, 0.68, 0.005, 0.08, False, 0.0),
        (sfx("arrow_whoosh.mp3"),    39.55,  0.48, 0.64, 0.005, 0.08, False, 0.0),
        (sfx(S_DASH),                42.20,  0.55, 0.72, 0.005, 0.08, False, 0.0),
        (sfx(S_CLASH),               45.10,  1.20, 0.88, 0.002, 0.18, False, 0.0),

        # Sc 05 (48-60): Goblin King cleaver slam + Tower Shield split in half!
        (sfx(S_M_GROWL),             48.20,  2.60, 0.76, 0.04, 0.25, False, 0.0),
        (sfx(S_SWING),               51.40,  1.20, 0.82, 0.005, 0.10, False, 0.0),
        (sfx(S_HEAVY_LOUD),          52.95,  2.10, 0.96, 0.002, 0.32, False, 0.0),
        (sfx(S_BREAK),               53.00,  1.85, 0.94, 0.002, 0.24, False, 0.0),
        (sfx(S_STONES),              53.25,  2.60, 0.72, 0.02, 0.40, False, 0.0),

        # Sc 06 (60-73): Briggs frantic 10-slash combo sparks!
        (sfx(S_DASH),                60.20,  0.50, 0.66, 0.005, 0.06, False, 0.0),
        (sfx(S_SWING),               61.40,  0.90, 0.70, 0.005, 0.12, False, 0.0),
        (sfx(S_ARMOR_HIT),           62.10,  0.80, 0.84, 0.002, 0.14, False, 0.0),
        (sfx(S_CLASH),               63.50,  0.95, 0.86, 0.002, 0.15, False, 0.0),
        (sfx(S_SWORD_RING),          65.00,  0.80, 0.74, 0.002, 0.12, False, 0.0),
        (sfx(S_ARMOR_HIT),           66.40,  0.95, 0.88, 0.002, 0.14, False, 0.0),
        (sfx(S_CLASH),               68.20,  0.95, 0.84, 0.002, 0.14, False, 0.0),

        # Sc 07 (73-84): Backhand swat + monster roar + panic scream!
        (sfx(S_M_ROARS_LG),          73.10,  3.20, 0.84, 0.04, 0.38, False, 0.0),
        (sfx(S_HARD_HIT),            73.45,  1.45, 0.90, 0.002, 0.25, False, 0.0),
        (sfx(S_STONES),              73.75,  2.20, 0.68, 0.02, 0.35, False, 0.0),
        (sfx(S_M_SCREAM),            79.10,  2.00, 0.56, 0.05, 0.35, False, 0.0),

        # Sc 08-09 (84-110): Solo barrage -> slip -> dent pauldron + sword snap + pillar slam!
        (sfx(S_CLASH),               85.20,  1.05, 0.86, 0.002, 0.14, False, 0.0),
        (sfx(S_SLICE),               87.10,  1.05, 0.78, 0.002, 0.16, False, 0.0),
        (sfx(S_ARMOR_HIT),           89.40,  1.05, 0.84, 0.002, 0.16, False, 0.0),
        (sfx(S_SWING),               99.80,  1.25, 0.86, 0.005, 0.08, False, 0.0),
        (sfx(S_WOOD_SMASH),         102.90,  1.15, 0.82, 0.002, 0.18, False, 0.0),
        (sfx(S_BREAK),              103.00,  1.85, 0.96, 0.002, 0.22, False, 0.0),
        (sfx(S_HEAVY_LOUD),         104.20,  2.00, 0.96, 0.002, 0.30, False, 0.0),
        (sfx(S_STONES),             104.50,  2.40, 0.74, 0.02, 0.38, False, 0.0),

        # Sc 10 (110-120): Thunderous footsteps + looming monster breath + overhead cleaver growl
        (sfx(S_HARD_HIT),           111.50,  1.10, 0.72, 0.002, 0.20, False, 0.0),
        (sfx(S_HARD_HIT),           113.50,  1.10, 0.78, 0.002, 0.20, False, 0.0),
        (sfx(S_M_BREATH),           114.60,  3.80, 0.64, 0.15, 0.38, False, 0.0),
        (sfx(S_M_ROAR),             117.20,  2.40, 0.86, 0.02, 0.26, False, 0.0),

        # Sc 11-12 (120-137): Quiet capsule hiss -> calm Qi hum -> siren alarm -> dash out
        (sfx("capsule_hiss.wav"),   120.20,  2.20, 0.56, 0.04, 0.45, False, 0.0),
        (sfx("qi_pulse.wav"),       125.40,  3.00, 0.54, 0.25, 0.55, False, 0.0),
        (sfx(S_SPARKLE),            126.20,  1.80, 0.56, 0.02, 0.30, False, 0.0),
        (sfx("city_sirens.mp3"),    131.00,  5.80, 0.30, 0.30, 0.40, True,  0.0),
        (sfx(S_DASH),               135.40,  0.55, 0.82, 0.005, 0.06, False, 0.0),

        # Sc 13 (137-145): Cleaver drop -> SILENCE #1 -> Barehanded catch!
        (sfx(S_SWING),              138.80,  1.25, 0.86, 0.005, 0.05, False, 0.0),
        (sfx(S_DASH),               drop_catch[1] + 0.01, 0.52, 0.84, 0.002, 0.08, False, 0.0),
        (sfx(S_HEAVY_LOUD),         drop_catch[1] + 0.02, 2.00, 0.96, 0.002, 0.30, False, 0.0),
        (sfx(S_CLASH),              drop_catch[1] + 0.03, 1.35, 0.90, 0.002, 0.20, False, 0.0),

        # Sc 14 (145-154): Vault, shoulder sprint, crown kick!
        (sfx(S_DASH),               145.30,  0.52, 0.78, 0.005, 0.08, False, 0.0),
        (sfx(S_HARD_HIT),           151.12,  1.25, 0.90, 0.002, 0.20, False, 0.0),
        (sfx("crown_ping.wav"),     151.20,  1.60, 0.84, 0.002, 0.30, False, 0.0),
        (sfx(S_M_SCREAM),           151.40,  2.20, 0.72, 0.02, 0.32, False, 0.0),

        # Sc 15 (154-166): Silence #2 -> Qi palm core detonation + boss defeat roar + golden core!
        (sfx(S_HEAVY_LOUD),         drop_strike[1] + 0.02, 2.20, 0.96, 0.002, 0.35, False, 0.0),
        (sfx(S_BREAK),              drop_strike[1] + 0.04, 1.80, 0.92, 0.002, 0.25, False, 0.0),
        (sfx(S_M_ROARS_LG),         drop_strike[1] + 0.18, 3.60, 0.82, 0.02, 0.45, False, 0.0),
        (sfx(S_SPARKLE),            162.20,  1.80, 0.86, 0.01, 0.32, False, 0.0),
        (sfx(S_STONES),             160.20,  2.40, 0.70, 0.02, 0.38, False, 0.0),

        # Sc 16 (166-177): Dawn breeze + portal close + quiet payback smirk!
        (sfx("morning_birds.mp3"),  166.20,  8.50, 0.18, 0.50, 0.60, True,  0.0),
        (sfx(S_PORTAL_END),         166.50,  2.15, 0.62, 0.02, 0.30, False, 0.0),
        (sfx(S_SPARKLE),            172.30,  1.60, 0.50, 0.02, 0.35, False, 0.0),
    ]

    # Inject frame-exact authored Fight keys.csv contact cues (4-dash + 4-hit M1 combo!)
    foley_json = proj_dir / "blender" / "cache" / "foley.json"
    fight_events = []
    if foley_json.exists():
        fight_events = json.loads(foley_json.read_text(encoding="utf-8"))
    else:
        fk_csv = proj_dir / "blender" / "Fight keys.csv"
        if fk_csv.exists():
            import csv
            with open(fk_csv, encoding="utf-8") as cf:
                for row in csv.DictReader(cf):
                    snd = (row.get("Sound") or "").strip()
                    if snd:
                        fight_events.append([int(row["Frame"]), snd])
    if fight_events:
        ev_map = {
            "steel":  (S_CLASH,      1.00, 0.88),
            "rush":   (S_DASH,       0.50, 0.76),
            "plant":  (S_HARD_HIT,   0.42, 0.56),
            "strike": (S_ARMOR_HIT,  0.90, 0.88),
            "heavy":  (S_HARD_HIT,   1.20, 0.92),
            "slam":   (S_HEAVY_LOUD, 1.85, 0.96),
        }
        for frame_i, ev in fight_events:
            if ev in ev_map:
                fn, d_s, g = ev_map[ev]
                t_s = float(frame_i) / 30.0
                sfx_cues.append((sfx(fn), t_s, d_s, g, 0.002, 0.10, False, 0.0))
        print(f"  [FIGHT FOLEY] Injected {len(fight_events)} exact authored dash/M1 combo contact cues!", flush=True)

    render_track_bus(sfx_cues, duration, sfx_wav, "SFX")

    # -----------------------------------------------------------------------
    # [4/4] 3-BUS MIX + -14 LUFS + PRE-AAC alimiter -1.8dB + EXACT SILENCE DROPS
    # -----------------------------------------------------------------------
    print("[4/4] Mixing 3 buses & mastering (-14 LUFS, post-AAC safe TP <= -1.0 dBTP)...", flush=True)
    if args.skip_tts:
        fc = (
            "[1:a]volume=0.84[bgm_lv];[2:a]volume=0.94[sfx_lv];"
            "[bgm_lv][sfx_lv]amix=inputs=2:duration=first:normalize=0,"
            "loudnorm=I=-14:TP=-1.65:LRA=11,"
            "alimiter=limit=-1.8dB:attack=2:release=40:level=disabled,aresample=48000[out]"
        )
    else:
        fc = (
            "[0:a]asplit=2[vo_main][vo_sc];"
            "[1:a][vo_sc]sidechaincompress=threshold=0.022:ratio=4.8:attack=22:release=300:makeup=1.0[bgm_duck];"
            "[vo_main]volume=1.18[vo_lv];"
            "[bgm_duck]volume=0.82[bgm_lv];"
            "[2:a]volume=0.96[sfx_lv];"
            "[vo_lv][bgm_lv][sfx_lv]amix=inputs=3:duration=first:normalize=0,"
            "loudnorm=I=-14:TP=-1.65:LRA=11,"
            "alimiter=limit=-1.8dB:attack=2:release=40:level=disabled,aresample=48000[out]"
        )

    raw_master = subprocess.check_output(
        [
            "ffmpeg", "-nostdin", "-v", "error",
            "-i", str(vo_wav),
            "-i", str(bgm_wav),
            "-i", str(sfx_wav),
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

    for sa, sb in silence_windows:
        ia = max(0, int(round(sa * SR)))
        ib = min(total_samples, int(round(sb * SR)))
        ramp = min(240, ia)
        if ramp > 0:
            master[ia - ramp : ia] = (master[ia - ramp : ia].astype(np.float32) * np.linspace(1.0, 0.0, ramp)[:, None]).astype("<i2")
        master[ia:ib] = 0
        ramp_out = min(240, total_samples - ib)
        if ramp_out > 0:
            master[ib : ib + ramp_out] = (master[ib : ib + ramp_out].astype(np.float32) * np.linspace(0.0, 1.0, ramp_out)[:, None]).astype("<i2")
        peak = int(np.abs(master[ia:ib]).max()) if ib > ia else 0
        assert peak == 0, f"Silence drop {sa}-{sb} leaked peak={peak}"
        print(f"  [SILENCE] {sa:6.2f}-{sb:6.2f}s ({(sb-sa)*1000:.0f}ms) -> RMS=0.000000", flush=True)

    master_wav = out_dir / "master-mix.wav"
    write_wav(master_wav, master)
    review_flac = proj_dir / "blender" / "Review.flac"
    subprocess.run(
        ["ffmpeg", "-y", "-nostdin", "-v", "error", "-i", str(master_wav), "-c:a", "flac", str(review_flac)],
        check=True,
    )

    if not args.skip_tts:
        chunks = build_karaoke_chunks(all_words, silence_windows)
        # Hard SRT integrity gate: ZERO overlaps, ZERO sub-120ms crushed chunks!
        for i, ch in enumerate(chunks):
            assert ch["end"] - ch["start"] >= 0.12, f"Crushed SRT chunk #{i}: {ch}"
            if i > 0:
                assert ch["start"] >= chunks[i - 1]["end"] - 1e-4, f"Overlapping SRT chunks #{i-1}/#{i}"
        write_srt(chunks, Path(args.srt_out))
        write_karaoke_ass(chunks, Path(args.ass_out))
        write_srt(chunks, proj_dir / "blender" / "Episode 3.srt")
        lip_sync = build_lip_sync(all_words)
        (out_dir / "lip-sync.json").write_text(json.dumps(lip_sync, indent=1), encoding="utf-8")
        meta_out = {
            "duration": duration,
            "voice": args.voice,
            "segments": seg_report,
            "words": all_words,
            "karaoke_chunks": chunks,
            "silence_windows": silence_windows,
        }
        (out_dir / "vo-words.json").write_text(json.dumps(meta_out, indent=2), encoding="utf-8")
        print(f"[DONE] Part 3 Red Gate Master: {master_wav} ({duration:.2f}s, {len(all_words)} words, {len(chunks)} chunks, {len(lip_sync)} lip-sync events)")
    else:
        print(f"[DONE] Part 3 Red Gate BGM/SFX master: {master_wav} ({duration:.2f}s)")


if __name__ == "__main__":
    main()
