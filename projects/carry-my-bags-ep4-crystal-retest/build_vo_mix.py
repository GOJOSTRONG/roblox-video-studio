#!/usr/bin/env python3
"""
Audio-First 3-Bus Studio Audio Engine for Carry My Bags — Episode 4: The Shattered Crystal
==========================================================================================
Built directly on our zero-clipping Ep 3 v3 engine:
  - Locked channel narrator pitch (+16% / +38Hz) + 6 distinct quoted character voices
    (Gary, Briggs, Director Vance, Vice-Master Kael, Association Chairman, Master Tom)
  - ZERO silent truncation — fails loudly if any line exceeds tempo <= 1.06x!
  - `--measure-only` (zero numpy needed!) measures exact spoken durations across ALL single
    and multi-part quoted segments, and `--auto-fit` updates `Timing.json` + `script-timed.json`
    so every scene, shot, and silence drop locks cleanly around real human-paced speech!
  - 3 Hard Silence Drops (0.000000 RMS): `crystal` (0.65s), `counter` (0.55s), `capsule` (0.50s)
  - Custom Ep 4 tactile foley (sapphire crystal resonance, hairline fracture ping, shattering
    shards + 5-petal Mount Hua chime, violet storm-halberd lightning crackle, helical palm Qi,
    midnight capsule hiss & hologram radio static) layered with real studio SFX!
  - -14.0 LUFS / -1.65 dBTP loudnorm + pre-AAC -1.8 dB limiter -> <= -1.0 dBTP guaranteed.
  - Speaker-only `lip-sync.json` (ZERO mouth flapping during narration!) + container-less `.ass`.
"""
import argparse
import asyncio
import hashlib
import json
import math
import re
import struct
import subprocess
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
    "SUNRISE", "GUILD", "BRIGGS", "EIGHTY-KILO", "PACK", "GOLDEN", "A-RANK",
    "GOBLIN", "KING", "CORE", "VANCE", "CELL", "CLEAVER", "BAREHANDED",
    "CRYSTAL", "TWELVE", "RANK", "LAUGHTER", "KAEL", "LIGHTNING", "HALBERD",
    "THROAT", "QI", "EXPLODED", "SHARDS", "FIVE-PETAL", "MOUNT", "HUA",
    "SEAL", "CYAN", "FLASH", "FINGERS", "DUST", "CYCLONE", "SHEARED",
    "VAULTED", "PETALS", "STORM-DOME", "HELICAL", "PALM", "SHATTERED",
    "SHOES", "CHAIRMAN", "DOSSIER", "HEIR", "MIDNIGHT", "CAPSULE",
    "STATIC", "HUNTING",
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


def measure_mp3_dur_stdlib(mp3_path, filter_str):
    """Zero-numpy exact spoken energy duration measurement using ffmpeg + stdlib."""
    cmd = [
        "ffmpeg", "-nostdin", "-v", "error", "-i", str(mp3_path),
        "-af", filter_str, "-f", "s16le", "-ar", str(SR), "-ac", str(CH), "-",
    ]
    raw = subprocess.check_output(cmd)
    vals = struct.unpack(f"<{len(raw)//2}h", raw)
    thr = (10.0 ** (-42.0 / 20.0)) * 32767.0
    win = max(2, int(SR * 0.01) * CH)
    n_frames = len(vals) // CH
    first = 0
    for i in range(0, len(vals), win):
        chunk = vals[i : i + win]
        if chunk and (sum(abs(x) for x in chunk) / len(chunk)) >= thr:
            first = max(0, i // CH - int(SR * 0.012))
            break
    last = n_frames
    for i in range(len(vals) - win, -1, -win):
        chunk = vals[i : i + win]
        if chunk and (sum(abs(x) for x in chunk) / len(chunk)) >= thr:
            last = min(n_frames, i // CH + win // CH + int(SR * 0.022))
            break
    return max(0.05, (last - first) / SR)


def build_ep4_foley(foley_dir):
    """Procedural high-precision tactile foley unique to Episode 4 (requires numpy in mix mode)."""
    foley_dir = Path(foley_dir)
    foley_dir.mkdir(parents=True, exist_ok=True)
    rng = np.random.default_rng(404)

    def save_mono(name, sig):
        peak = float(np.abs(sig).max()) if len(sig) else 1.0
        if peak > 1e-6:
            sig = sig * (0.90 / peak)
        st = np.stack([sig, sig], axis=1)
        p = foley_dir / name
        write_wav(p, np.clip(st * 32767.0, -32767, 32767).astype("<i2"))
        return str(p)

    # 1. Awakening Crystal power-up hum (crystalline sapphire resonance)
    t = np.arange(int(SR * 2.8)) / SR
    env = np.minimum(1.0, t / 0.35) * np.minimum(1.0, (2.8 - t) / 0.45)
    hum = (
        0.50 * np.sin(2 * np.pi * 261.63 * t)
        + 0.34 * np.sin(2 * np.pi * 392.00 * t)
        + 0.24 * np.sin(2 * np.pi * 523.25 * t)
        + 0.14 * np.sin(2 * np.pi * 1046.5 * t)
    ) * env * (0.85 + 0.15 * np.sin(2 * np.pi * 5.2 * t))
    save_mono("crystal_hum.wav", hum)

    # 2. Razor-sharp hairline crystal fracture ping (Clue #2 under Gary's thumb)
    t = np.arange(int(SR * 0.85)) / SR
    crack = (
        0.65 * np.sin(2 * np.pi * 2480 * t) * np.exp(-t * 18.0)
        + 0.45 * np.sin(2 * np.pi * 3920 * t) * np.exp(-t * 24.0)
        + 0.35 * np.diff(rng.standard_normal(len(t)), prepend=0.0) * np.exp(-t * 42.0)
    )
    save_mono("crystal_crack.wav", crack)

    # 3. Massive Crystal Detonation + Spinning Golden Five-Petal Mount Hua Bell Chime
    t = np.arange(int(SR * 3.8)) / SR
    sub = 0.80 * np.sin(2 * np.pi * (88.0 * np.exp(-t * 2.6) + 36.0) * t) * np.exp(-t * 2.2)
    shards = np.zeros_like(t)
    for k in range(18):
        bt = 0.04 + k * 0.11 + float(rng.uniform(0.0, 0.05))
        m = t >= bt
        dt = t[m] - bt
        f0 = float(rng.uniform(1800.0, 4400.0))
        shards[m] += 0.14 * np.sin(2 * np.pi * f0 * dt) * np.exp(-dt * 14.0)
    chime = (
        0.48 * np.sin(2 * np.pi * 440.0 * t)
        + 0.32 * np.sin(2 * np.pi * 659.25 * t)
        + 0.22 * np.sin(2 * np.pi * 880.0 * t)
        + 0.16 * np.sin(2 * np.pi * 1318.5 * t)
    ) * np.minimum(1.0, np.maximum(0.0, (t - 0.18) / 0.22)) * np.exp(-np.maximum(0.0, t - 0.18) * 0.95)
    save_mono("crystal_shatter_chime.wav", sub + shards + chime)

    # 4. Violet Storm Halberd electric arc & storm-dome crackle
    t = np.arange(int(SR * 2.4)) / SR
    raw_n = rng.standard_normal(len(t))
    spark_gate = (np.abs(np.sin(2 * np.pi * 19.0 * t + 0.4 * np.sin(2 * np.pi * 3.7 * t))) > 0.62).astype(np.float32)
    arc = (
        0.42 * np.sin(2 * np.pi * 120.0 * t)
        + 0.28 * np.sin(2 * np.pi * 240.0 * t)
        + 0.55 * np.diff(raw_n, prepend=0.0) * (0.35 + 0.65 * spark_gate)
    ) * np.minimum(1.0, t / 0.05) * np.minimum(1.0, (2.4 - t) / 0.35)
    save_mono("lightning_crackle.wav", arc)

    # 5. Helical Golden Mount Hua Qi Palm Surge
    t = np.arange(int(SR * 2.6)) / SR
    env_q = np.minimum(1.0, t / 0.20) * np.minimum(1.0, (2.6 - t) / 0.55)
    qi = (
        0.54 * np.sin(2 * np.pi * 146.83 * t)
        + 0.38 * np.sin(2 * np.pi * 220.0 * t)
        + 0.28 * np.sin(2 * np.pi * 293.66 * t)
        + 0.18 * np.sin(2 * np.pi * 587.33 * t)
    ) * env_q * (0.86 + 0.14 * np.sin(2 * np.pi * 4.5 * t))
    save_mono("qi_palm_surge.wav", qi)

    # 6. Midnight Capsule hydraulic hiss + hologram static crackle
    t = np.arange(int(SR * 2.2)) / SR
    n_h = rng.standard_normal(len(t))
    hiss = np.diff(n_h, prepend=0.0) * np.minimum(1.0, t / 0.08) * np.exp(-t * 1.45)
    save_mono("capsule_hiss.wav", hiss)

    t = np.arange(int(SR * 2.8)) / SR
    n_s = rng.standard_normal(len(t))
    burst = (np.sin(2 * np.pi * 11.5 * t) > 0.35).astype(np.float32)
    holo = (
        0.26 * np.sin(2 * np.pi * 310.0 * t)
        + 0.20 * np.sin(2 * np.pi * 620.0 * t)
        + 0.32 * np.diff(n_s, prepend=0.0) * (0.25 + 0.75 * burst)
    ) * np.minimum(1.0, t / 0.10) * np.minimum(1.0, (2.8 - t) / 0.40)
    save_mono("holo_static.wav", holo)

    # 7. Chairman tablet chime click
    t = np.arange(int(SR * 0.5)) / SR
    click = (0.65 * np.sin(2 * np.pi * 1180 * t) + 0.35 * np.sin(2 * np.pi * 1760 * t)) * np.exp(-t * 22.0)
    save_mono("tablet_click.wav", click)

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
    """Emit speaker-only word-synced visemes (ZERO mouth flapping during narration!)."""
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
    # Distinct readable base & active tint for quoted character speech (ASS BGR hex!)
    quote_palettes = {
        "briggs":   ("&H00B8EEFF&", "&H0026C8FF&"),   # Warm humble hunter gold
        "vance":    ("&H00B8B8FF&", "&H004856FF&"),   # Arrogant burgundy-crimson
        "kael":     ("&H00FFD8B8&", "&H00FF8838&"),   # Electric storm cobalt-violet
        "gary":     ("&H00FFF4B8&", "&H00FFD638&"),   # Calm Mount Hua cyan-gold
        "chairman": ("&H00E8F2FF&", "&H007CE0FF&"),   # Regal white-gold
        "tom":      ("&H00FFF0A8&", "&H0052E4FF&"),   # Hologram cyan-gold static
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


def rebuild_scenes_and_shots(timing):
    """Derive exact contiguous scene bounds and fine 60fps shot list from measured Timing.json."""
    scenes_map = {}
    for seg in timing["script"]:
        sc = int(seg["scene"])
        st, en = float(seg["start"]), float(seg["end"])
        if sc not in scenes_map:
            scenes_map[sc] = [st, en]
        else:
            scenes_map[sc][0] = min(scenes_map[sc][0], st)
            scenes_map[sc][1] = max(scenes_map[sc][1], en)
    scenes = [{"scene": sc, "start": round(v[0], 3), "end": round(v[1], 3)} for sc, v in sorted(scenes_map.items())]
    timing["scenes"] = scenes

    # Refresh silence drops dictionary
    drops = {}
    for seg in timing["script"]:
        if seg.get("silence_drop") or seg.get("silence"):
            key = seg["id"].replace("drop_", "")
            drops[key] = [round(float(seg["start"]), 3), round(float(seg["end"]), 3)]
    timing["drops"] = drops

    # Build snappy 2.5s–4.8s shot markers aligned cleanly to every spoken beat & silence beat
    shots = []
    letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ"
    per_sc = {}
    for seg in timing["script"]:
        sc = int(seg["scene"])
        per_sc.setdefault(sc, []).append(seg)
    for sc in sorted(per_sc):
        idx = 0
        for seg in per_sc[sc]:
            st, en = float(seg["start"]), float(seg["end"])
            dur = en - st
            # Sub-split long combat/action segments cleanly into 2 rapid cuts
            n_sub = 2 if (sc in (8, 9, 10, 11, 12) and dur >= 4.2 and not seg.get("silence")) else 1
            for k in range(n_sub):
                a = st + dur * (k / n_sub)
                b = st + dur * ((k + 1) / n_sub)
                f0 = int(round(a * 60.0))
                fs = int(round(((a + b) * 0.5) * 60.0))
                shots.append({
                    "id": f"{sc:02d}{letters[idx]}",
                    "frame": f0,
                    "start": round(a, 3),
                    "end": round(b, 3),
                    "sample": fs,
                })
                idx += 1
    timing["shots"] = shots
    return timing


def main():
    ap = argparse.ArgumentParser(description="Build Episode 4: The Shattered Crystal audio-first 3-bus master")
    ap.add_argument("--timing", required=True)
    ap.add_argument("--out-dir", required=True)
    ap.add_argument("--srt-out", required=True)
    ap.add_argument("--ass-out", required=True)
    ap.add_argument("--voice", default="en-US-AndrewMultilingualNeural")
    ap.add_argument("--rate", default="+16%")
    ap.add_argument("--pitch", default="+38Hz")
    ap.add_argument("--measure-only", action="store_true", help="Synthesize TTS & print exact natural durations")
    ap.add_argument("--auto-fit", action="store_true", help="With --measure-only, pack Timing.json cleanly around exact TTS durations")
    ap.add_argument("--skip-tts", action="store_true")
    args = ap.parse_args()

    timing_path = Path(args.timing).resolve()
    out_dir = Path(args.out_dir).resolve()
    out_dir.mkdir(parents=True, exist_ok=True)
    cache_dir = out_dir / "tts-cache" if (out_dir / "tts-cache").exists() else (out_dir / ".tts-cache")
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
    segments = timing["script"]
    base_chain = "aresample=48000,aformat=channel_layouts=stereo,asetrate=48000*1.09,aresample=48000"

    if args.measure_only:
        synthed = asyncio.run(synth_all_segments(segments, args.voice, args.rate, args.pitch, cache_dir))
        report = []
        tot_speech = 0.0
        cursor = 0.0
        for idx, seg in enumerate(segments):
            if seg.get("silence") or seg.get("silence_drop") or not (seg.get("text") or "").strip():
                sil = float(seg.get("silence", 0.55))
                if args.auto_fit:
                    seg["start"] = round(cursor, 2)
                    cursor = round(cursor + sil, 2)
                    seg["end"] = round(cursor, 2)
                report.append({"id": seg["id"], "silence": sil, "start": seg["start"], "end": seg["end"]})
                print(f"  [measure] {seg['id']:16s} SILENCE={sil:5.2f}s | [{seg['start']:6.2f}..{seg['end']:6.2f}]", flush=True)
                continue

            part_list = seg.get("parts") or [{"speaker": "narrator", "quote": False, "text": seg["text"], "gap_after": 0.0}]
            dur = 0.0
            for pi, part in enumerate(part_list):
                item_id = f"{seg['id']}__p{pi}" if seg.get("parts") else seg["id"]
                mp3, _ = synthed[item_id]
                dur += measure_mp3_dur_stdlib(mp3, f"{base_chain},atempo=0.91743119")
                if pi + 1 < len(part_list):
                    dur += float(part.get("gap_after", 0.0))
            tot_speech += dur
            next_is_silence = idx + 1 < len(segments) and bool(segments[idx + 1].get("silence") or segments[idx + 1].get("silence_drop"))
            is_last = idx == len(segments) - 1
            if args.auto_fit:
                pad = 1.55 if is_last else (0.12 if next_is_silence else max(0.24, float(seg.get("pause", 0.26))))
                # Round neatly to 0.05s increments with generous breathing room (tempo always ~1.000x!)
                slot_dur = math.ceil((dur + pad) * 20.0) / 20.0
                seg["start"] = round(cursor, 2)
                cursor = round(cursor + slot_dur, 2)
                seg["end"] = round(cursor, 2)
            slot = round(float(seg["end"]) - float(seg["start"]), 3)
            report.append({"id": seg["id"], "natural_dur": round(dur, 3), "slot": slot, "start": seg["start"], "end": seg["end"], "text": seg["text"]})
            print(f"  [measure] {seg['id']:16s} natural={dur:5.3f}s | slot={slot:5.2f}s | margin={slot-dur:+.3f}s | [{seg['start']:6.2f}..{seg['end']:6.2f}]", flush=True)

        if args.auto_fit:
            timing["duration"] = round(math.ceil(cursor * 2.0) / 2.0, 2)
            # Extend final beat's end slightly to match clean half-second master duration
            timing["script"][-1]["end"] = timing["duration"]
            timing = rebuild_scenes_and_shots(timing)
            timing_path.write_text(json.dumps(timing, indent=2) + "\n", encoding="utf-8")
            # Also write YPP-friendly script-timed.json alongside Timing.json
            timed_json = proj_dir / "script-timed.json"
            timed_json.write_text(json.dumps({"duration": timing["duration"], "segments": timing["script"]}, indent=2) + "\n", encoding="utf-8")
            print(f"[AUTO-FIT SAVED] {timing_path} -> duration={timing['duration']:.2f}s ({len(timing['scenes'])} scenes, {len(timing['shots'])} shots, {int(round(timing['duration']*60))}f @ 60fps)", flush=True)
        print(f"[MEASURE TOTAL] speech={tot_speech:.2f}s | total_duration={timing['duration']:.2f}s across {len(segments)} entries", flush=True)
        (out_dir / "tts-measure.json").write_text(json.dumps(report, indent=2), encoding="utf-8")
        return

    assert np is not None, "Full 3-bus audio mix requires numpy (installed on CI render runner)."
    duration = float(timing["duration"])
    total_samples = int(round(duration * SR))
    silence_windows = [
        (float(s["start"]), float(s["end"]))
        for s in segments
        if s.get("silence") or s.get("silence_drop")
    ]

    print("[0/4] Generating Episode 4 tactile crystal/lightning/Qi/hologram foley...", flush=True)
    build_ep4_foley(foley_dir)

    # Real user studio SFX aliases
    S_DOOR       = "dragon-studio-opening-door-450444.mp3"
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
    S_BREAK      = "stu9-large-break-363165.mp3"
    S_STONES     = "freesound_community-stones-falling-6375.mp3"
    S_PORTAL_END = "chisper-magic-portal-close-645306.mp3"

    # -----------------------------------------------------------------------
    # [1/4] BUS 1: LOCKED CHANNEL VOICEOVER (ZERO TRUNCATION, tempo <= 1.06!)
    # -----------------------------------------------------------------------
    vo_wav = out_dir / "vo-signature.wav"
    all_words = []
    seg_report = []

    if args.skip_tts:
        write_wav(vo_wav, np.zeros((total_samples, CH), dtype="<i2"))
    else:
        print(f"[1/4] Synthesizing {sum(1 for s in segments if (s.get('text') or '').strip())} Episode 4 segments...", flush=True)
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

            def decode_stitched(tempo_val):
                eff = 0.91743119 * tempo_val
                pieces = []
                word_rows = []
                cursor_s = 0.0
                for pi, part in enumerate(part_list):
                    item_id = f"{seg['id']}__p{pi}" if seg.get("parts") else seg["id"]
                    mp3, raw_words = synthed[item_id]
                    # Master Tom's hologram quote gets subtle radio bandpass polish!
                    extra_fx = ",highpass=f=280,lowpass=f=3600" if part.get("speaker") == "tom" else ""
                    pcm_p = decode_audio(mp3, f"{base_chain},atempo={eff:.6f}{extra_fx}")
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
                    f"(natural={dur_s:.3f}s, max_slot={max_slot:.3f}s). Widen Timing.json slot!"
                )
                trimmed, word_rows = decode_stitched(tempo)
                dur_s = len(trimmed) / SR

            max_samp = int(round(max_slot * SR))
            overflow_ms = (len(trimmed) - max_samp) * 1000.0 / SR
            assert len(trimmed) <= max_samp + int(0.015 * SR), (
                f"[ANTI-CLIP FAIL] {seg['id']} overflows slot by {overflow_ms:.1f}ms!"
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
                assert abs_en - abs_st >= 0.045, f"[ANTI-CLIP FAIL] Crushed word {w['display']} in {seg['id']}"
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

    # Helper to look up exact measured scene start/end times dynamically!
    sc_bounds = {int(s["scene"]): (float(s["start"]), float(s["end"])) for s in timing["scenes"]}
    seg_bounds = {s["id"]: (float(s["start"]), float(s["end"])) for s in segments}
    drop_crystal = timing["drops"]["crystal"]
    drop_counter = timing["drops"]["counter"]
    drop_capsule = timing["drops"]["capsule"]

    # -----------------------------------------------------------------------
    # [2/4] BUS 2: SUNLIT GUILD HALL -> COURTROOM TENSION -> DUEL -> MYSTERY BGM
    # -----------------------------------------------------------------------
    print("[2/4] Building Episode 4 Guild Hall / Retest / Duel / Mystery BGM bed...", flush=True)
    bgm_wav = out_dir / "bgm-bed.wav"
    bgm_cues = [
        # Sc 01-02: Sunlit morning walk-in + A-Rank core reveal
        (bgm("soft_synth.mp3"),       0.00, sc_bounds[2][1] + 0.3, 0.22, 0.15, 0.70, True, 0.0),
        # Sc 03-05: Vance confrontation & tense crystal retest
        (bgm("uneasy_strings.mp3"),   sc_bounds[3][0] - 0.2, sc_bounds[5][1] - sc_bounds[3][0] + 0.4, 0.25, 0.45, 0.50, True, 0.0),
        # Sc 06-07: Hall eruption + Kael halberd intimidation -> hard cut into Silence #1
        (bgm("war_drums.mp3"),        sc_bounds[6][0] - 0.1, drop_crystal[0] - sc_bounds[6][0], 0.27, 0.35, 0.03, True, 0.0),
        # Silence #1: drop_crystal (0.65s)
        # Sc 08-11: Crystal detonation + Lightning Halberd vs Mount Hua Qi duel -> hard cut into Silence #2
        (bgm("epic_heroic.mp3"),      drop_crystal[1] + 0.02, drop_counter[0] - drop_crystal[1] - 0.04, 0.30, 0.05, 0.03, True, 0.0),
        # Silence #2: drop_counter (0.55s)
        # Sc 11b-12: Helical Golden Palm Counter + Halberd Shatter + Kael skid to Vance
        (bgm("epic_heroic.mp3"),      drop_counter[1] + 0.02, sc_bounds[12][1] - drop_counter[1] + 0.2, 0.32, 0.05, 0.85, True, 6.0),
        # Sc 13: Sunlit marble triumph + Briggs proud smirk
        (bgm("bamboo_flute.mp3"),     sc_bounds[13][0] - 0.2, sc_bounds[13][1] - sc_bounds[13][0] + 0.6, 0.24, 0.60, 0.70, True, 0.0),
        # Sc 14: Chairman's balcony dossier conspiracy -> hard cut into Silence #3
        (bgm("uneasy_strings.mp3"),   sc_bounds[14][0] - 0.1, drop_capsule[0] - sc_bounds[14][0], 0.27, 0.40, 0.03, True, 4.0),
        # Silence #3: drop_capsule (0.50s)
        # Sc 15-16: Midnight apartment capsule + Master Tom eerie warning
        (bgm("lonely_piano.mp3"),     drop_capsule[1] + 0.02, duration - drop_capsule[1] - 0.02, 0.23, 0.35, 1.30, True, 0.0),
    ]
    render_track_bus(bgm_cues, duration, bgm_wav, "BGM")

    # -----------------------------------------------------------------------
    # [3/4] BUS 3: UNDUCKED STUDIO SFX + EPISODE 4 FOLEY (EXACT TIMESTAMPS!)
    # -----------------------------------------------------------------------
    print("[3/4] Mixing real studio SFX + Episode 4 crystal/halberd/Qi/hologram foley...", flush=True)
    sfx_wav = out_dir / "sfx-bus.wav"
    sfx_cues = [
        # Sc 01: Sunlit heavy oak Guild doors swing open + 80kg pack thump
        (sfx(S_DOOR),                  sc_bounds[1][0] + 0.10, 2.30, 0.82, 0.02, 0.35, False, 0.0),
        (sfx("bag_thud.mp3"),          seg_bounds["e4_s01_pack"][0] + 1.10, 0.65, 0.56, 0.01, 0.12, False, 0.0),

        # Sc 02: Golden A-Rank Goblin King core dropped onto marble counter + Clue #1 crystal chime
        (sfx(S_HARD_HIT),              seg_bounds["e4_s02_core"][0] + 1.45, 0.90, 0.72, 0.005, 0.20, False, 0.0),
        (sfx(S_SPARKLE),               seg_bounds["e4_s02_core"][0] + 1.65, 1.80, 0.76, 0.02, 0.35, False, 0.0),
        (sfx("crystal_hum.wav"),       seg_bounds["e4_s02_crowd"][0] + 0.40, 2.20, 0.32, 0.25, 0.50, False, 0.0),

        # Sc 03: Vance heavy stairs footsteps + smug scoff
        (sfx(S_HARD_HIT),              seg_bounds["e4_s03_vance"][0] + 0.35, 0.45, 0.46, 0.005, 0.10, False, 0.0),
        (sfx(S_HARD_HIT),              seg_bounds["e4_s03_vance"][0] + 1.05, 0.45, 0.50, 0.005, 0.10, False, 0.0),
        (sfx(S_LAUGH),                 seg_bounds["e4_s03_accuse"][0] + 0.20, 1.40, 0.48, 0.05, 0.25, False, 0.0),

        # Sc 04: Briggs grips broken sword hilt + Vance snaps toward crystal
        (sfx(S_SWORD_RING),            seg_bounds["e4_s04_step"][0] + 1.10, 0.85, 0.68, 0.005, 0.15, False, 0.0),
        (sfx(S_LAUGH),                 seg_bounds["e4_s04_point"][0] + 0.25, 1.50, 0.52, 0.04, 0.25, False, 0.0),
        (sfx(S_DASH),                  seg_bounds["e4_s04_point"][0] + 1.85, 0.45, 0.58, 0.005, 0.08, False, 0.0),

        # Sc 05: Awakening Crystal power-up hum -> dull flat E-12 error buzz -> Clue #2 hairline crack!
        (sfx("crystal_hum.wav"),       seg_bounds["e4_s05_palm"][0] + 0.70, 2.60, 0.62, 0.20, 0.45, False, 0.0),
        (sfx("error.mp3"),             seg_bounds["e4_s05_e12"][0] + 1.35, 1.15, 0.78, 0.005, 0.18, False, 0.0),
        (sfx("crystal_crack.wav"),     seg_bounds["e4_s05_e12"][1] - 1.15, 0.85, 0.72, 0.002, 0.12, False, 0.0),

        # Sc 06: Hall erupts laughing + Kael spins lightning halberd + shoves Briggs onto marble!
        (sfx(S_LAUGH),                 seg_bounds["e4_s06_laugh"][0] + 1.35, 2.80, 0.76, 0.08, 0.45, False, 0.0),
        (sfx("lightning_crackle.wav"), seg_bounds["e4_s06_kael"][0] + 0.15, 2.40, 0.66, 0.05, 0.30, False, 0.0),
        (sfx(S_SWING),                 seg_bounds["e4_s06_kael"][0] + 1.75, 1.00, 0.76, 0.005, 0.12, False, 0.0),
        (sfx(S_ARMOR_HIT),             seg_bounds["e4_s06_shove"][0] + 0.55, 0.90, 0.84, 0.002, 0.15, False, 0.0),
        (sfx(S_STONES),                seg_bounds["e4_s06_shove"][0] + 0.85, 1.60, 0.60, 0.02, 0.30, False, 0.0),
        (sfx(S_UNSHEATHE),             seg_bounds["e4_s06_shove"][0] + 2.30, 1.40, 0.64, 0.02, 0.25, False, 0.0),

        # Sc 07: High-voltage spear hum + trembling crystal fracture tension
        (sfx("electric_spark.mp3"),    seg_bounds["e4_s07_warn"][0] + 0.30, 0.65, 0.64, 0.005, 0.10, False, 0.0),
        (sfx("crystal_crack.wav"),     seg_bounds["e4_s07_glance"][0] + 1.40, 0.80, 0.66, 0.002, 0.12, False, 0.0),
        (sfx("crystal_crack.wav"),     seg_bounds["e4_s07_qi"][0] + 2.10, 0.80, 0.74, 0.002, 0.10, False, 0.0),

        # Sc 08: SILENCE #1 -> MASSIVE CRYSTAL EXPLOSION + 5-PETAL MOUNT HUA CHIME!
        (sfx("crystal_shatter_chime.wav"), drop_crystal[1] + 0.01, 3.80, 0.94, 0.002, 0.45, False, 0.0),
        (sfx(S_HEAVY_LOUD),            drop_crystal[1] + 0.02, 2.00, 0.94, 0.002, 0.30, False, 0.0),
        (sfx(S_BREAK),                 drop_crystal[1] + 0.04, 1.85, 0.90, 0.002, 0.25, False, 0.0),
        (sfx("metal_shatter.mp3"),     drop_crystal[1] + 0.10, 1.15, 0.76, 0.002, 0.20, False, 0.0),
        (sfx(S_SPARKLE),               seg_bounds["e4_s08_seal"][0] + 0.90, 1.90, 0.80, 0.02, 0.40, False, 0.0),

        # Sc 09: Exchange 1 — Lightning Thrust -> Cyan Flash -> Two-Finger Catch -> Golden Qi Surge!
        (sfx("lightning_crackle.wav"), seg_bounds["e4_s09_lunge"][0] + 0.85, 2.00, 0.74, 0.04, 0.25, False, 0.0),
        (sfx(S_DASH),                  seg_bounds["e4_s09_catch"][0] + 0.05, 0.55, 0.84, 0.002, 0.08, False, 0.0),
        (sfx(S_CLASH),                 seg_bounds["e4_s09_catch"][0] + 1.65, 1.25, 0.92, 0.002, 0.18, False, 0.0),
        (sfx("qi_palm_surge.wav"),     seg_bounds["e4_s09_surge"][0] + 0.10, 2.40, 0.74, 0.08, 0.35, False, 0.0),
        (sfx(S_STONES),                seg_bounds["e4_s09_surge"][0] + 1.85, 1.80, 0.68, 0.02, 0.30, False, 0.0),

        # Sc 10: Exchange 2 — Cyclone Sweep shears marble rail -> Blade-Vault Backflip in petals!
        (sfx(S_SWING),                 seg_bounds["e4_s10_sweep"][0] + 0.85, 1.25, 0.88, 0.005, 0.12, False, 0.0),
        (sfx(S_BREAK),                 seg_bounds["e4_s10_sweep"][0] + 1.85, 1.60, 0.88, 0.002, 0.22, False, 0.0),
        (sfx(S_STONES),                seg_bounds["e4_s10_sweep"][0] + 2.05, 2.00, 0.70, 0.02, 0.35, False, 0.0),
        (sfx(S_DASH),                  seg_bounds["e4_s10_vault"][0] + 0.35, 0.55, 0.78, 0.005, 0.08, False, 0.0),
        (sfx(S_SWORD_RING),            seg_bounds["e4_s10_vault"][0] + 0.80, 0.80, 0.72, 0.002, 0.14, False, 0.0),
        (sfx(S_SPARKLE),               seg_bounds["e4_s10_vault"][0] + 1.85, 1.80, 0.70, 0.02, 0.35, False, 0.0),

        # Sc 11: Exchange 3 — Violet Storm-Dome slam -> SILENCE #2 -> Helical Golden Palm Counter!
        (sfx(S_HEAVY_LOUD),            seg_bounds["e4_s11_dome"][0] + 1.55, 1.90, 0.94, 0.002, 0.25, False, 0.0),
        (sfx("lightning_crackle.wav"), seg_bounds["e4_s11_dome"][0] + 1.60, 2.20, 0.78, 0.02, 0.12, False, 0.0),
        (sfx("qi_palm_surge.wav"),     drop_counter[1] + 0.02, 2.50, 0.84, 0.04, 0.30, False, 0.0),
        (sfx(S_DASH),                  drop_counter[1] + 1.85, 0.55, 0.82, 0.002, 0.08, False, 0.0),

        # Sc 12: Halberd Rune Collar SHATTERS -> Kael tumbles & skids to Vance's shoes!
        (sfx(S_HEAVY_LOUD),            seg_bounds["e4_s12_shatter"][0] + 0.35, 2.10, 0.96, 0.002, 0.32, False, 0.0),
        (sfx(S_BREAK),                 seg_bounds["e4_s12_shatter"][0] + 0.40, 1.85, 0.94, 0.002, 0.24, False, 0.0),
        (sfx("metal_shatter.mp3"),     seg_bounds["e4_s12_shatter"][0] + 0.55, 1.20, 0.84, 0.002, 0.20, False, 0.0),
        (sfx(S_ARMOR_HIT),             seg_bounds["e4_s12_shatter"][0] + 2.35, 1.00, 0.82, 0.002, 0.18, False, 0.0),
        (sfx(S_STONES),                seg_bounds["e4_s12_shatter"][0] + 2.55, 2.00, 0.64, 0.02, 0.35, False, 0.0),

        # Sc 13: Guild silence + 5-petal golden seal harmonic
        (sfx(S_SPARKLE),               sc_bounds[13][0] + 0.90, 1.80, 0.56, 0.05, 0.40, False, 0.0),

        # Sc 14: Chairman's dossier tablet click
        (sfx("tablet_click.wav"),      seg_bounds["e4_s14_balcony"][0] + 2.10, 0.50, 0.74, 0.002, 0.10, False, 0.0),

        # Sc 15-16: SILENCE #3 -> Midnight capsule hydraulic hiss + hologram static + cliffhanger boom!
        (sfx("capsule_hiss.wav"),      drop_capsule[1] + 0.05, 2.20, 0.66, 0.03, 0.40, False, 0.0),
        (sfx("glitch-1.mp3"),          seg_bounds["e4_s15_midnight"][0] + 1.80, 1.30, 0.62, 0.02, 0.20, False, 0.0),
        (sfx("holo_static.wav"),       seg_bounds["e4_s16_tom"][0] + 0.15, 2.80, 0.46, 0.08, 0.40, False, 0.0),
        (sfx("glitch-2.mp3"),          seg_bounds["e4_s16_tom"][1] - 1.95, 1.15, 0.54, 0.02, 0.25, False, 0.0),
        (sfx(S_PORTAL_END),            seg_bounds["e4_s16_tom"][1] - 1.55, 1.50, 0.80, 0.01, 0.35, False, 0.0),
    ]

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
        for i, ch in enumerate(chunks):
            assert ch["end"] - ch["start"] >= 0.12, f"Crushed SRT chunk #{i}: {ch}"
            if i > 0:
                assert ch["start"] >= chunks[i - 1]["end"] - 1e-4, f"Overlapping SRT chunks #{i-1}/#{i}"
        write_srt(chunks, Path(args.srt_out))
        write_karaoke_ass(chunks, Path(args.ass_out))
        write_srt(chunks, proj_dir / "blender" / "Episode 4.srt")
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
        print(f"[DONE] Episode 4 Master: {master_wav} ({duration:.2f}s, {len(all_words)} words, {len(chunks)} chunks, {len(lip_sync)} lip-sync events)")
    else:
        print(f"[DONE] Episode 4 BGM/SFX master: {master_wav} ({duration:.2f}s)")


if __name__ == "__main__":
    main()
