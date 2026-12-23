#!/usr/bin/env python3
"""
3-Bus Studio Audio Engine (v2 — Ultra Director's Cut with 19 New Real Recorded SFX!)
====================================================================================
Integrates the user's newly downloaded real studio SFX (`assets/sfx/studio/`):
  - Mocking elders/guards laughing (`universfield-men-laughing-03-242216.mp3`)
  - Dashing / flash-steps (`dragon-studio-whoosh-effect-382717.mp3`)
  - Crystal / Qi decode sparkle (`humordome-fairy-sparkle-451415.mp3`)
  - Super long sword unsheathing scrape (`daviddumaisaudio-super-long-unsheathing-sword-scrape-185436.mp3`)
  - Sword swing, slice & ring (`daviddumaisaudio-sword-slash-and-swing-185432.mp3`, `dragon-studio-sword-slice-2-393845.mp3`, `musicholder-sword-sound-260274.mp3`)
  - Metallic sword clash & sword-on-armor impact (`u_fe12rqkbth-sword-clash-241729.mp3`, `dragon-studio-armor-impact-from-sword-393843.mp3`)
  - Hard & heavy ground/palm impacts (`dragon-studio-hard-heavy-impact-515256.mp3`, `dragon-studio-heavy-impact-loud-515259.mp3`)
  - Wooden catch smash, boulder/steel shatter & falling stones (`floraphonic-wood-smash-3-170418.mp3`, `stu9-large-break-363165.mp3`, `freesound_community-stones-falling-6375.mp3`)
  - Massive creaking Grand Gate door opening (`dragon-studio-opening-door-450444.mp3`)
  - Siege war horn & drums + soldier war chant (`soundmarker33-war-horn-and-drums-512545.mp3`, `freesound_community-us-soldier-war-chant-88647.mp3`)
  - Portal close snap & dark Red Gate demonic drone (`chisper-magic-portal-close-645306.mp3`, `alesiadavina-dark-portal-opening-sound-effect-demonic-drone-543157.mp3`)

Masters to -14 LUFS / -1.65 dBTP with exact 0.000000 RMS silence across all 3 drops!
"""
import argparse
import asyncio
import hashlib
import json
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
    "FROZE", "BLAZED", "REWARD", "LOCKED", "DEATH", "REAL", "RUINED", "FAILURE",
    "LAUGHTER", "FROZEN", "STRONGER", "GRIND", "GRANDMASTER", "HEART", "BLINKED",
    "TRAIN", "BROKE", "MERIDIANS", "QI", "GOLDEN", "BOULDER", "GRANITE", "SLICED",
    "THOUSAND", "WAR-ARMORED", "BURN", "GENERAL", "GATE", "SINGING", "SPARKS",
    "DASHED", "PARRY", "SPIN-KICK", "VANISH", "SKY-SLAM", "SHATTERING", "THUNDER",
    "CHARGED", "SKULL", "BAREHANDED", "SHATTERED", "LAUNCHED", "UNLOCKED",
    "CARRYOVER", "VORTEX", "SIRENS", "TRAP", "PART", "THREE",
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

    # Holographic panel pop
    t = np.arange(int(SR * 0.40)) / SR
    f_sw = 560.0 + 1780.0 * (1.0 - np.exp(-t * 15.0))
    sw = np.sin(2 * np.pi * np.cumsum(f_sw) / SR) * np.minimum(1.0, t / 0.015) * np.exp(-t * 11.0) * 0.65
    ch = np.sin(2 * np.pi * 2480.0 * t) * np.exp(-((t - 0.09) / 0.08) ** 2) * 0.45
    save_mono("holo_pop.wav", sw + ch)

    # Mount Hua bronze temple bell
    t = np.arange(int(SR * 2.8)) / SR
    bell = (
        0.65 * np.sin(2 * np.pi * 196.0 * t) * np.exp(-t * 1.15)
        + 0.42 * np.sin(2 * np.pi * 392.4 * t) * np.exp(-t * 1.75)
        + 0.28 * np.sin(2 * np.pi * 587.8 * t) * np.exp(-t * 2.40)
        + 0.18 * np.sin(2 * np.pi * 932.3 * t) * np.exp(-t * 3.80)
    ) * np.minimum(1.0, t / 0.006)
    save_mono("temple_bell.wav", bell)

    # Golden Qi harmonic meridian resonance hum
    t = np.arange(int(SR * 3.2)) / SR
    env = np.minimum(1.0, t / 0.35) * np.minimum(1.0, (3.2 - t) / 0.70)
    trem = 0.88 + 0.12 * np.sin(2 * np.pi * 2.6 * t)
    qi = (
        0.55 * np.sin(2 * np.pi * 146.83 * t)
        + 0.38 * np.sin(2 * np.pi * 220.0 * t)
        + 0.28 * np.sin(2 * np.pi * 293.66 * t)
        + 0.18 * np.sin(2 * np.pi * 440.0 * t)
    ) * env * trem
    save_mono("qi_pulse.wav", qi)

    # 18-shard metallic cascade layer
    t = np.arange(int(SR * 1.35)) / SR
    n = rng.standard_normal(len(t))
    sh = np.sin(2 * np.pi * (110 * np.exp(-t * 8) + 36) * t) * np.exp(-t * 5.0) * 0.8 + n * np.exp(-t * 36.0) * 0.75
    for idx in range(16):
        ht = 0.01 + idx * 0.048 + (idx % 3) * 0.012
        m = t >= ht
        dt = t[m] - ht
        f0 = 3100.0 + (idx * 570) % 4200
        sh[m] += (0.55 - 0.025 * idx) * np.sin(2 * np.pi * f0 * dt) * np.exp(-dt * 18.0)
    save_mono("blade_shatter.wav", sh)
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
                                        {"text": chunk["text"], "start": st, "end": st + chunk["duration"] / 1e7}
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
    ap = argparse.ArgumentParser(description="Build Ep 2 Ultra Director's Cut 3-bus audio mix")
    ap.add_argument("--timing", required=True)
    ap.add_argument("--bed", default="")
    ap.add_argument("--out-dir", required=True)
    ap.add_argument("--srt-out", required=True)
    ap.add_argument("--ass-out", required=True)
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

    print("[0/4] Generating subtle resonance foley + loading 19 new user studio SFX...", flush=True)
    build_mount_hua_foley(foley_dir)

    # Shorthand aliases for the newly downloaded user studio SFX!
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

    # -----------------------------------------------------------------------
    # [1/4] BUS 1: LOCKED CHANNEL VOICEOVER (TRUE 48 kHz BEFORE 1.09x LIFT)
    # -----------------------------------------------------------------------
    vo_wav = out_dir / "vo-signature.wav"
    all_words = []
    seg_report = []

    if args.skip_tts:
        write_wav(vo_wav, np.zeros((total_samples, CH), dtype="<i2"))
    else:
        print(f"[1/4] Synthesizing {sum(1 for s in segments if (s.get('text') or '').strip())} Ep 2 Ultra segments...", flush=True)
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
            guard = 0.08 if (next_is_silence or idx == len(segments) - 1) else min(0.22, float(seg.get("pause", 0.35)) * 0.55)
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
                    {"text": w["text"], "display": w["display"], "start": round(abs_st, 3), "end": round(abs_en, 3), "seg": seg["id"]}
                )
            seg_report.append({"id": seg["id"], "start": s_start, "end": s_end, "speech_dur": round(dur_s, 3), "tempo": round(tempo, 3)})
            print(f"  [slot] {seg['id']:16s} {s_start:6.2f}-{s_end:6.2f}s (slot={s_end-s_start:5.2f}s | speech={dur_s:5.2f}s | tempo={tempo:.3f}x)", flush=True)

        write_wav(vo_wav, np.clip(vo_canvas, -32767, 32767).astype("<i2"))

    # -----------------------------------------------------------------------
    # [2/4] BUS 2: WUXIA / ORCHESTRAL BGM BED (SIDECHAIN-DUCKED UNDER VO)
    # -----------------------------------------------------------------------
    print("[2/4] Building Mount Hua orchestral/wuxia BGM bed...", flush=True)
    bgm_wav = out_dir / "bgm-bed.wav"
    bgm_cues = [
        (bgm("soft_synth.mp3"),      0.00, 15.20, 0.22, 0.15, 1.10, True, 0.0),
        (bgm("lonely_piano.mp3"),   14.40, 22.00, 0.22, 0.90, 1.10, True, 0.0),
        (bgm("bamboo_flute.mp3"),   35.40, 23.00, 0.25, 0.80, 0.90, True, 0.0),
        (bgm("soft_synth.mp3"),     57.60, 21.00, 0.23, 0.80, 1.00, True, 0.0),
        (bgm("uneasy_strings.mp3"), 77.80, 10.20, 0.23, 0.70, 0.80, True, 0.0),
        (bgm("war_drums.mp3"),      87.00, 51.33, 0.26, 0.50, 0.04, True, 0.0),
        (sfx("riser.mp3"),         134.00,  4.33, 0.34, 0.35, 0.03, False, 2.0),
        (bgm("epic_heroic.mp3"),   139.02, 20.50, 0.30, 0.05, 1.10, True, 0.0),
        (bgm("soft_synth.mp3"),    159.00,  4.43, 0.24, 0.35, 0.04, True, 0.0),
        (bgm("uneasy_strings.mp3"),164.02, 11.95, 0.26, 0.08, 1.40, True, 0.0),
    ]
    render_track_bus(bgm_cues, duration, bgm_wav, "BGM")

    # -----------------------------------------------------------------------
    # [3/4] BUS 3: UNDUCKED REAL RECORDED STUDIO SFX (SYNCED TO 113 SHOTS!)
    # -----------------------------------------------------------------------
    print("[3/4] Mixing 19 real recorded user studio SFX synced to 113 shots & fight-score...", flush=True)
    sfx_wav = out_dir / "sfx-bus.wav"
    sfx_cues = [
        # Sc 01 (0-5): Ep 1 Continuation — Temple Bell + Flickering Neon-Blue Crystal Sparkle!
        (sfx("temple_bell.wav"),     0.05,  2.80, 0.54, 0.005, 0.55, False, 0.0),
        (sfx("holo_pop.wav"),        1.15,  0.40, 0.62, 0.005, 0.08, False, 0.0),
        (sfx(S_SPARKLE),             1.25,  1.80, 0.66, 0.01,  0.30, False, 0.0),
        (sfx("electric_spark.mp3"),  2.55,  0.45, 0.54, 0.005, 0.08, False, 0.0),

        # Sc 02 (5-15): Locked Quest Panel Error + Crystal Shimmer + Mirror!
        (sfx("error.mp3"),           5.10,  0.72, 0.88, 0.005, 0.12, False, 0.52),
        (sfx(S_SPARKLE),             6.75,  1.50, 0.55, 0.01,  0.25, False, 0.0),
        (sfx("morning_birds.mp3"),   8.40,  6.20, 0.16, 0.35,  0.50, True,  0.0),
        (sfx(S_DASH),               12.00,  0.55, 0.52, 0.005, 0.08, False, 0.0),

        # Sc 03 (15-27): Armored Guards Shove + Real Men Laughing + Why Gary Smiles!
        (sfx(S_DASH),               16.10,  0.50, 0.62, 0.005, 0.08, False, 0.0),
        (sfx(S_HARD_HIT),           16.45,  1.25, 0.88, 0.002, 0.25, False, 0.0),
        (sfx(S_LAUGH),              17.85,  2.45, 0.64, 0.05,  0.35, False, 0.0),
        (sfx(S_LAUGH),              19.85,  2.10, 0.52, 0.08,  0.30, False, 0.3),
        (sfx("qi_pulse.wav"),       22.40,  3.20, 0.52, 0.20,  0.55, False, 0.0),
        (sfx(S_SPARKLE),            24.10,  1.65, 0.58, 0.01,  0.30, False, 0.0),

        # Sc 04 (27-36): 1,000 Mist Steps + Shrine Seal Awakening!
        (sfx("gravel_crunch.mp3"),  27.80,  0.34, 0.46, 0.005, 0.06, False, 0.0),
        (sfx("gravel_crunch.mp3"),  28.95,  0.34, 0.46, 0.005, 0.06, False, 0.0),
        (sfx("gravel_crunch.mp3"),  30.10,  0.34, 0.46, 0.005, 0.06, False, 0.0),
        (sfx("temple_bell.wav"),    31.90,  2.80, 0.48, 0.01,  0.55, False, 0.0),
        (sfx(S_SPARKLE),            33.50,  1.60, 0.50, 0.02,  0.28, False, 0.0),

        # Sc 05 (36-46): Master Tom Granite-Carving Sword Sweep!
        (sfx(S_SWING),              38.90,  1.15, 0.72, 0.005, 0.15, False, 0.0),
        (sfx(S_SLICE),              39.35,  1.10, 0.68, 0.005, 0.18, False, 0.0),
        (sfx(S_STONES),             39.55,  1.80, 0.54, 0.02,  0.35, False, 0.0),
        (sfx(S_SWING),              43.10,  1.15, 0.76, 0.005, 0.15, False, 0.0),
        (sfx(S_BREAK),              43.55,  1.30, 0.70, 0.005, 0.25, False, 0.0),

        # Sc 06 (46-58): Wooden Blade Whip -> SILENCE #1 (50.45-51.00) -> Wood Smash Catch + Hearty Laugh!
        (sfx(S_SWING),              48.90,  1.25, 0.78, 0.005, 0.08, False, 0.0),
        (sfx(S_DASH),               49.75,  0.55, 0.72, 0.005, 0.04, False, 0.0),
        # --- [SILENCE DROP #1: 50.45-51.00] ---
        (sfx(S_WOOD_SMASH),         51.02,  1.15, 0.94, 0.002, 0.18, False, 0.0),
        (sfx(S_HARD_HIT),           51.02,  1.20, 0.78, 0.002, 0.22, False, 0.0),
        (sfx(S_LAUGH),              54.45,  1.65, 0.48, 0.05,  0.30, False, 0.2),

        # Sc 07 (58-66): Breaking Blocked Meridians + Crystal Sparkle & Golden Qi!
        (sfx("qi_pulse.wav"),       58.30,  3.20, 0.64, 0.20,  0.55, False, 0.0),
        (sfx(S_BREAK),              60.85,  1.45, 0.76, 0.002, 0.22, False, 0.0),
        (sfx(S_SPARKLE),            61.10,  1.80, 0.76, 0.01,  0.28, False, 0.0),
        (sfx("qi_pulse.wav"),       62.40,  3.20, 0.68, 0.15,  0.55, False, 0.0),

        # Sc 08 (66-78): Dawn Sword Swings -> Rain Cliff Posts Real Steel Clashes -> Boulder Split + Falling Stones!
        (sfx(S_SWING),              66.40,  1.20, 0.72, 0.005, 0.15, False, 0.0),
        (sfx(S_SLICE),              67.85,  1.10, 0.74, 0.005, 0.18, False, 0.0),
        (sfx("alley_rain.mp3"),     69.20,  5.60, 0.24, 0.25,  0.35, True,  8.10),
        (sfx(S_CLASH),              69.55,  1.20, 0.88, 0.002, 0.18, False, 0.0),
        (sfx(S_SWORD_RING),         70.75,  0.80, 0.74, 0.002, 0.12, False, 0.0),
        (sfx(S_CLASH),              71.95,  1.20, 0.90, 0.002, 0.18, False, 0.0),
        (sfx(S_CLASH),              73.25,  1.20, 0.90, 0.002, 0.18, False, 0.0),
        (sfx(S_DASH),               75.20,  0.52, 0.68, 0.005, 0.08, False, 0.0),
        (sfx(S_HEAVY_LOUD),         75.80,  1.95, 0.96, 0.002, 0.30, False, 0.0),
        (sfx(S_BREAK),              75.82,  1.80, 0.92, 0.002, 0.25, False, 0.0),
        (sfx(S_STONES),             76.10,  2.40, 0.72, 0.02,  0.40, False, 0.0),

        # Sc 09 (78-87): Courtyard Return — Armored Guards & Elders Freeze -> Razor Petal Slice!
        (sfx("morning_birds.mp3"),  78.20,  5.50, 0.18, 0.30,  0.45, True,  0.0),
        (sfx(S_LAUGH),              78.40,  1.35, 0.42, 0.05,  0.22, False, 0.0),
        (sfx(S_SWORD_RING),         83.95,  0.84, 0.72, 0.002, 0.15, False, 0.0),
        (sfx(S_SLICE),              84.08,  1.25, 0.92, 0.002, 0.20, False, 0.0),

        # Sc 10-11 (87-105): War Horn & Drums + Soldier War Chant + General Greatsword Ground Slam!
        (sfx(S_WAR_HORN),           87.05, 16.50, 0.62, 0.10,  0.85, False, 0.0),
        (sfx("fire_roar.mp3"),      88.50, 16.00, 0.22, 0.40,  0.50, True,  0.0),
        (sfx(S_WAR_CHANT),          91.85,  1.87, 0.62, 0.05,  0.25, False, 0.0),
        (sfx(S_SWING),              97.25,  1.15, 0.76, 0.005, 0.12, False, 0.0),
        (sfx(S_HEAVY_LOUD),         97.60,  2.10, 0.96, 0.002, 0.35, False, 0.0),
        (sfx(S_STONES),             97.85,  2.60, 0.74, 0.02,  0.40, False, 0.0),
        (sfx(S_WAR_CHANT),         102.25,  1.87, 0.64, 0.05,  0.25, False, 0.0),

        # Sc 12 (105-115): Massive Creaking Red Doors Open + Super Long Sword Unsheathing Scrape!
        (sfx(S_DOOR),              108.55,  1.63, 0.92, 0.02,  0.22, False, 0.0),
        (sfx(S_UNSHEATHE),         110.20,  4.40, 0.86, 0.04,  0.38, False, 0.0),
        (sfx(S_SLICE),             113.50,  1.15, 0.66, 0.005, 0.18, False, 0.0),

        # Sc 13 (115-131): Vanguard Armor & Steel Clashes + 60fps 4-Move Duel + Mountain War Chant!
        (sfx(S_CLASH),             115.25,  1.25, 0.90, 0.002, 0.18, False, 0.0),
        (sfx(S_ARMOR_HIT),         116.45,  1.25, 0.88, 0.002, 0.18, False, 0.0),
        (sfx(S_CLASH),             117.65,  1.25, 0.90, 0.002, 0.18, False, 0.0),
        (sfx(S_WAR_CHANT),         126.20,  1.87, 0.78, 0.05,  0.25, False, 0.0),
        (sfx(S_WAR_CHANT),         128.40,  1.87, 0.72, 0.05,  0.28, False, 0.0),

        # Sc 14 (131-149): General Leap -> SILENCE #2 (138.35-139.00) -> Shatter + Qi Palm Ground Impact!
        (sfx("fire_roar.mp3"),     131.20,  7.10, 0.25, 0.25,  0.04, True,  0.0),
        (sfx(S_DASH),              135.40,  0.55, 0.78, 0.005, 0.08, False, 0.0),
        (sfx(S_SWING),             136.95,  1.30, 0.84, 0.005, 0.05, False, 0.0),
        # --- [SILENCE DROP #2: 138.35-139.00] ---
        (sfx(S_HEAVY_LOUD),        139.02,  2.20, 0.96, 0.002, 0.35, False, 0.0),
        (sfx(S_BREAK),             139.04,  1.90, 0.96, 0.002, 0.24, False, 0.0),
        (sfx("blade_shatter.wav"), 139.08,  1.35, 0.92, 0.002, 0.18, False, 0.0),
        (sfx(S_CLASH),             139.15,  1.15, 0.80, 0.002, 0.20, False, 0.0),
        (sfx(S_DASH),              141.45,  0.55, 0.78, 0.005, 0.08, False, 0.0),
        (sfx(S_HARD_HIT),          142.02,  1.85, 0.96, 0.002, 0.30, False, 0.0),
        (sfx(S_ARMOR_HIT),         142.05,  1.40, 0.86, 0.002, 0.22, False, 0.0),
        (sfx(S_STONES),            142.45,  2.80, 0.68, 0.02,  0.40, False, 0.0),

        # Sc 15 (149-159): Golden Sunrise + Crystal Fairy Sparkle Gold Qi Decode!
        (sfx("morning_birds.mp3"), 149.20,  6.50, 0.20, 0.40,  0.50, True,  0.0),
        (sfx("holo_pop.wav"),      151.40,  0.40, 0.68, 0.005, 0.08, False, 0.0),
        (sfx(S_SPARKLE),           151.45,  1.80, 0.92, 0.005, 0.28, False, 0.0),
        (sfx("temple_bell.wav"),   153.50,  2.80, 0.56, 0.005, 0.60, False, 0.0),

        # Sc 16 (159-176): Vortex Plunge + Portal Close -> SILENCE #3 (163.45-164.00) -> 11:47 Shattering E + Dark Red Gate Drone!
        (sfx(S_DASH),              160.80,  0.55, 0.76, 0.005, 0.08, False, 0.0),
        (sfx(S_PORTAL_END),        161.20,  2.22, 0.88, 0.02,  0.04, False, 0.0),
        # --- [SILENCE DROP #3: 163.45-164.00] ---
        (sfx("alley_rain.mp3"),    164.05, 11.80, 0.20, 0.25,  0.45, True,  8.10),
        (sfx(S_SPARKLE),           164.30,  1.70, 0.65, 0.02,  0.28, False, 0.0),
        (sfx(S_BREAK),             166.20,  1.75, 0.94, 0.002, 0.25, False, 0.0),
        (sfx(S_STONES),            166.40,  1.80, 0.56, 0.02,  0.35, False, 0.0),
        (sfx(S_DARK_GATE),         168.40,  7.50, 0.56, 0.35,  0.80, False, 0.0),
        (sfx("city_sirens.mp3"),   169.20,  6.70, 0.32, 0.30,  0.65, True,  0.0),
        (sfx(S_HEAVY_LOUD),        173.20,  2.60, 0.92, 0.002, 0.70, False, 0.0),
    ]

    # Inject frame-exact 60fps fight-score.mjs contact cues using REAL recorded SFX!
    foley_json = proj_dir / "blender" / "cache" / "foley.json"
    if foley_json.exists():
        fight_events = json.loads(foley_json.read_text(encoding="utf-8"))
        ev_map = {
            "steel":  (S_CLASH,      1.05, 0.90),
            "rush":   (S_DASH,       0.55, 0.76),
            "plant":  (S_HARD_HIT,   0.45, 0.54),
            "strike": (S_ARMOR_HIT,  0.95, 0.88),
            "heavy":  (S_HARD_HIT,   1.25, 0.92),
            "slam":   (S_HEAVY_LOUD, 1.85, 0.96),
        }
        duel_offset = float(timing.get("duel_start_sec", 118.8)) - (3414.0 / 30.0)
        for frame_i, ev in fight_events:
            if ev in ev_map:
                fn, d_s, g = ev_map[ev]
                t_s = (float(frame_i) / 30.0) + duel_offset
                sfx_cues.append((sfx(fn), t_s, d_s, g, 0.002, 0.12, False, 0.0))
                if ev == "slam":
                    sfx_cues.append((sfx(S_STONES), t_s + 0.08, 1.80, 0.72, 0.02, 0.35, False, 0.0))
        print(f"  [FIGHT FOLEY] Injected {len(fight_events)} exact real-SFX fight-score contact cues!", flush=True)

    render_track_bus(sfx_cues, duration, sfx_wav, "SFX")

    # -----------------------------------------------------------------------
    # [4/4] 3-BUS MIX + -14 LUFS / -1.65 dBTP + EXACT 0.000000 SILENCE DROPS
    # -----------------------------------------------------------------------
    print("[4/4] Mixing 3 buses & mastering to -14 LUFS / -1.65 dBTP...", flush=True)
    if args.skip_tts:
        fc = "[1:a]volume=0.84[bgm_lv];[2:a]volume=0.94[sfx_lv];[bgm_lv][sfx_lv]amix=inputs=2:duration=first:normalize=0,alimiter=limit=0.95,loudnorm=I=-14:TP=-1.65:LRA=11,aresample=48000[out]"
    else:
        fc = (
            "[0:a]asplit=2[vo_main][vo_sc];"
            "[1:a][vo_sc]sidechaincompress=threshold=0.022:ratio=4.8:attack=22:release=300:makeup=1.0[bgm_duck];"
            "[vo_main]volume=1.18[vo_lv];"
            "[bgm_duck]volume=0.82[bgm_lv];"
            "[2:a]volume=0.96[sfx_lv];"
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
    review_flac = proj_dir / "blender" / "Review.flac"
    subprocess.run(
        ["ffmpeg", "-y", "-nostdin", "-v", "error", "-i", str(master_wav), "-c:a", "flac", str(review_flac)],
        check=True,
    )

    if not args.skip_tts:
        chunks = build_karaoke_chunks(all_words, silence_windows)
        write_srt(chunks, Path(args.srt_out))
        write_karaoke_ass(chunks, Path(args.ass_out))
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
        print(f"[DONE] Ep 2 Ultra Master audio: {master_wav} ({duration:.2f}s, {len(all_words)} words, {len(chunks)} chunks)")
    else:
        print(f"[DONE] Ep 2 Ultra BGM/SFX master: {master_wav} ({duration:.2f}s)")


if __name__ == "__main__":
    main()
