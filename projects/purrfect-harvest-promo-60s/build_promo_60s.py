#!/usr/bin/env python3
"""
Purrfect Harvest Extended 60s Multi-Voice Dialogue Short Builder.

Re-edits the 74.4s real Roblox Studio raw footage (Take3.mp4) into an extended ~63s 1080x1920
vertical Short with 3 distinct neural dialogue voices (Gary, Chloe, Baker Tom), synced game
overlays (Harvest, Bakery, Paw, EndCard), real Purrfect Harvest SFX, looped Sprout & Purr BGM,
bold Lilita One karaoke dialogue captions, and -14 LUFS loudness mastering.
"""

import array
import asyncio
import hashlib
import json
import math
import os
import subprocess
import sys
import wave
import numpy as np
import edge_tts

STUDIO_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
PROJ_DIR = os.path.dirname(os.path.abspath(__file__))
PROMO_DIR = os.path.join(STUDIO_DIR, "PurrfectHarvest_Promo")
RAW_TAKE = os.path.join(PROMO_DIR, "RawFootage", "Take3.mp4")
AUDIO_ASSETS = os.path.join(PROMO_DIR, "Assets", "Audio")
BRAND_ASSETS = os.path.join(PROMO_DIR, "Assets", "Branding")
FONT_DIR = os.path.join(STUDIO_DIR, "assets", "fonts")

SCRIPT_JSON = os.path.join(PROJ_DIR, "script-dialogue.json")
WORK_DIR = os.path.join(PROJ_DIR, "work")
TTS_CACHE = os.path.join(WORK_DIR, "tts_cache")
QC_DIR = os.path.join(PROJ_DIR, "qc")
OUT_EXPORT = os.path.join(STUDIO_DIR, "export", "shorts-9x16", "PurrfectHarvest_Shorts_Extended_60s.mp4")
OUT_PROMO = os.path.join(PROMO_DIR, "Video", "PurrfectHarvest_Shorts_Extended_60s.mp4")
OUT_SRT = os.path.join(STUDIO_DIR, "export", "subtitles", "purrfect-harvest-promo-60s.srt")

os.makedirs(TTS_CACHE, exist_ok=True)
os.makedirs(QC_DIR, exist_ok=True)
os.makedirs(os.path.dirname(OUT_EXPORT), exist_ok=True)
os.makedirs(os.path.dirname(OUT_SRT), exist_ok=True)

SR = 48000


def find_ffmpeg():
    for cand in [
        "ffmpeg",
        os.path.join(os.environ.get("LOCALAPPDATA", ""), "Microsoft", "WinGet", "Packages"),
    ]:
        if cand == "ffmpeg":
            try:
                subprocess.run(["ffmpeg", "-version"], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=True)
                return "ffmpeg", "ffprobe"
            except Exception:
                pass
        elif os.path.isdir(cand):
            for root, dirs, files in os.walk(cand):
                if "ffmpeg.exe" in files and "ffprobe.exe" in files:
                    return os.path.join(root, "ffmpeg.exe"), os.path.join(root, "ffprobe.exe")
    raise RuntimeError("ffmpeg not found!")


FFMPEG, FFPROBE = find_ffmpeg()


def run_ff(args):
    subprocess.run([FFMPEG, "-loglevel", "error", "-y", *args], check=True)


async def synth_line(line, voice_cfg, sem):
    key = hashlib.sha1(f"{voice_cfg['voice']}|{voice_cfg['rate']}|{voice_cfg['pitch']}|{line['text']}".encode()).hexdigest()[:14]
    mp3 = os.path.join(TTS_CACHE, f"{line['id']}_{key}.mp3")
    meta = mp3 + ".json"
    if os.path.exists(mp3) and os.path.exists(meta) and os.path.getsize(mp3) > 500:
        with open(meta, encoding="utf-8") as f:
            return mp3, json.load(f)
    async with sem:
        for attempt in range(5):
            try:
                comm = edge_tts.Communicate(
                    line["text"],
                    voice_cfg["voice"],
                    rate=voice_cfg["rate"],
                    pitch=voice_cfg["pitch"],
                    boundary="WordBoundary",
                )
                words = []
                with open(mp3, "wb") as f:
                    async for ch in comm.stream():
                        if ch["type"] == "audio":
                            f.write(ch["data"])
                        elif ch["type"] == "WordBoundary":
                            st = ch["offset"] / 1e7
                            words.append({"text": ch["text"], "start": st, "end": st + ch["duration"] / 1e7})
                if not words:
                    raise RuntimeError("No word boundaries")
                with open(meta, "w", encoding="utf-8") as f:
                    json.dump(words, f)
                print(f"  [tts] {line['id']} ({line['speaker']}): {len(words)} words", flush=True)
                return mp3, words
            except Exception as e:
                print(f"  [retry {attempt+1}] {line['id']}: {e}", flush=True)
                await asyncio.sleep(1.5 * (attempt + 1))
        raise RuntimeError(f"Failed TTS for {line['id']}")


def decode_mono_float(mp3_path):
    raw = subprocess.run(
        [FFMPEG, "-v", "error", "-i", mp3_path, "-f", "s16le", "-ac", "1", "-ar", str(SR), "-"],
        capture_output=True,
        check=True,
    ).stdout
    arr = np.frombuffer(raw, dtype="<i2").astype(np.float32) / 32768.0
    # Trim leading/trailing silence (-42 dB)
    win = int(SR * 0.01)
    thr = 10 ** (-42.0 / 20.0)
    first, last = 0, len(arr)
    for i in range(0, len(arr), win):
        if np.sqrt(np.mean(arr[i : i + win] ** 2)) > thr:
            first = max(0, i - int(SR * 0.02))
            break
    for i in range(len(arr) - win, 0, -win):
        if np.sqrt(np.mean(arr[i : i + win] ** 2)) > thr:
            last = min(len(arr), i + win + int(SR * 0.04))
            break
    return arr[first:last], first / SR


def load_wav_stereo(path):
    with wave.open(path, "rb") as w:
        sr = w.getframerate()
        ch = w.getnchannels()
        nf = w.getnframes()
        raw = np.frombuffer(w.readframes(nf), dtype="<i2").astype(np.float32) / 32768.0
    if ch == 1:
        data = np.stack([raw, raw], axis=1)
    else:
        data = raw.reshape(-1, ch)[:, :2]
    if sr != SR:
        new_n = int(round(len(data) * SR / sr))
        t_old = np.linspace(0, 1, len(data))
        t_new = np.linspace(0, 1, new_n)
        data = np.stack([np.interp(t_new, t_old, data[:, 0]), np.interp(t_new, t_old, data[:, 1])], axis=1)
    return data


def ass_time(sec):
    sec = max(0.0, sec)
    h = int(sec // 3600)
    m = int((sec % 3600) // 60)
    s = sec % 60
    return f"{h}:{m:02d}:{s:05.2f}"


def srt_time(sec):
    sec = max(0.0, sec)
    h = int(sec // 3600)
    m = int((sec % 3600) // 60)
    s = int(sec % 60)
    ms = int(round((sec - int(sec)) * 1000)) % 1000
    return f"{h:02d}:{m:02d}:{s:02d},{ms:03d}"


def hex_to_ass_bgr(hex_col):
    h = hex_col.lstrip("#")
    r, g, b = h[0:2], h[2:4], h[4:6]
    return f"&H00{b}{g}{r}"


def build_ass_subtitles(all_lines, voices_cfg, out_ass):
    """Build crisp Lilita One karaoke dialogue subtitles in safe mobile zone (MarginV=410)."""
    header = """[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
WrapStyle: 2
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: SpeakerTag,Lilita One,46,&H00FFFFFF,&H00FFFFFF,&H00120E0A,&H80000000,1,0,0,0,100,100,1.5,0,1,6,3,2,90,90,565,1
Style: KaraokeLine,Lilita One,68,&H00FFFFFF,&H00FFFFFF,&H00120E0A,&H90000000,1,0,0,0,100,100,1,0,1,8,4,2,90,90,445,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
    speaker_display = {"Gary": "GARY", "Chloe": "CHLOE", "Tom": "BAKER TOM"}
    events = []
    for ln in all_lines:
        sp = ln["speaker"]
        sp_bgr = hex_to_ass_bgr(voices_cfg[sp]["color"])
        words = ln["words"]
        if not words:
            continue
        # Group into crisp 2-3 word bursts (<= 20 chars) so captions NEVER clip horizontally!
        chunks = []
        cur = []
        cur_len = 0
        for w in words:
            wlen = len(w["text"])
            if cur and (len(cur) >= 3 or cur_len + 1 + wlen > 20):
                chunks.append(cur)
                cur = []
                cur_len = 0
            cur.append(w)
            cur_len += (1 if cur_len else 0) + wlen
            if len(cur) >= 2 and w["text"][-1:] in ".!?,;:":
                chunks.append(cur)
                cur = []
                cur_len = 0
        if cur:
            chunks.append(cur)

        # Speaker badge spans whole line cleanly above captions
        line_start = words[0]["start"]
        line_end = words[-1]["end"] + 0.14
        events.append(
            f"Dialogue: 0,{ass_time(line_start)},{ass_time(line_end)},SpeakerTag,,0,0,0,,{{\\c{sp_bgr}}}{speaker_display[sp]}"
        )

        for ci, ch in enumerate(chunks):
            c_start = ch[0]["start"]
            c_end = chunks[ci + 1][0]["start"] if ci + 1 < len(chunks) else ch[-1]["end"] + 0.14
            for wi, active_w in enumerate(ch):
                w_start = active_w["start"]
                w_end = ch[wi + 1]["start"] if wi + 1 < len(ch) else c_end
                if w_end <= w_start + 0.01:
                    w_end = w_start + 0.06
                parts = []
                for k, w in enumerate(ch):
                    txt = w["text"].upper().replace("{", "").replace("}", "")
                    if k == wi:
                        parts.append(f"{{\\c{sp_bgr}\\fscx110\\fscy110}}{txt}{{\\c&H00FFFFFF&\\fscx100\\fscy100}}")
                    else:
                        parts.append(txt)
                events.append(
                    f"Dialogue: 1,{ass_time(w_start)},{ass_time(w_end)},KaraokeLine,,0,0,0,,{' '.join(parts)}"
                )

    with open(out_ass, "w", encoding="utf-8") as f:
        f.write(header + "\n".join(events) + "\n")


async def synthesize_all(cfg):
    sem = asyncio.Semaphore(4)
    tasks = []
    meta_list = []
    for sh in cfg["shots"]:
        for ln in sh["lines"]:
            meta_list.append((sh["shot"], ln))
            tasks.append(synth_line(ln, cfg["voices"][ln["speaker"]], sem))
    results = await asyncio.gather(*tasks)
    by_id = {}
    for (_, ln), (mp3, words) in zip(meta_list, results):
        by_id[ln["id"]] = (mp3, words)
    return by_id


def main():
    with open(SCRIPT_JSON, encoding="utf-8") as f:
        cfg = json.load(f)

    print("[1/5] Synthesizing 3-voice dialogue TTS (Gary, Chloe, Baker Tom)...", flush=True)
    tts_map = asyncio.run(synthesize_all(cfg))

    # Build shot timeline & master dialogue WAV buffer
    shot_timings = []
    all_lines = []
    cursor = 0.0
    voice_chunks = []  # (start_s, float_mono)

    for sh in cfg["shots"]:
        sh_start = cursor
        lead = 0.25 if sh["shot"] == 1 else 0.20
        t = sh_start + lead
        for ln in sh["lines"]:
            mp3, raw_words = tts_map[ln["id"]]
            pcm, trim_off = decode_mono_float(mp3)
            dur = len(pcm) / SR
            voice_chunks.append((t, pcm))
            adj_words = []
            for w in raw_words:
                ws = max(0.0, w["start"] - trim_off) + t
                we = max(ws + 0.04, w["end"] - trim_off + t)
                adj_words.append({"text": w["text"], "start": round(ws, 3), "end": round(we, 3)})
            all_lines.append({
                "id": ln["id"],
                "shot": sh["shot"],
                "speaker": ln["speaker"],
                "text": ln["text"],
                "start": round(t, 3),
                "end": round(t + dur, 3),
                "words": adj_words,
            })
            t += dur + ln.get("pause", 0.25)
        sh_dur = max(sh["min_dur"], (t - sh_start) + 0.15)
        shot_timings.append({"shot": sh["shot"], "start": sh_start, "dur": sh_dur, "end": sh_start + sh_dur})
        cursor = sh_start + sh_dur

    total_dur = cursor
    print(f"[2/5] Timeline locked: {total_dur:.2f}s across 10 real Roblox Studio shots ({len(all_lines)} dialogue lines)", flush=True)

    # Save SRT & timing manifest
    with open(OUT_SRT, "w", encoding="utf-8") as f:
        for i, ln in enumerate(all_lines, 1):
            f.write(f"{i}\n{srt_time(ln['start'])} --> {srt_time(ln['end'])}\n{ln['speaker']}: {ln['text']}\n\n")
    with open(os.path.join(WORK_DIR, "timeline.json"), "w", encoding="utf-8") as f:
        json.dump({"duration": total_dur, "shots": shot_timings, "lines": all_lines}, f, indent=2)

    # Build master audio mix (dialogue + ducked Sprout_and_Purr BGM + real Purrfect Harvest SFX!)
    print("[3/5] Mixing dialogue, looped Sprout & Purr music, and real game SFX...", flush=True)
    n_samples = int(math.ceil(total_dur * SR))
    vo_bus = np.zeros((n_samples, 2), dtype=np.float32)
    sfx_bus = np.zeros((n_samples, 2), dtype=np.float32)

    for st, mono in voice_chunks:
        i0 = int(round(st * SR))
        i1 = min(n_samples, i0 + len(mono))
        if i1 > i0:
            seg = mono[: i1 - i0]
            vo_bus[i0:i1, 0] += seg
            vo_bus[i0:i1, 1] += seg

    # Loop Sprout_and_Purr.wav smoothly with crossfade across full duration
    bgm_raw = load_wav_stereo(os.path.join(AUDIO_ASSETS, "Sprout_and_Purr.wav"))
    # Trim trailing fade of 30s track (~27.0s clean loop point = 9 bars x 3s!)
    loop_len = int(27.0 * SR)
    bgm_loop = bgm_raw[: min(len(bgm_raw), loop_len)]
    bgm_bus = np.zeros((n_samples, 2), dtype=np.float32)
    xfade = int(0.8 * SR)
    pos = 0
    while pos < n_samples:
        chunk = bgm_loop.copy()
        if pos > 0:
            ramp = np.linspace(0.0, 1.0, xfade, dtype=np.float32)[:, None]
            chunk[:xfade] *= ramp
        end_pos = min(n_samples, pos + len(chunk))
        take = end_pos - pos
        bgm_bus[pos:end_pos] += chunk[:take]
        if end_pos < n_samples:
            # Fade tail of current loop block for smooth overlap
            tail_s = max(0, end_pos - xfade)
            tail_n = end_pos - tail_s
            bgm_bus[tail_s:end_pos] *= np.linspace(1.0, 0.0, tail_n, dtype=np.float32)[:, None]
        pos += len(bgm_loop) - xfade

    # Smooth ducking envelope: tuck music to 0.16 under dialogue, lift to 0.34 in pauses!
    vo_env = np.abs(vo_bus[:, 0])
    win = int(SR * 0.15)
    kernel = np.ones(win, dtype=np.float32) / win
    smooth_env = np.convolve(vo_env, kernel, mode="same")
    duck = np.where(smooth_env > 0.015, 0.16, 0.32).astype(np.float32)
    duck = np.convolve(duck, kernel, mode="same")
    bgm_bus *= duck[:, None]

    # Sync real Purrfect Harvest game SFX to exact shot moments!
    def put_sfx(name, at_s, gain=0.45):
        p = os.path.join(AUDIO_ASSETS, name + ".wav")
        if not os.path.exists(p):
            return
        d = load_wav_stereo(p)
        pk = max(0.001, float(np.max(np.abs(d))))
        d = (d / pk) * gain
        i0 = int(round(at_s * SR))
        i1 = min(n_samples, i0 + len(d))
        if i1 > i0:
            sfx_bus[i0:i1] += d[: i1 - i0]

    S = {s["shot"]: s for s in shot_timings}
    put_sfx("EggWobble", S[1]["start"] + 0.05, 0.38)
    put_sfx("EggCrack_1", S[1]["start"] + 0.45, 0.40)
    put_sfx("EggCrack_2", S[1]["start"] + 1.15, 0.42)
    put_sfx("EggCrack_3", S[1]["start"] + 1.85, 0.45)
    put_sfx("HatchShatterBoom", S[1]["start"] + 2.35, 0.32)
    put_sfx("CatMeow_Kitten", S[1]["start"] + 2.85, 0.48)
    put_sfx("HatchTextShine", S[2]["start"] + 0.15, 0.22)
    put_sfx("HatchTextShine", S[3]["start"] + 1.80, 0.22)
    put_sfx("HatchTextShine", S[3]["start"] + 3.80, 0.24)
    put_sfx("HatchTextShine", S[4]["start"] + 1.10, 0.28)
    put_sfx("HatchTextShine", S[5]["start"] + 0.80, 0.26)
    put_sfx("CatMeow_Adult", S[6]["start"] + 0.60, 0.38)
    put_sfx("CatPurr_Soft", S[7]["start"] + 0.90, 0.44)
    put_sfx("HatchTextShine", S[7]["start"] + 2.20, 0.24)
    put_sfx("HatchTextShine", S[8]["start"] + 0.40, 0.26)
    put_sfx("HatchTextShine", S[8]["start"] + 2.30, 0.28)
    put_sfx("HatchFanfare_High", S[8]["start"] + 4.00, 0.32)
    put_sfx("CatMeow_Mystic", S[9]["start"] + 0.45, 0.36)
    put_sfx("HatchTensionRiser", S[9]["start"] + 2.20, 0.20)
    put_sfx("HatchFanfare_High", S[10]["start"] + 0.30, 0.34)
    put_sfx("CatMeow_Kitten", S[10]["start"] + 2.40, 0.42)

    # Combine + gentle soft-clip + ending fade
    mix = vo_bus * 1.15 + bgm_bus + sfx_bus
    fade_n = int(0.8 * SR)
    mix[-fade_n:] *= np.linspace(1.0, 0.0, fade_n, dtype=np.float32)[:, None]
    mix = np.tanh(mix * 1.05) * 0.92
    mix_wav = os.path.join(WORK_DIR, "promo_60s_mix_raw.wav")
    with wave.open(mix_wav, "wb") as wf:
        wf.setparams((2, 2, SR, n_samples, "NONE", "NONE"))
        wf.writeframes(np.clip(mix * 32767.0, -32767, 32767).astype("<i2").tobytes())

    # Loudness-normalize to -14 LUFS / -1.5 dBTP!
    master_wav = os.path.join(WORK_DIR, "promo_60s_master_lufs14.wav")
    run_ff([
        "-i", mix_wav,
        "-af", "loudnorm=I=-14:TP=-1.5:LRA=11",
        "-c:a", "pcm_s16le", "-ar", "48000", "-ac", "2",
        master_wav,
    ])

    # Re-edit Take3.mp4 dynamically to match each shot's dialogue duration (smooth 60fps 1080x1920!)
    print("[4/5] Re-editing 10 real Roblox Studio shots from Take3.mp4 to dialogue timing...", flush=True)
    cuts = cfg["cuts"]
    concat_lines = []
    for i in range(10):
        c0, c1 = cuts[i], cuts[i + 1]
        seek = (c0 + 1) / 30.0
        src_frames = c1 - c0 - 2
        target_dur = shot_timings[i]["dur"]
        target_frames_60 = int(round(target_dur * 60))
        pts_scale = target_dur / (src_frames / 30.0)
        shot_mp4 = os.path.join(WORK_DIR, f"ext_shot_{i+1:02d}.mp4")
        run_ff([
            "-ss", f"{seek:.4f}",
            "-i", RAW_TAKE,
            "-vf", (
                f"trim=end_frame={src_frames},"
                f"setpts=(PTS-STARTPTS)*{pts_scale:.6f},"
                f"fps=60,"
                f"tpad=stop_mode=clone:stop_duration=0.4,"
                f"trim=end_frame={target_frames_60},"
                f"crop=468:832:8:0,scale=1080:1920:flags=lanczos,setsar=1,format=yuv420p"
            ),
            "-an", "-c:v", "libx264", "-crf", "16", "-preset", "fast",
            shot_mp4,
        ])
        concat_lines.append(f"file '{shot_mp4.replace(os.sep, '/')}'")

    concat_txt = os.path.join(WORK_DIR, "ext_shots.txt")
    with open(concat_txt, "w", encoding="ascii") as f:
        f.write("\n".join(concat_lines) + "\n")

    clean_60s = os.path.join(WORK_DIR, "PurrfectHarvest_Clean_Extended_60s.mp4")
    run_ff([
        "-f", "concat", "-safe", "0", "-i", concat_txt,
        "-c", "copy", clean_60s,
    ])

    # Build ASS karaoke dialogue subtitles
    ass_path = os.path.join(WORK_DIR, "promo_60s_dialogue.ass")
    build_ass_subtitles(all_lines, cfg["voices"], ass_path)

    # Composite branding overlays + burned Lilita One dialogue captions + -14 LUFS audio!
    print("[5/5] Compositing Branding Overlays + Karaoke Captions + Final MP4...", flush=True)
    t4 = S[4]["start"] + 1.0
    t5 = S[5]["start"] + 0.55
    t5_end = S[5]["end"] - 0.20
    t7 = S[7]["start"] + 0.65
    t7_end = S[7]["end"] - 0.25
    t10 = S[10]["start"] + 0.55
    fade_out_st = max(0.0, total_dur - 0.45)

    # Escape Windows paths for FFmpeg subtitles filter
    ass_esc = ass_path.replace("\\", "/").replace(":", "\\:")
    font_esc = FONT_DIR.replace("\\", "/").replace(":", "\\:")

    fc = (
        f"[1:v]format=rgba[grain];"
        f"[2:v]format=rgba[recipe];"
        f"[3:v]format=rgba[paw];"
        f"[4:v]format=rgba[title];"
        f"[0:v][grain]overlay=x=420:y='880-320*(t-{t4:.2f})':enable='between(t,{t4:.2f},{t4+1.8:.2f})'[a];"
        f"[a][recipe]overlay=x=130:y='1160+max(0,1-(t-{t5:.2f})*5)*390':enable='between(t,{t5:.2f},{t5_end:.2f})'[b];"
        f"[b][paw]overlay=x=635:y='730-260*mod(t-{t7:.2f},1.2)':enable='between(t,{t7:.2f},{t7_end:.2f})*lt(mod(t-{t7:.2f},1.2),0.75)'[c];"
        f"[c][title]overlay=x=0:y='max(0,1-(t-{t10:.2f})*3.5)*(-1920)':enable='gte(t,{t10:.2f})',"
        f"subtitles='{ass_esc}':fontsdir='{font_esc}',"
        f"fade=t=out:st={fade_out_st:.2f}:d=0.45,format=yuv420p[final]"
    )

    run_ff([
        "-i", clean_60s,
        "-i", os.path.join(BRAND_ASSETS, "Harvest.png"),
        "-i", os.path.join(BRAND_ASSETS, "Bakery.png"),
        "-i", os.path.join(BRAND_ASSETS, "Paw.png"),
        "-i", os.path.join(BRAND_ASSETS, "EndCard.png"),
        "-i", master_wav,
        "-filter_complex", fc,
        "-map", "[final]", "-map", "5:a",
        "-c:v", "libx264", "-crf", "18", "-preset", "fast",
        "-c:a", "aac", "-b:a", "192k", "-ar", "48000",
        "-t", f"{total_dur:.3f}",
        "-movflags", "+faststart",
        OUT_EXPORT,
    ])

    import shutil
    shutil.copy2(OUT_EXPORT, OUT_PROMO)

    # Generate 10-shot QA contact sheet (5x2 grid) directly from final MP4!
    from PIL import Image
    frames = []
    for sh in shot_timings:
        sample_t = sh["start"] + sh["dur"] * 0.52
        f_png = os.path.join(WORK_DIR, f"qa_s{sh['shot']:02d}.png")
        run_ff(["-ss", f"{sample_t:.2f}", "-i", OUT_EXPORT, "-frames:v", "1", "-vf", "scale=360:640", f_png])
        frames.append(Image.open(f_png).convert("RGB"))
    grid = Image.new("RGB", (360 * 5, 640 * 2), (16, 18, 26))
    for idx, im in enumerate(frames):
        grid.paste(im, ((idx % 5) * 360, (idx // 5) * 640))
    qa_sheet = os.path.join(QC_DIR, "promo-60s-qa.png")
    grid.save(qa_sheet)

    print(f"[DONE] Exported {OUT_EXPORT} ({os.path.getsize(OUT_EXPORT):,} bytes, {total_dur:.2f}s)", flush=True)
    print(f"[DONE] Copied to {OUT_PROMO}", flush=True)
    print(f"[QA] Contact sheet: {qa_sheet}", flush=True)


if __name__ == "__main__":
    main()
