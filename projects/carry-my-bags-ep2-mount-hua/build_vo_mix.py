#!/usr/bin/env python3
"""
3-Bus Studio Audio Engine, Locked Channel Voiceover & Active-Word Karaoke
Generator for 'Carry My Bags — Episode 2: Mount Hua' (171.0s, 30 fps).

Matches Episode 1's exact broadcast channel sound:
  1. Bus 1 (VO_SIG): en-US-AndrewMultilingualNeural (+16% rate, +38Hz pitch),
     EXACTLY resampled to 48 kHz stereo BEFORE the 1.09x sparkle pitch lift,
     slot-locked to blender/Timing.json with the em-dash attach_punctuation fix.
  2. Bus 2 (BGM_BED): Orchestral/wuxia stems (bamboo_flute, soft_synth,
     lonely_piano, uneasy_strings, war_drums, epic_heroic, riser) — ONLY BGM
     is sidechain-ducked under VO_SIG.
  3. Bus 3 (SFX_BUS): UNDUCKED studio foley & frame-exact combat SFX synced to
     both Episode 2 story beats AND fight-score.mjs (`blender/cache/foley.json`).
  4. Mastering: -14 LUFS / -1.65 dBTP (guaranteeing post-AAC <= -1.0 dBTP)
     with sample-accurate 0.000000 RMS enforcement on all 3 silence drops.
"""
import argparse
import asyncio
import hashlib
import json
import os
import re
import subprocess
import wave
from pathlib import Path

import numpy as np

SR = 48000
CH = 2

BANNED_SFX = {
    "stone_impact.mp3", "metal_scrape.mp3", "rubble_crash.mp3", "coins_clink.mp3",
    "wind_chime.mp3", "whispers.mp3", "camera_shutter.mp3", "cave_drip.mp3",
    "battle_crowd.mp3", "gasp.mp3",
}

IMPACT_WORDS = {
    "FROZE", "BLAZED", "REWARD", "LOCKED", "DEATH", "REAL", "QUESTION", "MARKS",
    "COWARD", "KNEELING", "MONSTER", "HEART", "BLINKED", "TRAIN", "QI", "GOLDEN",
    "BOULDER", "SLICED", "THOUSAND", "BURN", "GENERAL", "GATE", "SINGING",
    "SPARKS", "PARRY", "PIVOT", "THUNDER", "CHARGED", "SKULL", "BAREHANDED",
    "SHATTERED", "LAUNCHED", "UNLOCKED", "CARRYOVER", "VORTEX", "CRACKING",
    "SIRENS", "TRAP", "PART", "THREE",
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


def build_mount_hua_foley(foley_dir):
    """Synthesize crisp 48 kHz martial & atmospheric micro-foley WAVs."""
    foley_dir = Path(foley_dir)
    foley_dir.mkdir(parents=True, exist_ok=True)
    rng = np.random.default_rng(77)

    def save_mono(name, sig):
        peak = float(np.abs(sig).max()) if len(sig) else 1.0
        if peak > 1e-6:
            sig = sig * (0.90 / peak)
        st = np.stack([sig, sig], axis=1)
        p = foley_dir / name
        write_wav(p, np.clip(st * 32767.0, -32767, 32767).astype("<i2"))
        return str(p)

    # 1. Holographic quest panel pop & flicker zap (0.40s)
    t = np.arange(int(SR * 0.40)) / SR
    f_sw = 560.0 + 1780.0 * (1.0 - np.exp(-t * 15.0))
    sw = np.sin(2 * np.pi * np.cumsum(f_sw) / SR) * np.minimum(1.0, t / 0.015) * np.exp(-t * 11.0) * 0.65
    ch = np.sin(2 * np.pi * 2480.0 * t) * np.exp(-((t - 0.09) / 0.08) ** 2) * 0.45
    save_mono("holo_pop.wav", sw + ch)

    # 2. Barehanded wooden blade catch (sharp dry cedar clap + palm thud, 0.28s)
    t = np.arange(int(SR * 0.28)) / SR
    n = rng.standard_normal(len(t))
    clap = n * np.exp(-t * 58.0) * 0.95
    wood = (
        0.75 * np.sin(2 * np.pi * 410 * t) * np.exp(-t * 28.0)
        + 0.55 * np.sin(2 * np.pi * 890 * t) * np.exp(-t * 36.0)
        + 0.35 * np.sin(2 * np.pi * 1620 * t) * np.exp(-t * 48.0)
    )
    save_mono("wood_catch.wav", clap + wood)

    # 3. Sharp Mount Hua sword steel ring / clash (metallic harmonic shimmer, 0.72s)
    t = np.arange(int(SR * 0.72)) / SR
    n = rng.standard_normal(len(t))
    hit = n * np.exp(-t * 90.0) * 0.65
    ring = (
        0.80 * np.sin(2 * np.pi * 2180 * t) * np.exp(-t * 6.5)
        + 0.65 * np.sin(2 * np.pi * 3490 * t) * np.exp(-t * 9.5)
        + 0.45 * np.sin(2 * np.pi * 5620 * t) * np.exp(-t * 13.0)
        + 0.30 * np.sin(2 * np.pi * 7940 * t) * np.exp(-t * 18.0)
    )
    save_mono("steel_clash.wav", hit + ring)

    # 4. Razor wind-slice of a single falling plum petal (silky high whip, 0.36s)
    t = np.arange(int(SR * 0.36)) / SR
    n = rng.standard_normal(len(t))
    air = np.convolve(np.diff(n, prepend=0), np.ones(6) / 6.0, mode="same")
    env = np.exp(-((t - 0.10) / 0.045) ** 2)
    zing = 0.55 * np.sin(2 * np.pi * (4200 - 1400 * t) * t) * np.exp(-t * 14.0)
    save_mono("petal_slice.wav", air * env * 1.4 + zing)

    # 5. Deep Mount Hua bronze temple bell (2.8s)
    t = np.arange(int(SR * 2.8)) / SR
    bell = (
        0.65 * np.sin(2 * np.pi * 196.0 * t) * np.exp(-t * 1.15)
        + 0.42 * np.sin(2 * np.pi * 392.4 * t) * np.exp(-t * 1.75)
        + 0.28 * np.sin(2 * np.pi * 587.8 * t) * np.exp(-t * 2.40)
        + 0.18 * np.sin(2 * np.pi * 932.3 * t) * np.exp(-t * 3.80)
    ) * np.minimum(1.0, t / 0.006)
    save_mono("temple_bell.wav", bell)

    # 6. Golden Mount Hua Qi cultivation resonance hum (3.2s)
    t = np.arange(int(SR * 3.2)) / SR
    env = np.minimum(1.0, t / 0.35) * np.minimum(1.0, (3.2 - t) / 0.70)
    trem = 0.88 + 0.12 * np.sin(2 * np.pi * 2.6 * t)
    qi = (
        0.55 * np.sin(2 * np.pi * 146.83 * t)
        + 0.38 * np.sin(2 * np.pi * 220.0 * t)
        + 0.28 * np.sin(2 * np.pi * 293.66 * t)
        + 0.18 * np.sin(2 * np.pi * 440.0 * t)
        + 0.10 * np.sin(2 * np.pi * 587.33 * t)
    ) * env * trem
    save_mono("qi_pulse.wav", qi)

    # 7. Vibrating Mount Hua sword Qi hum (2.4s)
    t = np.arange(int(SR * 2.4)) / SR
    env = np.minimum(1.0, t / 0.18) * np.minimum(1.0, (2.4 - t) / 0.35)
    trem = 0.78 + 0.22 * np.sin(2 * np.pi * 14.5 * t)
    sw = (
        0.55 * np.sin(2 * np.pi * 440.0 * t)
        + 0.40 * np.sin(2 * np.pi * 659.25 * t)
        + 0.30 * np.sin(2 * np.pi * 1318.5 * t)
        + 0.20 * np.sin(2 * np.pi * 1760.0 * t)
    ) * env * trem
    save_mono("sword_hum.wav", sw)

    # 8. Greatsword shatter into 18 flying shards (sub crunch + cascading metallic shards, 1.35s)
    t = np.arange(int(SR * 1.35)) / SR
    n = rng.standard_normal(len(t))
    sh = np.sin(2 * np.pi * (110 * np.exp(-t * 8) + 36) * t) * np.exp(-t * 5.0) * 0.9
    sh += n * np.exp(-t * 36.0) * 0.85
    for idx in range(16):
        ht = 0.01 + idx * 0.048 + (idx % 3) * 0.012
        m = t >= ht
        dt = t[m] - ht
        f0 = 3100.0 + (idx * 570) % 4200
        sh[m] += (0.55 - 0.025 * idx) * np.sin(2 * np.pi * f0 * dt) * np.exp(-dt * 18.0)
    save_mono("blade_shatter.wav", sh)

    # 9. Quest Reward Decode Golden Shimmer Cascade (1.45s)
    t = np.arange(int(SR * 1.45)) / SR
    crys = np.zeros_like(t)
    notes = [(0.00, 1567.98, 0.72), (0.08, 2093.00, 0.85), (0.16, 2637.02, 0.92), (0.25, 3135.96, 0.84), (0.35, 4186.01, 0.70)]
    for st_n, freq, amp in notes:
        m = t >= st_n
        dt = t[m] - st_n
        bell = (
            np.sin(2 * np.pi * freq * dt) * np.exp(-dt * 3.8)
            + 0.45 * np.sin(2 * np.pi * (freq * 2.003) * dt) * np.exp(-dt * 7.2)
        )
        crys[m] += amp * bell * np.minimum(1.0, dt / 0.003)
    save_mono("reward_decode.wav", crys)

    # 10. Cyan Logout Vortex Plunge (2.35s)
    t = np.arange(int(SR * 2.35)) / SR
    sub_f = 104.0 * np.exp(-t * 1.2) + 34.0
    sub_tear = np.sin(2 * np.pi * np.cumsum(sub_f) / SR) * np.minimum(1.0, t / 0.04) * np.exp(-t * 1.3)
    swirl_f = 220.0 + 580.0 * (1.0 - np.exp(-t * 1.7))
    vortex = (0.45 * np.sin(2 * np.pi * np.cumsum(swirl_f) / SR)) * np.sin(np.pi * np.minimum(1.0, t / 2.25)) ** 1.1
    n = rng.standard_normal(len(t))
    whoosh_air = np.convolve(np.diff(n, prepend=0), np.ones(16) / 16.0, mode="same") * np.minimum(1.0, t / 0.16) * np.exp(-t * 1.1) * 1.2
    save_mono("vortex_plunge.wav", sub_tear * 0.9 + vortex * 0.65 + whoosh_air)

    # 11. Cracking E-Rank Stone/Glass Seal Fracture (0.65s)
    t = np.arange(int(SR * 0.65)) / SR
    n = rng.standard_normal(len(t))
    crack = n * np.exp(-t * 48.0) * 0.9
    for ht, f0 in [(0.0, 2900), (0.09, 3650), (0.19, 4420), (0.31, 5180)]:
        m = t >= ht
        dt = t[m] - ht
        crack[m] += 0.6 * np.sin(2 * np.pi * f0 * dt) * np.exp(-dt * 26.0)
    save_mono("seal_crack.wav", crack)

    return foley_dir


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

                    async def _stream():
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

                    await asyncio.wait_for(_stream(), timeout=22.0)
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
    # Em-dash fix: split "world—high" -> "world—", "high" so WordBoundary never duplicates the second word!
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
                    parts.append(
                        f"{{\\c{col}\\fscx{pop}\\fscy{pop}}}{esc}{{\\c&H00FFFFFF&\\fscx{scale_fit}\\fscy{scale_fit}}}"
                    )
                else:
                    parts.append(f"{{\\c&H00FFFFFF&\\fscx{scale_fit}\\fscy{scale_fit}}}{esc}")
            text_line = " ".join(parts)
            events.append(f"Dialogue: 0,{fmt_ass_time(st)},{fmt_ass_time(en)},Karaoke,,0,0,0,,{text_line}")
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
    ap = argparse.ArgumentParser(description="Build Ep 2 Mount Hua 3-bus VO + BGM + SFX master mix")
    ap.add_argument("--timing", required=True, help="Path to blender/Timing.json")
    ap.add_argument("--bed", default="", help="Optional unused legacy bed arg for workflow compatibility")
    ap.add_argument("--out-dir", required=True, help="Output directory for master-mix.wav & vo-words.json")
    ap.add_argument("--srt-out", required=True, help="Output SRT path")
    ap.add_argument("--ass-out", required=True, help="Output ASS karaoke path")
    ap.add_argument("--voice", default="en-US-AndrewMultilingualNeural")
    ap.add_argument("--rate", default="+16%")
    ap.add_argument("--pitch", default="+38Hz")
    ap.add_argument("--skip-tts", action="store_true")
    args = ap.parse_args()

    timing_path = Path(args.timing).resolve()
    out_dir = Path(args.out_dir).resolve()
    out_dir.mkdir(parents=True, exist_ok=True)
    cache_dir = out_dir / ".tts-cache"
    foley_dir = out_dir / ".tactile-foley"

    proj_dir = Path(__file__).resolve().parent
    repo = proj_dir.parent.parent
    bgm_dir = repo / "projects" / "carry-my-bags-ep1" / "assets" / "bgm"
    sfx_dir = repo / "projects" / "carry-my-bags-ep1" / "assets" / "sfx"
    ui_sfx_dir = repo / ".agents" / "skills" / "media-use" / "audio" / "assets" / "sfx"

    def bgm(name):
        p = bgm_dir / name
        return str(p) if p.exists() else None

    def sfx(name):
        assert name not in BANNED_SFX, f"Banned SFX: {name}"
        for d in (sfx_dir, ui_sfx_dir, foley_dir):
            p = d / name
            if p.exists() and p.stat().st_size > 200:
                return str(p)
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

    print("[0/4] Generating crisp 48 kHz Mount Hua martial foley WAVs...", flush=True)
    build_mount_hua_foley(foley_dir)

    # -----------------------------------------------------------------------
    # [1/4] BUS 1: LOCKED CHANNEL VOICEOVER (TRUE 48 kHz BEFORE 1.09x LIFT)
    # -----------------------------------------------------------------------
    vo_wav = out_dir / "vo-signature.wav"
    all_words = []
    seg_report = []

    if args.skip_tts:
        write_wav(vo_wav, np.zeros((total_samples, CH), dtype="<i2"))
    else:
        print(f"[1/4] Synthesizing {sum(1 for s in segments if (s.get('text') or '').strip())} Ep 2 segments...", flush=True)
        synthed = asyncio.run(synth_all_segments(segments, args.voice, args.rate, args.pitch, cache_dir))
        vo_canvas = np.zeros((total_samples, CH), dtype=np.float32)
        base_chain = "aresample=48000,aformat=channel_layouts=stereo,asetrate=48000*1.09,aresample=48000"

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
            max_slot = max(0.40, (s_end - s_start) - guard)

            pcm = decode_audio(mp3, f"{base_chain},atempo=0.91743119")
            a, b = energy_bounds(pcm)
            lead_s = a / SR
            trimmed = pcm[a:b]
            dur_s = len(trimmed) / SR

            tempo = 1.0
            if dur_s > max_slot:
                tempo = min(1.22, (dur_s / max_slot) * 1.01)
                eff_atempo = 0.91743119 * tempo
                pcm2 = decode_audio(mp3, f"{base_chain},atempo={eff_atempo:.6f}")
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
                wen = max(wst + 0.05, (w["end"] / tempo) - lead_s)
                abs_st = min(s_start + max_slot - 0.05, s_start + wst)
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
            print(f"  [slot] {seg['id']:16s} {s_start:6.2f}-{s_end:6.2f}s (slot={s_end-s_start:5.2f}s | speech={dur_s:5.2f}s | tempo={tempo:.3f}x)", flush=True)

        write_wav(vo_wav, np.clip(vo_canvas, -32767, 32767).astype("<i2"))

    # -----------------------------------------------------------------------
    # [2/4] BUS 2: WUXIA / ORCHESTRAL BGM BED (SIDECHAIN-DUCKED UNDER VO)
    # -----------------------------------------------------------------------
    print("[2/4] Building Mount Hua orchestral/wuxia BGM bed...", flush=True)
    bgm_wav = out_dir / "bgm-bed.wav"
    bgm_cues = [
        # Act I: Ep 1 Continuation Terrace -> Trapped Panel -> Courtyard Mockery -> Steps (0 -> 33)
        (bgm("soft_synth.mp3"),     0.00, 15.20, 0.22, 0.15, 1.10, True, 0.0),
        (bgm("lonely_piano.mp3"),  14.40, 18.80, 0.22, 0.90, 1.10, True, 0.0),
        # Act II: Master Tom Sweep -> Wooden Catch -> Midnight Qi -> Cliff Forms -> Return (33 -> 83)
        (bgm("bamboo_flute.mp3"),  32.40, 23.00, 0.25, 0.80, 0.90, True, 0.0),
        (bgm("soft_synth.mp3"),    54.60, 20.00, 0.23, 0.80, 1.00, True, 0.0),
        (bgm("uneasy_strings.mp3"),73.80, 10.20, 0.23, 0.70, 0.80, True, 0.0),
        # Act III: War Horns -> Blade Sect Siege -> 4-Move Counterattack -> General Leap (83 -> 133.35)
        (bgm("war_drums.mp3"),     83.00, 50.33, 0.27, 0.50, 0.04, True, 0.0),
        (sfx("riser.mp3"),        129.00,  4.33, 0.34, 0.35, 0.03, False, 2.0),
        # Act IV: Barehanded Shatter -> Sunrise Reward Decode -> Vortex -> Earth 11:47 Red Gate (134 -> 171)
        (bgm("epic_heroic.mp3"),  134.02, 20.50, 0.30, 0.05, 1.10, True, 0.0),
        (bgm("soft_synth.mp3"),   154.00,  4.43, 0.24, 0.35, 0.04, True, 0.0),
        (bgm("uneasy_strings.mp3"),159.02, 11.95, 0.28, 0.08, 1.40, True, 0.0),
    ]
    render_track_bus(bgm_cues, duration, bgm_wav, "BGM")

    # -----------------------------------------------------------------------
    # [3/4] BUS 3: UNDUCKED FRAME-EXACT STUDIO & COMBAT FOLEY
    # -----------------------------------------------------------------------
    print("[3/4] Placing frame-exact Mount Hua & fight-score foley...", flush=True)
    sfx_wav = out_dir / "sfx-bus.wav"
    sfx_cues = [
        # Sc 01 (0-5): Direct Ep 1 continuation — Master Tom shock + flickering neon-blue REWARD: ????
        (sfx("temple_bell.wav"),       0.05,  2.80, 0.56, 0.005, 0.55, False, 0.0),
        (sfx("holo_pop.wav"),          1.20,  0.40, 0.62, 0.005, 0.08, False, 0.0),
        (sfx("electric_spark.mp3"),    1.35,  0.45, 0.60, 0.005, 0.08, False, 0.0),
        (sfx("qi_pulse.wav"),          2.40,  2.40, 0.44, 0.15,  0.45, False, 0.0),

        # Sc 02 (5-15): Trapped Quest Panel (Logout Locked / Neon-Blue ????) + Bronze Mirror
        (sfx("error.mp3"),             5.10,  0.72, 0.92, 0.005, 0.12, False, 0.52),
        (sfx("glitch-2.mp3"),          5.20,  0.80, 0.52, 0.01,  0.16, False, 0.02),
        (sfx("electric_spark.mp3"),    7.60,  0.42, 0.58, 0.005, 0.08, False, 0.0),
        (sfx("morning_birds.mp3"),     8.40,  6.20, 0.16, 0.35,  0.50, True,  0.0),
        (sfx("whoosh-short.mp3"),     12.90,  0.38, 0.46, 0.005, 0.08, False, 0.10),

        # Sc 03 (15-23): Vermilion Courtyard Mockery & Stone Shove
        (sfx("mock_laugh.mp3"),       16.40,  1.80, 0.34, 0.08,  0.30, False, 0.05),
        (sfx("whoosh-short.mp3"),     17.55,  0.32, 0.52, 0.005, 0.06, False, 0.10),
        (sfx("bag_thud.mp3"),         17.90,  0.65, 0.78, 0.005, 0.14, False, 0.01),
        (sfx("impact-bass-2.mp3"),    17.92,  1.10, 0.62, 0.005, 0.25, False, 0.02),
        (sfx("mock_laugh.mp3"),       19.80,  1.65, 0.32, 0.08,  0.28, False, 0.05),

        # Sc 04 (23-33): 1,000 Misty Steps & Forgotten Shrine Stone Seal
        (sfx("gravel_crunch.mp3"),    24.10,  0.34, 0.44, 0.005, 0.06, False, 0.0),
        (sfx("gravel_crunch.mp3"),    25.25,  0.34, 0.44, 0.005, 0.06, False, 0.0),
        (sfx("gravel_crunch.mp3"),    26.40,  0.34, 0.44, 0.005, 0.06, False, 0.0),
        (sfx("temple_bell.wav"),      28.50,  2.80, 0.48, 0.01,  0.55, False, 0.0),
        (sfx("qi_pulse.wav"),         29.60,  3.10, 0.44, 0.25,  0.55, False, 0.0),

        # Sc 05 (33-43): Master Tom's Granite-Slicing Petal Sweep
        (sfx("whoosh-short.mp3"),     36.10,  0.38, 0.56, 0.005, 0.08, False, 0.10),
        (sfx("rock_crack.mp3"),       36.45,  0.75, 0.62, 0.005, 0.18, False, 0.0),
        (sfx("electric_spark.mp3"),   36.50,  0.40, 0.48, 0.005, 0.08, False, 0.0),
        (sfx("whoosh-short.mp3"),     40.50,  0.38, 0.60, 0.005, 0.08, False, 0.10),
        (sfx("rock_crack.mp3"),       40.85,  0.80, 0.66, 0.005, 0.18, False, 0.0),

        # Sc 06 (43-55): Wooden Blade Thrust -> SILENCE #1 (47.45-48.00) -> Barehanded Catch!
        (sfx("whoosh-cinematic.mp3"), 46.15,  1.25, 0.68, 0.02,  0.04, False, 1.50),
        # --- [SILENCE DROP #1: 47.45-48.00] ---
        (sfx("wood_catch.wav"),       48.02,  0.28, 0.96, 0.002, 0.04, False, 0.0),
        (sfx("impact-bass-2.mp3"),    48.02,  1.20, 0.72, 0.005, 0.26, False, 0.02),
        (sfx("temple_bell.wav"),      51.80,  2.60, 0.42, 0.01,  0.50, False, 0.0),

        # Sc 07 (55-63): Midnight Cultivation on Carved 5-Petal Stone Seal
        (sfx("qi_pulse.wav"),         55.40,  3.20, 0.60, 0.20,  0.55, False, 0.0),
        (sfx("reward_decode.wav"),    58.85,  1.40, 0.56, 0.01,  0.25, False, 0.0),
        (sfx("qi_pulse.wav"),         59.30,  3.20, 0.64, 0.20,  0.55, False, 0.0),

        # Sc 08 (63-74): Cliff Posts Sparring (sword_clash.js!) + Petal Slice + Boulder Split
        (sfx("alley_rain.mp3"),       65.80,  4.40, 0.24, 0.25,  0.35, True,  8.10),
        (sfx("steel_clash.wav"),      64.20,  0.65, 0.78, 0.002, 0.12, False, 0.0),
        (sfx("whoosh-short.mp3"),     65.10,  0.35, 0.54, 0.005, 0.08, False, 0.10),
        (sfx("steel_clash.wav"),      66.45,  0.65, 0.82, 0.002, 0.12, False, 0.0),
        (sfx("steel_clash.wav"),      67.65,  0.65, 0.82, 0.002, 0.12, False, 0.0),
        (sfx("petal_slice.wav"),      69.10,  0.36, 0.74, 0.002, 0.05, False, 0.0),
        (sfx("whoosh-short.mp3"),     71.40,  0.32, 0.62, 0.005, 0.06, False, 0.10),
        (sfx("rock_crack.mp3"),       71.80,  1.25, 0.94, 0.005, 0.22, False, 0.0),
        (sfx("impact-bass-1.mp3"),    71.80,  1.50, 0.86, 0.005, 0.30, False, 0.04),

        # Sc 09 (74-83): Courtyard Return & Silent Split Plum Petal
        (sfx("morning_birds.mp3"),    74.20,  5.50, 0.18, 0.30,  0.45, True,  0.0),
        (sfx("gravel_crunch.mp3"),    76.20,  0.32, 0.42, 0.005, 0.06, False, 0.0),
        (sfx("gravel_crunch.mp3"),    77.10,  0.32, 0.42, 0.005, 0.06, False, 0.0),
        (sfx("petal_slice.wav"),      80.15,  0.36, 0.88, 0.002, 0.05, False, 0.0),
        (sfx("chime.mp3"),            80.22,  0.90, 0.52, 0.005, 0.20, False, 0.0),

        # Sc 10-11 (83-101): War Horns, Dragon Braziers & General Greatsword Stone Slam
        (sfx("war_horn.mp3"),         83.10,  3.20, 0.82, 0.05,  0.45, False, 0.0),
        (sfx("fire_roar.mp3"),        85.50, 15.00, 0.22, 0.40,  0.50, True,  0.0),
        (sfx("whoosh-short.mp3"),     93.65,  0.36, 0.68, 0.005, 0.06, False, 0.10),
        (sfx("rock_crack.mp3"),       94.00,  1.20, 0.92, 0.005, 0.22, False, 0.0),
        (sfx("impact-bass-2.mp3"),    94.00,  1.35, 0.84, 0.005, 0.28, False, 0.02),
        (sfx("war_horn.mp3"),         98.80,  2.40, 0.68, 0.05,  0.40, False, 0.0),

        # Sc 12 (101-111): Red Gates Swing Open + Master Tom & Gary Step Out
        (sfx("whoosh-cinematic.mp3"),104.80,  1.80, 0.62, 0.05,  0.25, False, 1.50),
        (sfx("sword_hum.wav"),       106.20,  2.40, 0.68, 0.12,  0.30, False, 0.0),
        (sfx("petal_slice.wav"),     109.10,  0.36, 0.62, 0.002, 0.05, False, 0.0),

        # Sc 13 (111-126): Vanguard Clashes + 4-Move Counterattack + Mountain Charge
        (sfx("steel_clash.wav"),     111.35,  0.65, 0.82, 0.002, 0.12, False, 0.0),
        (sfx("steel_clash.wav"),     112.60,  0.65, 0.80, 0.002, 0.12, False, 0.0),
        (sfx("war_horn.mp3"),        120.80,  2.40, 0.64, 0.05,  0.35, False, 0.0),
        (sfx("gravel_crunch.mp3"),   122.00,  0.42, 0.56, 0.005, 0.08, False, 0.0),
        (sfx("gravel_crunch.mp3"),   123.10,  0.42, 0.56, 0.005, 0.08, False, 0.0),

        # Sc 14 (126-144): General Leap -> SILENCE #2 (133.35-134.00) -> Barehanded Shatter & Qi Palm Launch!
        (sfx("fire_roar.mp3"),       126.50,  6.80, 0.26, 0.25,  0.04, True,  0.0),
        (sfx("whoosh-cinematic.mp3"),131.70,  1.62, 0.72, 0.04,  0.04, False, 1.50),
        # --- [SILENCE DROP #2: 133.35-134.00] ---
        (sfx("impact-bass-1.mp3"),   134.02,  1.60, 0.96, 0.002, 0.35, False, 0.04),
        (sfx("blade_shatter.wav"),   134.05,  1.35, 0.95, 0.002, 0.15, False, 0.0),
        (sfx("metal_shatter.mp3"),   134.12,  1.15, 0.82, 0.005, 0.22, False, 0.0),
        (sfx("whoosh-short.mp3"),    135.75,  0.38, 0.68, 0.005, 0.06, False, 0.10),
        (sfx("impact-bass-2.mp3"),   136.10,  1.45, 0.92, 0.002, 0.30, False, 0.02),
        (sfx("qi_pulse.wav"),        136.15,  2.80, 0.62, 0.05,  0.55, False, 0.0),

        # Sc 15 (144-154): Golden Sunrise + REWARD: ???? -> PLUM BLOSSOM QI Decode!
        (sfx("morning_birds.mp3"),   144.20,  6.50, 0.22, 0.40,  0.50, True,  0.0),
        (sfx("holo_pop.wav"),        146.45,  0.40, 0.68, 0.005, 0.08, False, 0.0),
        (sfx("reward_decode.wav"),   146.50,  1.45, 0.86, 0.005, 0.25, False, 0.0),
        (sfx("sparkle.mp3"),         146.65,  1.30, 0.60, 0.01,  0.25, False, 0.0),
        (sfx("temple_bell.wav"),     148.55,  2.80, 0.56, 0.005, 0.60, False, 0.0),

        # Sc 16 (154-171): Cyan Vortex -> SILENCE #3 (158.45-159.00) -> 11:47 Cracking E + Red Gate Sirens -> PART 3!
        (sfx("vortex_plunge.wav"),   154.30,  2.35, 0.82, 0.02,  0.25, False, 0.0),
        (sfx("whoosh-cinematic.mp3"),155.80,  2.60, 0.64, 0.05,  0.04, False, 1.50),
        # --- [SILENCE DROP #3: 158.45-159.00] ---
        (sfx("alley_rain.mp3"),      159.05, 11.80, 0.22, 0.25,  0.45, True,  8.10),
        (sfx("qi_pulse.wav"),        159.25,  3.10, 0.58, 0.10,  0.55, False, 0.0),
        (sfx("seal_crack.wav"),      161.20,  0.65, 0.92, 0.002, 0.10, False, 0.0),
        (sfx("electric_spark.mp3"),  161.22,  0.45, 0.70, 0.005, 0.08, False, 0.0),
        (sfx("city_sirens.mp3"),     163.80,  7.00, 0.34, 0.35,  0.65, True,  0.0),
        (sfx("error.mp3"),           165.05,  0.76, 0.92, 0.005, 0.14, False, 0.52),
        (sfx("impact-bass-1.mp3"),   168.40,  2.40, 0.92, 0.005, 0.70, False, 0.04),
    ]

    # Inject frame-exact fight-score.mjs foley events (parries, rushes, spin-kick, aerial slam!)
    foley_json = proj_dir / "blender" / "cache" / "foley.json"
    if foley_json.exists():
        fight_events = json.loads(foley_json.read_text(encoding="utf-8"))
        ev_map = {
            "steel":  ("steel_clash.wav", 0.65, 0.86),
            "rush":   ("whoosh-short.mp3", 0.32, 0.62),
            "plant":  ("bag_thud.mp3", 0.36, 0.52),
            "strike": ("bag_thud.mp3", 0.42, 0.78),
            "heavy":  ("impact-bass-2.mp3", 0.95, 0.88),
            "slam":   ("rock_crack.mp3", 1.15, 0.94),
        }
        for frame_i, ev in fight_events:
            if ev in ev_map:
                fn, d_s, g = ev_map[ev]
                t_s = float(frame_i) / 30.0
                sfx_cues.append((sfx(fn), t_s, d_s, g, 0.002, 0.10, False, 0.0))
                if ev == "slam":
                    sfx_cues.append((sfx("impact-bass-1.mp3"), t_s, 1.35, 0.88, 0.002, 0.28, False, 0.04))
        print(f"  [FIGHT FOLEY] Injected {len(fight_events)} exact fight-score.mjs contact cues!", flush=True)

    render_track_bus(sfx_cues, duration, sfx_wav, "SFX")

    # -----------------------------------------------------------------------
    # [4/4] 3-BUS MIX + -14 LUFS / -1.65 dBTP + EXACT 0.000000 SILENCE DROPS
    # -----------------------------------------------------------------------
    print("[4/4] Mixing 3 buses & mastering to -14 LUFS / -1.65 dBTP...", flush=True)
    if args.skip_tts:
        fc = "[1:a]volume=0.84[bgm_lv];[2:a]volume=0.92[sfx_lv];[bgm_lv][sfx_lv]amix=inputs=2:duration=first:normalize=0,alimiter=limit=0.95,loudnorm=I=-14:TP=-1.65:LRA=11,aresample=48000[out]"
    else:
        fc = (
            "[0:a]asplit=2[vo_main][vo_sc];"
            "[1:a][vo_sc]sidechaincompress=threshold=0.022:ratio=4.8:attack=22:release=300:makeup=1.0[bgm_duck];"
            "[vo_main]volume=1.18[vo_lv];"
            "[bgm_duck]volume=0.84[bgm_lv];"
            "[2:a]volume=0.94[sfx_lv];"
            "[vo_lv][bgm_lv][sfx_lv]amix=inputs=3:duration=first:normalize=0,alimiter=limit=0.95,"
            "loudnorm=I=-14:TP=-1.65:LRA=11,aresample=48000[out]"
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
            master[ia - ramp : ia] = (
                master[ia - ramp : ia].astype(np.float32) * np.linspace(1.0, 0.0, ramp)[:, None]
            ).astype("<i2")
        master[ia:ib] = 0
        ramp_out = min(240, total_samples - ib)
        if ramp_out > 0:
            master[ib : ib + ramp_out] = (
                master[ib : ib + ramp_out].astype(np.float32) * np.linspace(0.0, 1.0, ramp_out)[:, None]
            ).astype("<i2")
        peak = int(np.abs(master[ia:ib]).max()) if ib > ia else 0
        assert peak == 0, f"Silence drop {sa}-{sb} leaked peak={peak}"
        print(f"  [SILENCE] {sa:6.2f}-{sb:6.2f}s ({(sb-sa)*1000:.0f}ms) -> RMS=0.000000", flush=True)

    master_wav = out_dir / "master-mix.wav"
    write_wav(master_wav, master)

    # Also write Review.flac inside blender/ so build.py & verify.py pack the exact updated audio!
    review_flac = proj_dir / "blender" / "Review.flac"
    subprocess.run(
        ["ffmpeg", "-y", "-nostdin", "-v", "error", "-i", str(master_wav), "-c:a", "flac", str(review_flac)],
        check=True,
    )

    if not args.skip_tts:
        chunks = build_karaoke_chunks(all_words, silence_windows)
        write_srt(chunks, Path(args.srt_out))
        write_karaoke_ass(chunks, Path(args.ass_out))
        # Also mirror Episode 2.srt inside blender/
        write_srt(chunks, proj_dir / "blender" / "Episode 2.srt")
        meta_out = {
            "duration": duration,
            "voice": args.voice,
            "segments": seg_report,
            "words": all_words,
            "karaoke_chunks": chunks,
            "silence_windows": silence_windows,
        }
        (out_dir / "vo-words.json").write_text(json.dumps(meta_out, indent=2), encoding="utf-8")
        print(f"[DONE] Ep 2 Master audio: {master_wav} ({duration:.2f}s, {len(all_words)} words, {len(chunks)} chunks)")
    else:
        print(f"[DONE] Ep 2 BGM/SFX master: {master_wav} ({duration:.2f}s)")


if __name__ == "__main__":
    main()
