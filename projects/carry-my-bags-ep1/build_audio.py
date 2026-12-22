#!/usr/bin/env python3
"""
Master Audio Mixer & Active-Word Karaoke Engine for 'Carry My Bags — Episode 1: The Mount Hua War'.
- Locked signature channel voice: en-US-AndrewMultilingualNeural, +16%, +38Hz, 1.09x sparkle lift
- Target duration: 172-177s (auto-calibrates strictly <= 178.0s YouTube Shorts cap!)
- 100% CLEAN AUDIO: permanently purged all 10 bad Wikimedia clips (no riveting machines, no podcast
  recordings, no mall chatter, no random coin jingles!); layers clean verified studio SFX + custom
  48 kHz steel sword clashes, Qi meridian pulses, boulder strikes & army war drums!
- Exact 0.000000 RMS enforcement across all 3 dramatic silence drops (`drop_pull`, `drop_blade`, `drop_wake`).
"""
import array
import json
import math
import os
import re
import subprocess
import sys
import wave

PROJ_DIR = os.path.dirname(os.path.abspath(__file__))
STUDIO_DIR = os.path.abspath(os.path.join(PROJ_DIR, "..", ".."))
AUDIO_DIR = os.path.join(PROJ_DIR, "assets", "audio")
SFX_DIR = os.path.join(PROJ_DIR, "assets", "sfx")
BGM_DIR = os.path.join(PROJ_DIR, "assets", "bgm")
QC_DIR = os.path.join(PROJ_DIR, "qc")
os.makedirs(AUDIO_DIR, exist_ok=True)
os.makedirs(QC_DIR, exist_ok=True)
os.makedirs(os.path.join(STUDIO_DIR, "export", "subtitles"), exist_ok=True)

TTS_SCRIPT = os.path.join(STUDIO_DIR, ".agents", "skills", "edge-tts-voiceover", "scripts", "tts_timed.py")
if not os.path.exists(TTS_SCRIPT):
    TTS_SCRIPT = os.path.expanduser("~/.agents/skills/edge-tts-voiceover/scripts/tts_timed.py")

COMBAT_SFX_GEN = os.path.join(PROJ_DIR, "build_combat_sfx.py")
SCRIPT_JSON = os.path.join(PROJ_DIR, "script-timed.json")
VO_RAW = os.path.join(AUDIO_DIR, "vo-raw.wav")
VO_SIG = os.path.join(AUDIO_DIR, "vo-signature.wav")
WORDS_JSON = os.path.join(AUDIO_DIR, "vo-words.json")
SCENES_JSON = os.path.join(AUDIO_DIR, "scene_windows.json")
SRT_OUT = os.path.join(STUDIO_DIR, "export", "subtitles", "carry-my-bags-ep1.srt")
BGM_BED = os.path.join(AUDIO_DIR, "bgm-bed.wav")
SFX_BUS = os.path.join(AUDIO_DIR, "sfx-bus.wav")
MIX_RAW = os.path.join(AUDIO_DIR, "master-raw.wav")
MIX_OUT = os.path.join(AUDIO_DIR, "master-mix.wav")
PREVIEW_MP3 = os.path.join(QC_DIR, "carry-my-bags-ep1-audio-preview.mp3")

MAX_SHORTS_CAP = 178.0

# Hard guard: NEVER allow any of the 10 purged/corrupted legacy SFX files into Ep 1!
BANNED_SFX = {
    "stone_impact.mp3", "metal_scrape.mp3", "rubble_crash.mp3", "coins_clink.mp3",
    "wind_chime.mp3", "whispers.mp3", "camera_shutter.mp3", "cave_drip.mp3",
    "battle_crowd.mp3", "gasp.mp3",
}


def fmt_srt_time(sec):
    ms = max(0, int(round(sec * 1000)))
    h, ms = divmod(ms, 3600000)
    m, ms = divmod(ms, 60000)
    s, ms = divmod(ms, 1000)
    return f"{h:02d}:{m:02d}:{s:02d},{ms:03d}"


def clean_alnum(s):
    return re.sub(r"[^a-z0-9']+", "", (s or "").lower())


def attach_segment_punctuation(words, segments):
    seg_tokens = {}
    for seg in segments:
        txt = (seg.get("text") or "").strip()
        seg_tokens[seg["id"]] = txt.split() if txt else []
    cursors = {sid: 0 for sid in seg_tokens}
    enriched = []
    for w in words:
        w2 = dict(w)
        sid = w.get("seg", "")
        raw_w = (w.get("text") or "").strip()
        toks = seg_tokens.get(sid, [])
        ci = cursors.get(sid, 0)
        display = raw_w
        if ci < len(toks):
            k_w = clean_alnum(raw_w)
            for j in range(ci, min(len(toks), ci + 4)):
                if clean_alnum(toks[j]) == k_w or (k_w and k_w in clean_alnum(toks[j])):
                    display = toks[j]
                    cursors[sid] = j + 1
                    break
        w2["display"] = display
        enriched.append(w2)
    return enriched


def build_karaoke_chunks(words, silence_windows, end_cut_time):
    chunks = []
    cur = []

    def flush():
        nonlocal cur
        if not cur:
            return
        chunks.append({
            "start": round(cur[0]["start"], 3),
            "end": round(cur[-1]["end"], 3),
            "seg": cur[0].get("seg", ""),
            "text": " ".join(w["display"] for w in cur).strip(),
            "words": [
                {"text": w["display"], "start": round(w["start"], 3), "end": round(w["end"], 3)}
                for w in cur
            ],
        })
        cur = []

    for w in words:
        disp = w["display"]
        sid = w.get("seg", "")
        if cur:
            prev = cur[-1]
            if prev.get("seg") != sid or (w["start"] - prev["end"]) > 0.42:
                flush()
        cur.append(w)
        is_ellipsis = disp.endswith("...") or disp.endswith("…")
        hard_end = (disp.endswith((".", "!", "?")) and not is_ellipsis)
        soft_end = disp.endswith((",", ";", ":", "—"))
        joined_chars = sum(len(x["display"]) + 1 for x in cur)
        if hard_end or is_ellipsis:
            flush()
        elif soft_end and len(cur) >= 2:
            flush()
        elif len(cur) >= 3:
            flush()
        elif len(cur) >= 2 and joined_chars >= 17:
            flush()
    flush()

    for i, ch in enumerate(chunks):
        nxt_start = chunks[i + 1]["start"] - 0.03 if i + 1 < len(chunks) else end_cut_time
        for ds, de in silence_windows:
            if ch["start"] < ds < nxt_start:
                nxt_start = min(nxt_start, ds - 0.04)
        ch["end"] = round(max(ch["start"] + 0.16, min(nxt_start, ch["end"] + 0.14)), 3)
        for ww in ch["words"]:
            if ww["end"] > ch["end"]:
                ww["end"] = ch["end"]
    return chunks


def write_srt_from_chunks(chunks, srt_path):
    lines = [
        f"{idx}\n{fmt_srt_time(ch['start'])} --> {fmt_srt_time(ch['end'])}\n{ch['text']}\n"
        for idx, ch in enumerate(chunks, 1)
    ]
    with open(srt_path, "w", encoding="utf-8") as f:
        f.write("\n".join(lines))


def zero_silence_window(wav_path, t_start, t_end):
    with wave.open(wav_path, "rb") as wf:
        params = wf.getparams()
        sr, ch, nf = wf.getframerate(), wf.getnchannels(), wf.getnframes()
        pcm = array.array("h")
        pcm.frombytes(wf.readframes(nf))
    f0 = max(0, int(round(t_start * sr)))
    f1 = min(nf, int(round(t_end * sr)))
    edge = min(int(0.002 * sr), f0, max(0, nf - f1))
    for k in range(edge):
        g = 1.0 - (k + 1) / float(edge + 1)
        idx_l = (f0 - edge + k) * ch
        idx_r = (f1 + edge - 1 - k) * ch
        for c in range(ch):
            if 0 <= idx_l + c < len(pcm):
                pcm[idx_l + c] = int(pcm[idx_l + c] * g)
            if 0 <= idx_r + c < len(pcm):
                pcm[idx_r + c] = int(pcm[idx_r + c] * g)
    for i in range(f0 * ch, f1 * ch):
        pcm[i] = 0
    with wave.open(wav_path, "wb") as wf:
        wf.setparams(params)
        wf.writeframes(pcm.tobytes())
    sq = sum(pcm[i] * pcm[i] for i in range(f0 * ch, f1 * ch))
    return math.sqrt(sq / max(1, (f1 - f0) * ch)) / 32768.0


def pick_existing(directory, *names):
    for n in names:
        assert n not in BANNED_SFX, f"Attempted to load banned corrupted SFX: {n}"
        p = os.path.join(directory, n)
        if os.path.exists(p) and os.path.getsize(p) > 1200:
            return p
    return None


def find_word_time(words, seg_id, needle, fallback):
    n_clean = clean_alnum(needle)
    for w in words:
        if w.get("seg") == seg_id and clean_alnum(w.get("text")) == n_clean:
            return float(w["start"])
    return float(fallback)


def render_track_bus(cues, total_dur, out_wav, label):
    valid = []
    for c in cues:
        if not c[0] or not os.path.exists(c[0]) or c[2] <= 0.04:
            continue
        assert os.path.basename(c[0]) not in BANNED_SFX, f"Banned SFX in {label}: {c[0]}"
        trim_s = float(c[7]) if len(c) > 7 else 0.0
        valid.append((c[0], float(c[1]), float(c[2]), float(c[3]), float(c[4]), float(c[5]), bool(c[6]), trim_s))

    if not valid:
        subprocess.run([
            "ffmpeg", "-y", "-v", "error", "-f", "lavfi", "-i", "anullsrc=r=48000:cl=stereo",
            "-t", f"{total_dur:.3f}", "-c:a", "pcm_s16le", out_wav,
        ], check=True)
        return

    cmd = ["ffmpeg", "-y", "-v", "error", "-f", "lavfi", "-t", f"{total_dur:.3f}", "-i", "anullsrc=r=48000:cl=stereo"]
    filters = []
    mix_inputs = ["[0:a]"]
    for idx, (fpath, start_s, dur_s, vol, fi, fo, loop_it, trim_s) in enumerate(valid, 1):
        if loop_it:
            cmd.extend(["-stream_loop", "-1", "-i", fpath])
        else:
            cmd.extend(["-i", fpath])
        delay_ms = max(0, int(round(start_s * 1000)))
        trim_d = min(dur_s, max(0.05, total_dur - start_s))
        f_parts = [
            "aresample=48000,aformat=channel_layouts=stereo",
            f"atrim=start={trim_s:.3f}:duration={trim_d:.3f},asetpts=PTS-STARTPTS",
        ]
        if fi > 0.005:
            f_parts.append(f"afade=t=in:st=0:d={min(fi, trim_d * 0.45):.3f}")
        if fo > 0.005:
            fo_d = min(fo, trim_d * 0.45)
            f_parts.append(f"afade=t=out:st={max(0.0, trim_d - fo_d):.3f}:d={fo_d:.3f}")
        f_parts.append(f"volume={vol:.3f}")
        if delay_ms > 0:
            f_parts.append(f"adelay={delay_ms}|{delay_ms}")
        filters.append(f"[{idx}:a]{','.join(f_parts)}[c{idx}]")
        mix_inputs.append(f"[c{idx}]")

    filters.append(f"{''.join(mix_inputs)}amix=inputs={len(mix_inputs)}:duration=first:normalize=0[out]")
    cmd.extend(["-filter_complex", ";".join(filters), "-map", "[out]", "-c:a", "pcm_s16le", "-ar", "48000", "-ac", "2", out_wav])
    subprocess.run(cmd, check=True)
    print(f"  [{label}] Mixed {len(valid)} clean studio clips -> {os.path.basename(out_wav)}")


def main():
    print("[0/5] Building clean 48 kHz combat & cultivation foley WAVs...", flush=True)
    subprocess.run([sys.executable, COMBAT_SFX_GEN], check=True)

    print("[1/5] Synthesizing locked signature narration (en-US-AndrewMultilingualNeural +16%/+38Hz)...", flush=True)
    subprocess.run([
        sys.executable, TTS_SCRIPT, SCRIPT_JSON,
        "--out-wav", VO_RAW, "--out-json", WORDS_JSON, "--out-srt", SRT_OUT, "--concurrency", "2",
    ], check=True)

    with open(WORDS_JSON, encoding="utf-8") as f:
        wd = json.load(f)
    raw_dur = float(wd["duration"])

    speed = 1.0
    if raw_dur > MAX_SHORTS_CAP:
        speed = min(1.16, raw_dur / (MAX_SHORTS_CAP - 0.8))
        print(f"  [Calibrate] Raw VO={raw_dur:.2f}s -> tempo {speed:.4f}x -> {raw_dur/speed:.2f}s", flush=True)

    eff_atempo = 0.91743119 * speed
    subprocess.run([
        "ffmpeg", "-y", "-v", "error", "-i", VO_RAW,
        "-af", f"asetrate=48000*1.09,aresample=48000,atempo={eff_atempo:.6f}",
        "-c:a", "pcm_s16le", "-ar", "48000", "-ac", "2", VO_SIG,
    ], check=True)

    if abs(speed - 1.0) > 1e-4:
        wd["duration"] = round(raw_dur / speed, 4)
        for s in wd.get("segments", []):
            s["start"] = round(s["start"] / speed, 4)
            s["end"] = round(s["end"] / speed, 4)
        for w in wd.get("words", []):
            w["start"] = round(w["start"] / speed, 4)
            w["end"] = round(w["end"] / speed, 4)

    dur = float(wd["duration"])
    sm = {s["id"]: s for s in wd["segments"]}

    with open(SCRIPT_JSON, encoding="utf-8") as f:
        sdef = json.load(f)
    seg_to_scene = {s["id"]: int(s["scene"]) for s in sdef["segments"]}

    scenes = {}
    for s in wd["segments"]:
        sc = seg_to_scene.get(s["id"], 1)
        if sc not in scenes:
            scenes[sc] = {"scene": sc, "start": s["start"], "end": s["end"]}
        else:
            scenes[sc]["start"] = min(scenes[sc]["start"], s["start"])
            scenes[sc]["end"] = max(scenes[sc]["end"], s["end"])

    scene_list = []
    for sc in range(1, 17):
        t0 = 0.0 if sc == 1 else scenes[sc - 1]["end"]
        t1 = dur if sc == 16 else scenes[sc]["end"]
        scenes[sc]["start"] = round(t0, 4)
        scenes[sc]["end"] = round(t1, 4)
        scene_list.append(scenes[sc])

    drops = [
        (sm["drop_pull"]["start"], sm["drop_pull"]["end"]),
        (sm["drop_blade"]["start"], sm["drop_blade"]["end"]),
        (sm["drop_wake"]["start"], sm["drop_wake"]["end"]),
    ]

    last_word_end = max((float(w["end"]) for w in wd.get("words", [])), default=dur - 2.0)
    cliff_hold_time = round(min(dur - 0.80, last_word_end + 0.35), 4)

    enriched_words = attach_segment_punctuation(wd.get("words", []), wd.get("segments", []))
    karaoke_chunks = build_karaoke_chunks(enriched_words, drops, cliff_hold_time)
    phrases = [{"start": c["start"], "end": c["end"], "text": c["text"]} for c in karaoke_chunks]

    keywords = {
        "trash":    round(find_word_time(enriched_words, "e1_s01_briggs", "trash", 3.5), 3),
        "bastard1": round(find_word_time(enriched_words, "e1_s05_mock", "bastard", 37.0), 3),
        "locked":   round(find_word_time(enriched_words, "e1_s06_sys", "locked", 46.0), 3),
        "caught":   round(find_word_time(enriched_words, "e1_s07_tom2", "caught", 63.0), 3),
        "split":    round(find_word_time(enriched_words, "e1_s09_forms", "split", 84.0), 3),
        "thousand": round(find_word_time(enriched_words, "e1_s11_invade", "thousand", 102.0), 3),
        "liu_gasp": round(find_word_time(enriched_words, "e1_s13_gasp", "liu", 132.0), 3),
        "logout":   round(find_word_time(enriched_words, "e1_s15_unlock", "logout", 156.0), 3),
        "anymore":  round(find_word_time(enriched_words, "e1_s16_cliff", "anymore", dur - 2.4), 3),
    }

    wd["words"] = enriched_words
    wd["karaoke_chunks"] = karaoke_chunks
    wd["phrases"] = phrases
    wd["scenes"] = scene_list
    wd["cliff_hold_time"] = cliff_hold_time
    wd["keywords"] = keywords
    wd["drops"] = {
        "pull":  [round(drops[0][0], 4), round(drops[0][1], 4)],
        "blade": [round(drops[1][0], 4), round(drops[1][1], 4)],
        "wake":  [round(drops[2][0], 4), round(drops[2][1], 4)],
    }
    with open(WORDS_JSON, "w", encoding="utf-8") as f:
        json.dump(wd, f, indent=2)
    with open(SCENES_JSON, "w", encoding="utf-8") as f:
        json.dump({
            "duration": dur, "scenes": scene_list, "drops": wd["drops"],
            "cliff_hold_time": cliff_hold_time, "keywords": keywords,
        }, f, indent=2)
    write_srt_from_chunks(karaoke_chunks, SRT_OUT)
    print(f"  [VO] Duration={dur:.3f}s | {len(karaoke_chunks)} Karaoke chunks | last_word={last_word_end:.3f}s", flush=True)

    S = lambda n: scenes[n]["start"]
    E = lambda n: scenes[n]["end"]
    D = lambda n: max(0.2, scenes[n]["end"] - scenes[n]["start"])
    bgm = lambda *names: pick_existing(BGM_DIR, *names)
    sfx = lambda *names: pick_existing(SFX_DIR, *names)

    # [2/5] CLEAN ORCHESTRAL / ACOUSTIC BGM BED
    print("[2/5] Arranging orchestral/acoustic BGM bed across all 5 acts...", flush=True)
    st_uneasy = bgm("uneasy_strings.mp3", "soft_synth.mp3")
    st_piano  = bgm("lonely_piano.mp3", "uneasy_strings.mp3")
    st_synth  = bgm("soft_synth.mp3", "uneasy_strings.mp3")
    st_flute  = bgm("bamboo_flute.mp3", "lonely_piano.mp3")
    st_drums  = bgm("war_drums.mp3", "epic_heroic.mp3")
    st_heroic = bgm("epic_heroic.mp3", "war_drums.mp3")

    bgm_cues = [
        # Act I: Hunter humiliation & rain capsule -> riser up to Silence Drop #1
        (st_uneasy, S(1), D(1) + D(2) * 0.5, 0.20, 0.25, 0.70, True, 0.0),
        (st_piano,  S(2) + D(2) * 0.35, D(2) * 0.65 + D(3) * 0.45, 0.22, 0.50, 0.70, True, 0.0),
        (sfx("riser.mp3"), max(S(3) + 0.5, drops[0][0] - 4.8), min(4.75, drops[0][0] - S(3) - 0.5), 0.30, 0.45, 0.04, False, 2.0),
        # Act II: Mount Hua silk wake-up -> courtyard humiliation -> cliff system lock
        (st_flute,  S(4) + 0.30, D(4) + D(5) * 0.55, 0.23, 0.70, 0.80, True, 0.0),
        (st_uneasy, S(5) + D(5) * 0.45, D(5) * 0.55 + D(6) + 0.3, 0.23, 0.55, 0.65, True, 0.0),
        # Act III: Master Tom meeting -> Cultivation & Plum-Blossom Training Arc!
        (st_flute,  S(7), D(7) + 0.4, 0.22, 0.60, 0.70, True, 0.0),
        (st_drums,  S(8), D(8) + D(9) * 0.65, 0.23, 0.55, 0.85, True, 0.0),
        (st_heroic, S(9) + D(9) * 0.50, D(9) * 0.50 + D(10) * 0.85, 0.25, 0.85, 0.80, True, 0.0),
        # Act IV: 1,000 Blade Sect vs 200 Mount Hua War -> stops hard at Silence Drop #2 -> swells heroic on blade shatter!
        (st_drums,  S(11), max(0.3, drops[1][0] - S(11) - 0.02), 0.28, 0.25, 0.12, True, 0.0),
        (st_heroic, drops[1][1] + 0.02, max(0.5, E(14) - drops[1][1] + D(15) * 0.65), 0.34, 0.05, 1.00, True, 0.0),
        # Act V: Logout vortex -> Silence Drop #3 -> eerie ominous synth cliffhanger!
        (st_synth,  S(15) + D(15) * 0.55, max(0.4, drops[2][0] - (S(15) + D(15) * 0.55) - 0.02), 0.22, 0.40, 0.10, True, 0.0),
        (st_synth,  drops[2][1] + 0.05, max(0.5, dur - drops[2][1] - 0.05), 0.24, 0.25, 0.65, True, 0.0),
    ]
    render_track_bus(bgm_cues, dur, BGM_BED, "BGM")

    # [3/5] 100% CLEAN STUDIO FOLEY & MILLISECOND COMBAT SFX
    print("[3/5] Placing clean studio foley & millisecond combat SFX...", flush=True)
    s01b = sm["e1_s01_briggs"]
    s03s = sm["e1_s03_slam"]
    s07t = sm["e1_s07_tom2"]
    s09f = sm["e1_s09_forms"]
    s13c = sm["e1_s13_clash"]

    sfx_cues = [
        # Sc 01: Gate hum, puddle stomp, heavy bag catch, mock laugh
        (sfx("portal_hum.mp3"),        S(1), D(1), 0.16, 0.20, 0.45, True, 0.15),
        (sfx("mud_splash.mp3"),        S(1) + 0.28, 1.00, 0.34, 0.01, 0.20, False, 0.40),
        (sfx("bag_thud.mp3"),          s01b["end"] - 1.45, 0.72, 0.76, 0.005, 0.14, False, 0.01),
        (sfx("mock_laugh.mp3"),        s01b["start"] + 1.20, 1.65, 0.28, 0.08, 0.32, False, 0.05),
        # Sc 02-03: Firing thud, rainy alley, capsule lid slam + vortex pull!
        (sfx("bag_thud.mp3"),          S(2) + 1.85, 0.45, 0.52, 0.01, 0.12, False, 0.01),
        (sfx("alley_rain.mp3"),        S(3), max(1.0, s03s["start"] - S(3)), 0.42, 0.20, 0.40, True, 8.10),
        (sfx("lid_slam.mp3"),          s03s["start"] + 0.35, 0.42, 0.88, 0.005, 0.08, False, 0.095),
        (sfx("whoosh-cinematic.mp3"),  max(S(3) + 1.0, drops[0][0] - 2.90), 2.85, 0.46, 0.18, 0.04, False, 1.85),
        # Sc 04-06: Morning birds, courtyard shove, heartbeat, crisp System Lock ping + error + glass glitch!
        (sfx("morning_birds.mp3"),     S(4) + 0.35, D(4) - 0.40, 0.30, 0.35, 0.55, True, 0.10),
        (sfx("bag_thud.mp3"),          S(5) + 1.40, 0.50, 0.64, 0.005, 0.12, False, 0.01),
        (sfx("heartbeat.mp3"),         S(5) + 1.90, D(5) - 2.00, 0.42, 0.20, 0.35, True, 0.42),
        (sfx("ping.mp3"),              S(6) + 0.45, 0.85, 0.58, 0.005, 0.18, False, 0.31),
        (sfx("error.mp3"),             keywords["locked"], 0.72, 1.45, 0.005, 0.12, False, 0.58),
        (sfx("glitch-2.mp3"),          E(6) - 1.40, 1.05, 0.50, 0.01, 0.25, False, 0.02),
        # Sc 07: Meeting Master Tom — crisp wooden blade throw whoosh + clean hilt catch thud!
        (sfx("sword_slash_whoosh.wav"), s07t["start"] + 0.80, 0.26, 0.64, 0.005, 0.05, False, 0.0),
        (sfx("bag_thud.mp3"),          keywords["caught"], 0.36, 0.68, 0.005, 0.08, False, 0.01),
        # Sc 08: Cultivation Qi meridian awakening!
        (sfx("qi_meridian_pulse.wav"), S(8) + 0.35, min(3.2, D(8) - 0.4), 0.72, 0.20, 0.45, False, 0.0),
        (sfx("qi_meridian_pulse.wav"), S(8) + 3.40, min(3.2, max(0.5, E(8) - S(8) - 3.4)), 0.65, 0.25, 0.55, False, 0.0),
        # Sc 09: Plum-blossom sword drills + crisp dry granite punches + EXACT boulder cleave!
        (sfx("sword_slash_whoosh.wav"), s09f["start"] + 1.20, 0.26, 0.68, 0.005, 0.05, False, 0.0),
        (sfx("sword_clash_1.wav"),      s09f["start"] + 2.05, 0.40, 0.62, 0.005, 0.08, False, 0.0),
        (sfx("sword_slash_whoosh.wav"), s09f["start"] + 2.85, 0.26, 0.68, 0.005, 0.05, False, 0.0),
        (sfx("sword_clash_2.wav"),      s09f["start"] + 3.55, 0.36, 0.62, 0.005, 0.08, False, 0.0),
        (sfx("gravel_crunch.mp3"),      s09f["start"] + 4.90, 0.32, 0.34, 0.01, 0.08, False, 0.0),
        (sfx("boulder_fist_hit.wav"),   s09f["start"] + 6.40, 0.55, 0.76, 0.005, 0.10, False, 0.0),
        (sfx("boulder_fist_hit.wav"),   s09f["start"] + 7.45, 0.55, 0.80, 0.005, 0.10, False, 0.0),
        (sfx("rock_crack.mp3"),         keywords["split"],    0.55, 0.86, 0.005, 0.12, False, 0.105),
        (sfx("impact-bass-1.mp3"),      keywords["split"],    1.25, 0.74, 0.005, 0.32, False, 0.045),
        # Sc 10: Quiet confident stride + subtle Qi breeze as elders double-take!
        (sfx("gravel_crunch.mp3"),      S(10) + 3.40, 0.32, 0.30, 0.01, 0.08, False, 0.0),
        (sfx("whoosh-short.mp3"),       S(10) + 4.30, 0.40, 0.44, 0.01, 0.10, False, 0.105),
        # Sc 11-12: Blade Sect War Horn + 1,000-Soldier Army Charge + Arrows + Qi hum!
        (sfx("war_horn.mp3"),           S(11) + 0.15, 3.30, 0.62, 0.05, 0.55, False, 1.45),
        (sfx("army_charge_roar.wav"),   S(11) + 2.20, 4.40, 0.56, 0.35, 0.65, False, 0.0),
        (sfx("arrow_whoosh.mp3"),       S(11) + 4.50, 0.42, 0.50, 0.005, 0.08, False, 0.075),
        (sfx("arrow_whoosh.mp3"),       S(12) + 1.40, 0.42, 0.52, 0.005, 0.08, False, 0.075),
        (sfx("qi_meridian_pulse.wav"),  S(12) + 3.20, 2.80, 0.62, 0.25, 0.50, False, 0.0),
        # Sc 13: Blistering Millisecond War Sword Clashes (Tom + Gary carving through the 1,000-man army!)
        (sfx("sword_clash_1.wav"),      s13c["start"] + 0.15, 0.40, 0.78, 0.005, 0.06, False, 0.0),
        (sfx("sword_slash_whoosh.wav"), s13c["start"] + 0.90, 0.26, 0.72, 0.005, 0.05, False, 0.0),
        (sfx("sword_clash_2.wav"),      s13c["start"] + 1.35, 0.36, 0.76, 0.005, 0.06, False, 0.0),
        (sfx("boulder_fist_hit.wav"),   s13c["start"] + 2.20, 0.50, 0.74, 0.005, 0.10, False, 0.0),
        (sfx("sword_clash_3.wav"),      s13c["start"] + 3.10, 0.44, 0.80, 0.005, 0.06, False, 0.0),
        (sfx("sword_slash_whoosh.wav"), s13c["start"] + 3.70, 0.26, 0.74, 0.005, 0.05, False, 0.0),
        (sfx("sword_clash_1.wav"),      s13c["start"] + 4.15, 0.40, 0.80, 0.005, 0.06, False, 0.0),
        (sfx("impact-bass-1.mp3"),      s13c["start"] + 5.10, 1.10, 0.70, 0.005, 0.28, False, 0.045),
        (sfx("army_charge_roar.wav"),   sm["e1_s13_gasp"]["start"] + 2.10, 3.20, 0.62, 0.25, 0.55, False, 0.0),
        # Sc 14: General Duel -> 650ms DEAD SILENCE -> Barehanded Shatter + Qi Palm Blast!
        (sfx("sword_slash_whoosh.wav"), S(14) + 1.25, 0.26, 0.72, 0.005, 0.05, False, 0.0),
        (sfx("metal_shatter.mp3"),      drops[1][1] + 0.010, 0.55, 0.90, 0.005, 0.10, False, 0.105),
        (sfx("impact-bass-2.mp3"),      drops[1][1] + 0.015, 1.80, 0.86, 0.005, 0.30, False, 0.020),
        (sfx("fire_roar.mp3"),          drops[1][1] + 2.10, 2.20, 0.48, 0.08, 0.55, False, 0.20),
        (sfx("impact-bass-1.mp3"),      drops[1][1] + 2.35, 1.45, 0.80, 0.005, 0.35, False, 0.045),
        # Sc 15: System Condition Complete Unlock + Logout Vortex!
        (sfx("system_unlock_chime.wav"), keywords["logout"] - 0.35, 1.35, 0.82, 0.01, 0.18, False, 0.0),
        (sfx("whoosh-cinematic.mp3"),   max(S(15) + 1.0, drops[2][0] - 2.35), 2.30, 0.52, 0.15, 0.04, False, 1.85),
        # Sc 16: Real-World Capsule Wake-Up Cliffhanger (System Panel + Silent Flame!)
        (sfx("ping.mp3"),               drops[2][1] + 1.85, 0.90, 0.66, 0.005, 0.20, False, 0.31),
        (sfx("qi_meridian_pulse.wav"),  drops[2][1] + 3.40, 3.00, 0.52, 0.25, 0.60, False, 0.0),
        (sfx("impact-bass-1.mp3"),      keywords["anymore"] + 0.25, 1.60, 0.72, 0.005, 0.45, False, 0.045),
    ]
    render_track_bus(sfx_cues, dur, SFX_BUS, "SFX")

    # [4/5] MIX VO + AUTO-DUCKED BGM + CLEAN FOLEY & MASTER -14 LUFS
    print("[4/5] Mixing VO + ducked BGM + clean combat foley & mastering to -14 LUFS...", flush=True)
    fc = (
        "[0:a]asplit=2[vo_main][vo_sc];"
        "[1:a][vo_sc]sidechaincompress=threshold=0.022:ratio=4.8:attack=22:release=300:makeup=1.0[bgm_duck];"
        "[vo_main]volume=1.18[vo_lv];"
        "[bgm_duck]volume=0.84[bgm_lv];"
        "[2:a]volume=0.92[sfx_lv];"
        "[vo_lv][bgm_lv][sfx_lv]amix=inputs=3:duration=first:normalize=0,alimiter=limit=0.95[mix]"
    )
    subprocess.run([
        "ffmpeg", "-y", "-v", "error", "-i", VO_SIG, "-i", BGM_BED, "-i", SFX_BUS,
        "-filter_complex", fc, "-map", "[mix]", "-c:a", "pcm_s16le", "-ar", "48000", "-ac", "2", MIX_RAW,
    ], check=True)

    subprocess.run([
        "ffmpeg", "-y", "-v", "error", "-i", MIX_RAW,
        "-af", "loudnorm=I=-14:TP=-1.5:LRA=11", "-c:a", "pcm_s16le", "-ar", "48000", "-ac", "2", MIX_OUT,
    ], check=True)

    # [5/5] ENFORCE 3 SAMPLE-ACCURATE 0.000000 RMS SILENCE DROPS
    print("[5/5] Enforcing 3 exact 0.000000 RMS silence drops...", flush=True)
    for lbl, (ds, de) in [("drop_pull", drops[0]), ("drop_blade", drops[1]), ("drop_wake", drops[2])]:
        rms = zero_silence_window(MIX_OUT, ds, de)
        print(f"  [SILENCE] {lbl:12s} {ds:7.4f}s..{de:7.4f}s ({(de-ds)*1000:.0f}ms) -> RMS={rms:.6f}")
        assert rms < 1e-6, f"{lbl} RMS not zero!"

    subprocess.run([
        "ffmpeg", "-y", "-v", "error", "-i", MIX_OUT, "-c:a", "libmp3lame", "-b:a", "160k", PREVIEW_MP3,
    ], check=True)
    print(f"[DONE] Ep 1 Master audio ready: {MIX_OUT} ({dur:.3f}s) | Preview: {PREVIEW_MP3}")


if __name__ == "__main__":
    main()
