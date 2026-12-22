#!/usr/bin/env python3
"""
Master Audio Mixer & Active-Word Karaoke Engine for 'Carry My Bags — Episode 2: The Red Gate & The Goblin King'.
- Locked signature channel voice: en-US-AndrewMultilingualNeural, +16%, +38Hz, 1.09x sparkle lift
- Target duration: 173-177s (auto-calibrates strictly <= 178.0s YouTube Shorts cap!)
- Pacing design:
  * ~0:00-1:58 (Sc 01-10): Full ~2 minutes of Briggs & C-Rank squad -> A-Rank Red Gate -> 3D Drone Goblin King -> Briggs attacking & suffering!
  * ~1:58-2:16 (Sc 11-12): QUIET atmospheric capsule opening + calm realization that Mount Hua abilities carried home!
  * ~2:16-2:56 (Sc 13-16): Millisecond Heroic Arrival -> 620ms Silence -> Barehanded Cleaver Catch -> Counter-Combo -> 600ms Silence Coil -> One-Strike Finale & Payback!
- 100% CLEAN AUDIO: permanently bans all 10 corrupted legacy Wikimedia SFX; mixes custom 48 kHz studio Boss/Red-Gate/Combat/Quiet-Capsule foley.
- Exact 0.000000 RMS enforcement across both climactic silence drops (`drop_catch`, `drop_strike`).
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
SRT_OUT = os.path.join(STUDIO_DIR, "export", "subtitles", "carry-my-bags-ep2.srt")
BGM_BED = os.path.join(AUDIO_DIR, "bgm-bed.wav")
SFX_BUS = os.path.join(AUDIO_DIR, "sfx-bus.wav")
MIX_RAW = os.path.join(AUDIO_DIR, "master-raw.wav")
MIX_OUT = os.path.join(AUDIO_DIR, "master-mix.wav")
PREVIEW_MP3 = os.path.join(QC_DIR, "carry-my-bags-ep2-audio-preview.mp3")

MAX_SHORTS_CAP = 178.0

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
    print("[0/5] Building clean 48 kHz Boss / Red-Gate / Combat / Quiet-Capsule foley WAVs...", flush=True)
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
        (sm["drop_catch"]["start"], sm["drop_catch"]["end"]),
        (sm["drop_strike"]["start"], sm["drop_strike"]["end"]),
    ]

    last_word_end = max((float(w["end"]) for w in wd.get("words", [])), default=dur - 2.0)
    cliff_hold_time = round(min(dur - 0.80, last_word_end + 0.35), 4)

    enriched_words = attach_segment_punctuation(wd.get("words", []), wd.get("segments", []))
    karaoke_chunks = build_karaoke_chunks(enriched_words, drops, cliff_hold_time)
    phrases = [{"start": c["start"], "end": c["end"], "text": c["text"]} for c in karaoke_chunks]

    keywords = {
        "crimson":  round(find_word_time(enriched_words, "e2_s02_red", "crimson", 13.0), 3),
        "goblin":   round(find_word_time(enriched_words, "e2_s03_king", "goblin", 31.0), 3),
        "cracked":  round(find_word_time(enriched_words, "e2_s05_break", "cracked", 52.0), 3),
        "dead":     round(find_word_time(enriched_words, "e2_s07_leave", "dead", 76.0), 3),
        "snapped":  round(find_word_time(enriched_words, "e2_s09_snap", "snapped", 102.0), 3),
        "quiet":    round(find_word_time(enriched_words, "e2_s11_quiet", "quiet", 118.0), 3),
        "crown":    round(find_word_time(enriched_words, "e2_s14_crown", "crown", 150.0), 3),
        "carry":    round(find_word_time(enriched_words, "e2_s16_payback", "carry", dur - 4.2), 3),
    }

    wd["words"] = enriched_words
    wd["karaoke_chunks"] = karaoke_chunks
    wd["phrases"] = phrases
    wd["scenes"] = scene_list
    wd["cliff_hold_time"] = cliff_hold_time
    wd["keywords"] = keywords
    wd["drops"] = {
        "catch":  [round(drops[0][0], 4), round(drops[0][1], 4)],
        "strike": [round(drops[1][0], 4), round(drops[1][1], 4)],
    }
    with open(WORDS_JSON, "w", encoding="utf-8") as f:
        json.dump(wd, f, indent=2)
    with open(SCENES_JSON, "w", encoding="utf-8") as f:
        json.dump({
            "duration": dur, "scenes": scene_list, "drops": wd["drops"],
            "cliff_hold_time": cliff_hold_time, "keywords": keywords,
        }, f, indent=2)
    write_srt_from_chunks(karaoke_chunks, SRT_OUT)
    print(f"  [VO] Duration={dur:.3f}s | Briggs Sc 1-10 ends @ {scenes[10]['end']:.2f}s | Quiet Capsule @ {scenes[11]['start']:.2f}s | {len(karaoke_chunks)} Karaoke chunks", flush=True)

    S = lambda n: scenes[n]["start"]
    E = lambda n: scenes[n]["end"]
    D = lambda n: max(0.2, scenes[n]["end"] - scenes[n]["start"])
    bgm = lambda *names: pick_existing(BGM_DIR, *names)
    sfx = lambda *names: pick_existing(SFX_DIR, *names)

    # [2/5] CLEAN ORCHESTRAL / ACOUSTIC BGM BED — Notice the deliberate QUIET HUSH in Sc 11!
    print("[2/5] Arranging orchestral BGM bed with deliberate quiet capsule hush @ ~2:00...", flush=True)
    st_uneasy = bgm("uneasy_strings.mp3", "soft_synth.mp3")
    st_piano  = bgm("lonely_piano.mp3", "uneasy_strings.mp3")
    st_synth  = bgm("soft_synth.mp3", "uneasy_strings.mp3")
    st_drums  = bgm("war_drums.mp3", "epic_heroic.mp3")
    st_heroic = bgm("epic_heroic.mp3", "war_drums.mp3")

    bgm_cues = [
        # Act I: Cocky C-rank entrance -> Red Gate trap -> 3D Drone Goblin King reveal!
        (st_uneasy, S(1), D(1) + D(2) + D(3), 0.22, 0.20, 0.65, True, 0.0),
        (sfx("riser.mp3"), max(S(2) + 0.5, S(3) - 2.6), 3.6, 0.28, 0.40, 0.30, False, 1.5),
        # Act II: ~2 FULL MINUTES of intense Briggs attacking & suffering (Sc 04 - Sc 10)!
        (st_drums,  S(4), E(8) - S(4) + 0.4, 0.28, 0.20, 0.60, True, 0.0),
        (st_uneasy, S(9), E(10) - S(9) - 0.10, 0.26, 0.40, 0.45, True, 0.0),
        # Act III (Sc 11): QUIET ATMOSPHERIC HUSH — super soft lonely piano & gentle synth (dramatic contrast!)
        (st_piano,  S(11) + 0.65, max(0.5, D(11) - 0.70), 0.14, 0.80, 0.70, True, 0.0),
        (st_synth,  S(12), max(0.5, drops[0][0] - S(12) - 0.02), 0.22, 0.25, 0.08, True, 0.0),
        # Act IV: HEROIC ARRIVAL -> Stops at Drop #1 & Drop #2 -> Explodes into triumphant orchestral glory!
        (st_heroic, drops[0][1] + 0.02, max(0.5, drops[1][0] - drops[0][1] - 0.04), 0.34, 0.04, 0.08, True, 0.0),
        (st_heroic, drops[1][1] + 0.02, max(0.5, dur - drops[1][1] - 0.05), 0.36, 0.05, 1.20, True, 0.0),
    ]
    render_track_bus(bgm_cues, dur, BGM_BED, "BGM")

    # [3/5] 100% CLEAN STUDIO FOLEY & BOSS COMBAT SFX
    print("[3/5] Placing clean Boss / Red-Gate / Briggs Combat / Quiet-Capsule / Heroic-Save SFX...", flush=True)
    sfx_cues = [
        # Sc 01: C-Rank Gate hum + swagger boot steps
        (sfx("portal_hum.mp3"),        S(1), D(1), 0.18, 0.20, 0.40, True, 0.10),
        (sfx("gravel_crunch.mp3"),     S(1) + 1.20, 0.35, 0.34, 0.01, 0.08, False, 0.0),
        # Sc 02: Portal inverts crimson + slam shut + Red Gate A-Rank alarm!
        (sfx("lid_slam.mp3"),          keywords["crimson"] + 0.35, 0.45, 0.85, 0.005, 0.08, False, 0.095),
        (sfx("red_gate_alarm.wav"),    sm["e2_s02_warn"]["start"] + 0.10, 2.40, 0.68, 0.02, 0.25, False, 0.0),
        (sfx("glitch-2.mp3"),          sm["e2_s02_warn"]["start"] + 1.80, 0.90, 0.48, 0.01, 0.20, False, 0.02),
        # Sc 03: 3D Aerial Drone Goblin King reveal — seismic bass + colossal roar + magma crackle!
        (sfx("impact-bass-2.mp3"),     S(3) + 0.80, 1.80, 0.72, 0.02, 0.45, False, 0.02),
        (sfx("fire_roar.mp3"),         S(3) + 0.50, D(3) - 0.60, 0.26, 0.40, 0.50, True, 0.20),
        (sfx("monster_roar.mp3"),      keywords["goblin"] - 0.85, 2.35, 0.88, 0.02, 0.35, False, 0.02),
        # Sc 04: Squad charge — flaming arrow whooshes + Briggs vault sword slash!
        (sfx("arrow_whoosh.mp3"),      S(4) + 2.40, 0.40, 0.58, 0.005, 0.08, False, 0.075),
        (sfx("arrow_whoosh.mp3"),      S(4) + 3.10, 0.40, 0.56, 0.005, 0.08, False, 0.075),
        (sfx("sword_slash_whoosh.wav"),sm["e2_s04_clash"]["start"] + 1.15, 0.26, 0.72, 0.005, 0.05, False, 0.0),
        (sfx("sword_clash_1.wav"),     sm["e2_s04_clash"]["start"] + 1.65, 0.40, 0.76, 0.005, 0.06, False, 0.0),
        # Sc 05: Colossal Cleaver Slam — skyscraper drop + tower shield crack + bass crater!
        (sfx("whoosh-cinematic.mp3"),  S(5) + 1.10, 1.50, 0.54, 0.05, 0.15, False, 1.85),
        (sfx("goblin_cleaver_slam.wav"), keywords["cracked"] - 0.55, 1.25, 0.94, 0.005, 0.14, False, 0.0),
        (sfx("metal_shatter.mp3"),     keywords["cracked"], 0.52, 0.84, 0.005, 0.10, False, 0.105),
        (sfx("rock_crack.mp3"),        keywords["cracked"] + 0.18, 0.55, 0.82, 0.005, 0.12, False, 0.105),
        # Sc 06: Briggs frantic 10-slash flurry — rapid millisecond sword slashes & hollow steel clashes!
        (sfx("sword_slash_whoosh.wav"),S(6) + 0.90, 0.26, 0.70, 0.005, 0.04, False, 0.0),
        (sfx("sword_clash_1.wav"),     S(6) + 1.25, 0.36, 0.74, 0.005, 0.06, False, 0.0),
        (sfx("sword_slash_whoosh.wav"),S(6) + 1.85, 0.26, 0.72, 0.005, 0.04, False, 0.0),
        (sfx("sword_clash_2.wav"),     S(6) + 2.25, 0.34, 0.78, 0.005, 0.06, False, 0.0),
        (sfx("sword_clash_3.wav"),     S(6) + 3.05, 0.40, 0.78, 0.005, 0.06, False, 0.0),
        (sfx("sword_slash_whoosh.wav"),sm["e2_s06_sparks"]["start"] + 0.65, 0.26, 0.72, 0.005, 0.04, False, 0.0),
        (sfx("sword_clash_2.wav"),     sm["e2_s06_sparks"]["start"] + 1.05, 0.36, 0.78, 0.005, 0.06, False, 0.0),
        (sfx("electric_spark.mp3"),    sm["e2_s06_sparks"]["start"] + 1.50, 0.35, 0.52, 0.005, 0.08, False, 0.02),
        # Sc 07: Backhand swat + teammates panicking and fleeing!
        (sfx("boulder_fist_hit.wav"),  S(7) + 0.75, 0.55, 0.86, 0.005, 0.10, False, 0.0),
        (sfx("rock_crack.mp3"),        S(7) + 1.25, 0.50, 0.74, 0.005, 0.12, False, 0.105),
        (sfx("monster_roar.mp3"),      keywords["dead"] + 0.20, 1.80, 0.72, 0.05, 0.30, False, 0.10),
        # Sc 08: Briggs alone — desperate parry, spinning chop, heavy breathing & heartbeat!
        (sfx("sword_clash_3.wav"),     S(8) + 1.65, 0.42, 0.82, 0.005, 0.06, False, 0.0),
        (sfx("sword_slash_whoosh.wav"),S(8) + 2.45, 0.26, 0.74, 0.005, 0.04, False, 0.0),
        (sfx("sword_clash_1.wav"),     S(8) + 2.85, 0.40, 0.82, 0.005, 0.06, False, 0.0),
        (sfx("heavy_breathing.mp3"),   sm["e2_s08_strain"]["start"] + 0.20, 3.20, 0.48, 0.15, 0.40, False, 0.10),
        (sfx("heartbeat.mp3"),         sm["e2_s08_strain"]["start"] + 0.80, 3.40, 0.46, 0.20, 0.40, True, 0.42),
        # Sc 09: Foot slip -> sideways sweep -> gold pauldron dent + blade snap + pillar slam!
        (sfx("gravel_crunch.mp3"),     S(9) + 0.60, 0.35, 0.44, 0.005, 0.08, False, 0.0),
        (sfx("whoosh-cinematic.mp3"),  S(9) + 2.15, 1.15, 0.58, 0.04, 0.12, False, 1.85),
        (sfx("pauldron_dent_crunch.wav"), keywords["snapped"] - 0.55, 0.68, 0.94, 0.005, 0.08, False, 0.0),
        (sfx("metal_shatter.mp3"),     keywords["snapped"], 0.48, 0.84, 0.005, 0.10, False, 0.105),
        (sfx("goblin_cleaver_slam.wav"), keywords["snapped"] + 0.75, 1.10, 0.86, 0.005, 0.16, False, 0.0),
        # Sc 10: Briggs crawling backward -> heavy footsteps -> final raised cleaver roar!
        (sfx("heavy_breathing.mp3"),   S(10) + 0.25, 2.60, 0.52, 0.12, 0.35, False, 0.10),
        (sfx("boulder_fist_hit.wav"),  S(10) + 2.40, 0.52, 0.72, 0.005, 0.12, False, 0.0),
        (sfx("boulder_fist_hit.wav"),  S(10) + 3.60, 0.52, 0.78, 0.005, 0.12, False, 0.0),
        (sfx("monster_roar.mp3"),      sm["e2_s10_doom"]["start"] + 0.90, 2.20, 0.82, 0.05, 0.30, False, 0.02),
        # Sc 11: QUIET 2:00 CAPSULE OPENING — soft hiss, faint calm rain, gentle Mount Hua Qi hum!
        (sfx("quiet_capsule_hiss.wav"),S(11) + 0.45, 2.20, 0.68, 0.02, 0.25, False, 0.0),
        (sfx("alley_rain.mp3"),        S(11) + 0.30, D(11) - 0.40, 0.14, 0.40, 0.50, True, 8.10),
        (sfx("qi_meridian_pulse.wav"), sm["e2_s11_power"]["start"] + 2.20, 3.00, 0.46, 0.35, 0.65, False, 0.0),
        # Sc 12: Red A-Rank breach siren outside apartment window -> flash-step departure!
        (sfx("city_sirens.mp3"),       S(12) + 0.15, min(3.2, D(12) - 0.5), 0.34, 0.15, 0.45, False, 0.50),
        (sfx("red_gate_alarm.wav"),    S(12) + 0.40, 1.65, 0.42, 0.05, 0.25, False, 0.0),
        (sfx("sword_slash_whoosh.wav"),E(12) - 0.65, 0.26, 0.78, 0.005, 0.04, False, 0.0),
        # Sc 13: Cleaver plunges -> 620ms SILENCE DROP #1 -> BAREHANDED CATCH SHOCKWAVE!
        (sfx("whoosh-cinematic.mp3"),  max(S(13) + 0.4, drops[0][0] - 1.35), 1.30, 0.62, 0.05, 0.04, False, 1.85),
        (sfx("sword_clash_3.wav"),     drops[0][1] + 0.005, 0.44, 0.94, 0.002, 0.06, False, 0.0),
        (sfx("impact-bass-2.mp3"),     drops[0][1] + 0.010, 1.75, 0.92, 0.002, 0.30, False, 0.02),
        # Sc 14: ULTRA-PRECISE MILLISECOND MOUNT HUA COUNTER-COMBO -> IRON CROWN KNOCKED FLYING!
        (sfx("sword_slash_whoosh.wav"),S(14) + 0.55, 0.26, 0.76, 0.005, 0.04, False, 0.0),
        (sfx("sword_slash_whoosh.wav"),S(14) + 1.35, 0.26, 0.78, 0.005, 0.04, False, 0.0),
        (sfx("boulder_fist_hit.wav"),  sm["e2_s14_crown"]["start"] + 0.25, 0.42, 0.84, 0.005, 0.08, False, 0.0),
        (sfx("boulder_fist_hit.wav"),  sm["e2_s14_crown"]["start"] + 0.72, 0.42, 0.86, 0.005, 0.08, False, 0.0),
        (sfx("boulder_fist_hit.wav"),  sm["e2_s14_crown"]["start"] + 1.18, 0.44, 0.88, 0.005, 0.08, False, 0.0),
        (sfx("crown_knock_ping.wav"),  keywords["crown"] - 0.15, 0.75, 0.90, 0.005, 0.10, False, 0.0),
        (sfx("impact-bass-1.mp3"),     keywords["crown"] - 0.10, 1.15, 0.78, 0.005, 0.28, False, 0.045),
        # Sc 15: Enraged lunge -> 600ms SILENCE COIL #2 -> ONE-STRIKE QI PALM CORE DETONATION!
        (sfx("monster_roar.mp3"),      S(15) + 0.30, 1.95, 0.80, 0.04, 0.20, False, 0.02),
        (sfx("qi_meridian_pulse.wav"), drops[1][0] - 1.35, 1.30, 0.65, 0.10, 0.04, False, 0.0),
        (sfx("impact-bass-2.mp3"),     drops[1][1] + 0.008, 1.85, 0.96, 0.002, 0.30, False, 0.02),
        (sfx("fire_roar.mp3"),         drops[1][1] + 0.050, 2.20, 0.56, 0.02, 0.48, False, 0.20),
        (sfx("goblin_cleaver_slam.wav"), drops[1][1] + 2.35, 1.25, 0.90, 0.005, 0.18, False, 0.0),
        (sfx("crown_knock_ping.wav"),  drops[1][1] + 3.65, 0.72, 0.64, 0.005, 0.12, False, 0.0),
        # Sc 16: Golden dawn birds + iconic payback bass sting!
        (sfx("morning_birds.mp3"),     S(16) + 0.45, D(16) - 0.60, 0.26, 0.55, 0.85, True, 0.10),
        (sfx("impact-bass-1.mp3"),     keywords["carry"] + 1.35, 1.65, 0.76, 0.005, 0.45, False, 0.045),
    ]
    render_track_bus(sfx_cues, dur, SFX_BUS, "SFX")

    # [4/5] MIX VO + AUTO-DUCKED BGM + CLEAN FOLEY & MASTER -14 LUFS
    print("[4/5] Mixing VO + ducked BGM + clean boss/combat foley & mastering to -14 LUFS...", flush=True)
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

    # [5/5] ENFORCE BOTH SAMPLE-ACCURATE 0.000000 RMS SILENCE DROPS
    print("[5/5] Enforcing both exact 0.000000 RMS silence drops...", flush=True)
    for lbl, (ds, de) in [("drop_catch", drops[0]), ("drop_strike", drops[1])]:
        rms = zero_silence_window(MIX_OUT, ds, de)
        print(f"  [SILENCE] {lbl:12s} {ds:7.4f}s..{de:7.4f}s ({(de-ds)*1000:.0f}ms) -> RMS={rms:.6f}")
        assert rms < 1e-6, f"{lbl} RMS not zero!"

    subprocess.run([
        "ffmpeg", "-y", "-v", "error", "-i", MIX_OUT, "-c:a", "libmp3lame", "-b:a", "160k", PREVIEW_MP3,
    ], check=True)
    print(f"[DONE] Ep 2 Master audio ready: {MIX_OUT} ({dur:.3f}s) | Preview: {PREVIEW_MP3}")


if __name__ == "__main__":
    main()
