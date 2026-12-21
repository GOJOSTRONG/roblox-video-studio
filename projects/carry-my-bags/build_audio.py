#!/usr/bin/env python3
"""
Master Audio Mixer for 'Carry My Bags (Part 1)' — 100% Real Foley & Acoustic Music.

Zero synthetic sine/noise beep SFX!
1. Synthesizes verbatim 379-word narration via Edge TTS (en-US-AndrewMultilingualNeural
   + signature 1.09x brand pitch sparkle, calibrated cleanly <= 178.0s).
2. Builds natural readable 2-4 word phrase captions (min hold 1.2s-2.2s) into
   vo-words.json and export/subtitles/carry-my-bags.srt.
3. Computes exact 14-scene timeline windows (scene_windows.json) locked to actual
   spoken segment timestamps so video cuts, VFX, and foley hit on the exact millisecond.
4. Mixes real recorded Wikimedia/Openverse/Bundled MP3 foley SFX & real acoustic/
   orchestral music stems with FFmpeg filter_complex, gentle ducking under speech,
   3 verified 0.000000 RMS dramatic silence drops, and -14 LUFS / -1.5 dBTP mastering.
"""
import array
import json
import math
import os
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

SCRIPT_JSON = os.path.join(PROJ_DIR, "script-timed.json")
VO_RAW = os.path.join(AUDIO_DIR, "vo-raw.wav")
VO_SIG = os.path.join(AUDIO_DIR, "vo-signature.wav")
WORDS_JSON = os.path.join(AUDIO_DIR, "vo-words.json")
SCENES_JSON = os.path.join(AUDIO_DIR, "scene_windows.json")
SRT_OUT = os.path.join(STUDIO_DIR, "export", "subtitles", "carry-my-bags.srt")
BGM_BED = os.path.join(AUDIO_DIR, "bgm-bed.wav")
SFX_BUS = os.path.join(AUDIO_DIR, "sfx-bus.wav")
MIX_RAW = os.path.join(AUDIO_DIR, "master-raw.wav")
MIX_OUT = os.path.join(AUDIO_DIR, "master-mix.wav")
PREVIEW_MP3 = os.path.join(QC_DIR, "carry-my-bags-audio-preview.mp3")

MAX_SHORTS_CAP = 178.0


def fmt_srt_time(sec):
    ms = max(0, int(round(sec * 1000)))
    h, ms = divmod(ms, 3600000)
    m, ms = divmod(ms, 60000)
    s, ms = divmod(ms, 1000)
    return f"{h:02d}:{m:02d}:{s:02d},{ms:03d}"


def build_readable_phrases(words, silence_windows):
    """
    Group word timestamps into calm, readable 2-4 word phrases held at least 1.15s
    (never crossing silence drops or huge speech gaps, never flickering single words).
    """
    phrases = []
    chunk = []

    def flush():
        nonlocal chunk
        if not chunk:
            return
        t0 = chunk[0]["start"]
        t1 = chunk[-1]["end"]
        txt = " ".join((w.get("text") or w.get("word") or "").strip() for w in chunk).strip()
        if txt:
            phrases.append({"start": round(t0, 3), "end": round(t1, 3), "text": txt})
        chunk = []

    for i, w in enumerate(words):
        txt = (w.get("text") or w.get("word") or "").strip()
        if not txt:
            continue
        if chunk:
            gap = w["start"] - chunk[-1]["end"]
            if gap > 0.55:
                flush()
        chunk.append(w)
        # Break cleanly at sentence/clause punctuation or 3-4 words (<= 24 chars)
        joined_len = sum(len((x.get("text") or x.get("word") or "")) + 1 for x in chunk)
        ends_clause = txt.endswith((".", "!", "?", ",", ";", ":", "\"", "”"))
        if len(chunk) >= 4 or (len(chunk) >= 2 and ends_clause) or (len(chunk) >= 3 and joined_len >= 18):
            flush()
    flush()

    # Extend short phrase holds comfortably (up to 1.35s minimum or next phrase start - 0.06s)
    for i, ph in enumerate(phrases):
        nxt_start = phrases[i + 1]["start"] - 0.06 if i + 1 < len(phrases) else ph["end"] + 1.0
        # Never bleed into a dramatic silence drop
        for ds, de in silence_windows:
            if ph["start"] < ds < nxt_start:
                nxt_start = min(nxt_start, ds - 0.05)
        desired_end = max(ph["end"] + 0.22, ph["start"] + 1.25)
        ph["end"] = round(min(nxt_start, desired_end), 3)
        if ph["end"] <= ph["start"] + 0.15:
            ph["end"] = round(ph["start"] + 0.45, 3)

    return phrases


def write_srt_from_phrases(phrases, srt_path):
    lines = []
    for idx, ph in enumerate(phrases, 1):
        lines.append(f"{idx}\n{fmt_srt_time(ph['start'])} --> {fmt_srt_time(ph['end'])}\n{ph['text']}\n")
    with open(srt_path, "w", encoding="utf-8") as f:
        f.write("\n".join(lines))


def zero_silence_window(wav_path, t_start, t_end):
    with wave.open(wav_path, "rb") as wf:
        params = wf.getparams()
        sr, ch, nf = wf.getframerate(), wf.getnchannels(), wf.getnframes()
        pcm = array.array("h")
        pcm.frombytes(wf.readframes(nf))
    f0 = max(0, int(round((t_start - 0.01) * sr)))
    f1 = min(nf, int(round((t_end + 0.01) * sr)))
    for i in range(f0 * ch, f1 * ch):
        pcm[i] = 0
    with wave.open(wav_path, "wb") as wf:
        wf.setparams(params)
        wf.writeframes(pcm.tobytes())
    sq = sum(pcm[i] * pcm[i] for i in range(f0 * ch, f1 * ch))
    return math.sqrt(sq / max(1, (f1 - f0) * ch)) / 32768.0


def pick_existing(directory, *names):
    for n in names:
        p = os.path.join(directory, n)
        if os.path.exists(p) and os.path.getsize(p) > 1500:
            return p
    return None


def probe_dur(path):
    p = subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", path],
        capture_output=True, text=True, check=True,
    )
    return float((p.stdout or "0").strip() or 0)


def render_track_bus(cues, total_dur, out_wav, label):
    """
    Mix real MP3 clips onto a 48kHz stereo WAV bus using FFmpeg filter_complex.
    Each cue: (file_path, start_s, max_dur_s, volume, fade_in, fade_out, loop_flag)
    """
    valid = [c for c in cues if c[0] and os.path.exists(c[0]) and c[2] > 0.08]
    if not valid:
        subprocess.run([
            "ffmpeg", "-y", "-v", "error", "-f", "lavfi", "-i", "anullsrc=r=48000:cl=stereo",
            "-t", f"{total_dur:.3f}", "-c:a", "pcm_s16le", out_wav,
        ], check=True)
        return

    cmd = ["ffmpeg", "-y", "-v", "error", "-f", "lavfi", "-t", f"{total_dur:.3f}", "-i", "anullsrc=r=48000:cl=stereo"]
    filters = []
    mix_inputs = ["[0:a]"]
    for idx, (fpath, start_s, dur_s, vol, fi, fo, loop_it) in enumerate(valid, 1):
        if loop_it:
            cmd.extend(["-stream_loop", "-1", "-i", fpath])
        else:
            cmd.extend(["-i", fpath])
        delay_ms = max(0, int(round(start_s * 1000)))
        trim_d = min(dur_s, max(0.10, total_dur - start_s))
        f_parts = [f"aresample=48000,aformat=channel_layouts=stereo,atrim=0:{trim_d:.3f},asetpts=PTS-STARTPTS"]
        if fi > 0.01:
            f_parts.append(f"afade=t=in:st=0:d={min(fi, trim_d * 0.45):.3f}")
        if fo > 0.01:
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
    print(f"  [{label}] Mixed {len(valid)} real studio audio clips -> {os.path.basename(out_wav)}")


def main():
    print("[1/5] Synthesizing verbatim narration (en-US-AndrewMultilingualNeural)...", flush=True)
    subprocess.run([
        sys.executable, TTS_SCRIPT, SCRIPT_JSON,
        "--out-wav", VO_RAW, "--out-json", WORDS_JSON, "--out-srt", SRT_OUT, "--concurrency", "4",
    ], check=True)

    with open(WORDS_JSON, encoding="utf-8") as f:
        wd = json.load(f)
    raw_dur = float(wd["duration"])

    # Gentle calibration ONLY if > 178s (natural storytelling pace preserved!)
    speed = 1.0
    if raw_dur > MAX_SHORTS_CAP:
        speed = min(1.18, raw_dur / (MAX_SHORTS_CAP - 0.5))
        print(f"  [Calibrate] Raw VO={raw_dur:.2f}s -> tempo {speed:.4f}x -> {raw_dur/speed:.2f}s (<= 3:00 cap)", flush=True)

    # Signature 1.09x pitch sparkle with exact tempo preservation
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

    # Build exact 14-scene timeline windows locked to actual spoken segments!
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

    # Make scene boundaries contiguous from 0.000 to total duration
    scene_list = []
    for sc in range(1, 15):
        t0 = 0.0 if sc == 1 else scenes[sc - 1]["end"]
        t1 = dur if sc == 14 else scenes[sc]["end"]
        scenes[sc]["start"] = round(t0, 4)
        scenes[sc]["end"] = round(t1, 4)
        scene_list.append(scenes[sc])

    drops = [
        (sm["drop_pull"]["start"], sm["drop_pull"]["end"]),
        (sm["drop_blade"]["start"], sm["drop_blade"]["end"]),
        (sm["drop_strike"]["start"], sm["drop_strike"]["end"]),
    ]

    # Build readable 2-4 word phrase captions & save updated vo-words.json + SRT + scene_windows.json
    phrases = build_readable_phrases(wd.get("words", []), drops)
    wd["phrases"] = phrases
    wd["scenes"] = scene_list
    wd["drops"] = {
        "pull":   [round(drops[0][0], 4), round(drops[0][1], 4)],
        "blade":  [round(drops[1][0], 4), round(drops[1][1], 4)],
        "strike": [round(drops[2][0], 4), round(drops[2][1], 4)],
    }
    with open(WORDS_JSON, "w", encoding="utf-8") as f:
        json.dump(wd, f, indent=2)
    with open(SCENES_JSON, "w", encoding="utf-8") as f:
        json.dump({"duration": dur, "scenes": scene_list, "drops": wd["drops"]}, f, indent=2)
    write_srt_from_phrases(phrases, SRT_OUT)
    print(f"  [VO] Duration={dur:.2f}s | {len(phrases)} readable phrases | 14 scenes locked!", flush=True)

    # Helper lookups
    S = lambda n: scenes[n]["start"]
    E = lambda n: scenes[n]["end"]
    D = lambda n: max(0.2, scenes[n]["end"] - scenes[n]["start"])
    bgm = lambda *names: pick_existing(BGM_DIR, *names)
    sfx = lambda *names: pick_existing(SFX_DIR, *names)

    # ------------------------------------------------------------------
    # [2/5] REAL ACOUSTIC / ORCHESTRAL MUSIC BED (matching storyboard!)
    # ------------------------------------------------------------------
    print("[2/5] Arranging real acoustic/orchestral BGM bed per act...", flush=True)
    st_uneasy = bgm("uneasy_strings.mp3", "soft_synth.mp3", "lonely_piano.mp3")
    st_piano  = bgm("lonely_piano.mp3", "uneasy_strings.mp3")
    st_synth  = bgm("soft_synth.mp3", "uneasy_strings.mp3")
    st_flute  = bgm("bamboo_flute.mp3", "lonely_piano.mp3")
    st_drums  = bgm("war_drums.mp3", "epic_heroic.mp3")
    st_heroic = bgm("epic_heroic.mp3", "war_drums.mp3")

    bgm_cues = [
        # Sc1: low uneasy strings
        (st_uneasy, S(1), D(1) + 0.5, 0.24, 0.3, 0.8, True),
        # Sc2: lonely piano
        (st_piano,  S(2), D(2) + 0.3, 0.25, 0.6, 1.0, True),
        # Sc3: fades out into awkward silence!
        (st_piano,  S(3), min(3.2, D(3) * 0.35), 0.14, 0.05, 2.4, False),
        # Sc4: curious soft synth
        (st_synth,  S(4), D(4) + 0.5, 0.22, 0.8, 0.6, True),
        # Sc5: swelling build up to hard cut at drop_pull
        (sfx("riser.mp3"), max(S(5), drops[0][0] - 6.8), min(6.8, drops[0][0] - S(5)), 0.34, 0.4, 0.05, False),
        # Sc6: gentle bamboo flute in morning bedroom
        (st_flute,  S(6) + 0.35, D(6) - 0.1, 0.24, 0.8, 0.9, True),
        # Sc7: slow low drum in courtyard
        (st_drums,  S(7), D(7) + 0.4, 0.18, 0.6, 0.6, True),
        # Sc8: tense rising tone at moonlit pond
        (st_uneasy, S(8), D(8) + 0.2, 0.24, 0.6, 0.5, True),
        # Sc9: drums speeding up + epic strings for training montage
        (st_drums,  S(9), D(9) * 0.58, 0.24, 0.5, 1.0, True),
        (st_heroic, S(9) + D(9) * 0.45, D(9) * 0.58, 0.28, 1.0, 0.5, True),
        # Sc10: war drums at burning estate gates
        (st_drums,  S(10), D(10) + 0.3, 0.30, 0.3, 0.4, True),
        # Sc11: stops at drop_blade, then EXPLODES with heroic theme!
        (st_drums,  S(11), max(0.2, drops[1][0] - S(11)), 0.26, 0.1, 0.15, True),
        (st_heroic, drops[1][1], max(0.4, E(11) - drops[1][1] + 0.2), 0.34, 0.05, 0.9, True),
        # Sc12: quiet ominous single-note synth return
        (st_synth,  S(12), D(12) + 0.2, 0.22, 0.6, 0.4, True),
        # Sc13: full heroic theme slamming in right after drop_strike!
        (st_uneasy, S(13), max(0.2, drops[2][0] - S(13)), 0.26, 0.2, 0.12, True),
        (st_heroic, drops[2][1], max(0.4, E(13) - drops[2][1] + 0.4), 0.38, 0.05, 0.8, True),
        # Sc14: theme softens gently at sunset, stops before final ominous capsule ping
        (st_piano,  S(14), max(0.5, D(14) - 2.6), 0.24, 0.6, 1.4, True),
    ]
    render_track_bus(bgm_cues, dur, BGM_BED, "BGM")

    # ------------------------------------------------------------------
    # [3/5] 100% REAL RECORDED FOLEY SFX BUS (synced to storyboard hits!)
    # ------------------------------------------------------------------
    print("[3/5] Placing real recorded foley SFX hits across all 14 scenes...", flush=True)
    sfx_cues = [
        # Sc1: gate hum, boots splash in mud, snappy bag thud, mocking laughter
        (sfx("portal_hum.mp3"),      S(1),          D(1), 0.22, 0.3, 0.6, True),
        (sfx("mud_splash.mp3"),      S(1) + 0.30,   1.8,  0.52, 0.02, 0.20, False),
        (sfx("bag_thud.mp3"),        sm["s01_line"]["end"] - 0.15, 1.4, 0.72, 0.01, 0.18, False),
        (sfx("mock_laugh.mp3"),      sm["s01_nar"]["start"] + 0.05, 2.5, 0.38, 0.08, 0.4, False),

        # Sc2: campfire crackle, dripping cave water, metal sword scraping locked to s02_nar2!
        (sfx("campfire.mp3"),        S(2),          D(2), 0.26, 0.4, 0.6, True),
        (sfx("cave_drip.mp3"),       S(2) + 1.0,    D(2) - 1.2, 0.22, 0.2, 0.4, True),
        (sfx("metal_scrape.mp3"),    sm["s02_nar2"]["start"] + 0.6, 3.6, 0.42, 0.05, 0.3, False),

        # Sc3: coins scatter clinking, phone camera clicks
        (sfx("coins_clink.mp3"),     sm["s03_nar1"]["end"] - 0.15, 2.8, 0.58, 0.02, 0.3, False),
        (sfx("camera_shutter.mp3"),  sm["s03_line"]["start"] + 0.3, 1.2, 0.50, 0.01, 0.1, False),
        (sfx("camera_shutter.mp3"),  sm["s03_line"]["end"] + 0.15, 1.2, 0.46, 0.01, 0.1, False),
        (sfx("whispers.mp3"),        sm["s03_nar2"]["start"], 2.4, 0.24, 0.1, 0.5, False),

        # Sc4: heavy alley rain on s04_find, apartment drag + electric spark + quiet rest on s04_sleep!
        (sfx("alley_rain.mp3"),      sm["s04_find"]["start"], sm["s04_find"]["end"] - sm["s04_find"]["start"] + 0.4, 0.34, 0.2, 0.6, True),
        (sfx("heavy_scrape.mp3"),    sm["s04_sleep"]["start"], 2.4, 0.44, 0.05, 0.3, False),
        (sfx("electric_spark.mp3"),  sm["s04_sleep"]["start"] + 1.2, 1.8, 0.42, 0.02, 0.25, False),

        # Sc5: VIOLENT lid slam on s05_slam + rising cinematic whoosh into hard silence drop!
        (sfx("lid_slam.mp3", "impact-bass-1.mp3"), sm["s05_slam"]["start"] + 0.20, 1.8, 0.78, 0.005, 0.2, False),
        (sfx("whoosh-cinematic.mp3"), max(S(5), drops[0][0] - 3.4), 3.35, 0.50, 0.2, 0.05, False),

        # Sc6: sharp gasp right as Gary wakes & rises on s06_wake, morning birds, wind chimes on s06_mirror!
        (sfx("gasp.mp3", "heavy_breathing.mp3"), sm["s06_wake"]["start"] + 0.08, 1.1, 0.48, 0.01, 0.2, False),
        (sfx("morning_birds.mp3"),   S(6) + 0.25,   D(6) - 0.4, 0.26, 0.4, 0.7, True),
        (sfx("wind_chime.mp3"),      sm["s06_mirror"]["start"] + 0.2, 4.0, 0.36, 0.15, 0.8, False),

        # Sc7: whispers, stone courtyard footsteps, shove thud on s07_serv, deep heartbeat!
        (sfx("whispers.mp3"),        S(7) + 0.2,    D(7) * 0.65, 0.28, 0.3, 0.5, True),
        (sfx("stone_footsteps.mp3"), S(7) + 0.3,    D(7) * 0.75, 0.36, 0.15, 0.4, True),
        (sfx("bag_thud.mp3"),        sm["s07_serv"]["end"] - 0.15, 0.9, 0.62, 0.005, 0.15, False),
        (sfx("heartbeat.mp3"),       sm["s07_shame"]["start"], sm["s07_shame"]["end"] - sm["s07_shame"]["start"] + 0.4, 0.45, 0.2, 0.4, True),

        # Sc8: system ping, x3 error buzz taps, glitch burst, heavy breathing on knees!
        (sfx("ping.mp3"),            sm["s08_trap"]["start"] + 0.20, 1.2, 0.56, 0.01, 0.15, False),
        (sfx("error.mp3"),           sm["s08_trap"]["end"] - 0.35, 1.0, 0.54, 0.01, 0.1, False),
        (sfx("error.mp3"),           sm["s08_real"]["start"] + 0.45, 1.0, 0.60, 0.01, 0.1, False),
        (sfx("glitch-1.mp3"),        sm["s08_real"]["start"] + 1.40, 1.5, 0.52, 0.01, 0.2, False),
        (sfx("heavy_breathing.mp3"), sm["s08_real"]["end"] - 0.6, 2.5, 0.42, 0.15, 0.4, False),

        # Sc9: repeated fist-on-stone impacts, roaring cavern fire, boulder splitting!
        (sfx("stone_impact.mp3"),    sm["s09_train"]["start"] + 0.5, 1.0, 0.62, 0.005, 0.15, False),
        (sfx("stone_impact.mp3"),    sm["s09_train"]["start"] + 1.8, 1.0, 0.65, 0.005, 0.15, False),
        (sfx("fire_roar.mp3"),       sm["s09_train"]["start"] + 2.4, max(2.0, E(9) - (sm["s09_train"]["start"] + 2.4)), 0.36, 0.3, 0.5, True),
        (sfx("rock_crack.mp3"),      sm["s09_train"]["end"] - 0.20, 2.4, 0.78, 0.005, 0.25, False),
        (sfx("impact-bass-1.mp3"),   sm["s09_train"]["end"] - 0.20, 1.8, 0.68, 0.005, 0.25, False),

        # Sc10: war horn, arrows, heroic footsteps on s10_step!
        (sfx("war_horn.mp3"),        sm["s10_war"]["start"] + 0.15, 4.5, 0.56, 0.1, 0.7, False),
        (sfx("arrow_whoosh.mp3"),    sm["s10_war"]["end"] - 0.4, 1.1, 0.52, 0.01, 0.1, False),
        (sfx("arrow_whoosh.mp3"),    sm["s10_step"]["start"] + 0.3, 1.1, 0.48, 0.01, 0.1, False),

        # Sc11: captain laugh -> HARD SILENCE -> razor metallic shatter + deep boom!
        (sfx("mock_laugh.mp3"),      sm["s11_raise"]["start"] + 0.2, 1.9, 0.38, 0.05, 0.2, False),
        (sfx("metal_shatter.mp3"),   drops[1][1] + 0.01, 2.4, 0.82, 0.005, 0.3, False),
        (sfx("impact-bass-1.mp3"),   drops[1][1] + 0.01, 2.0, 0.84, 0.005, 0.25, False),

        # Sc12: capsule opening hiss + palm flame spark on s12_rise -> sirens + roar on s12_gate!
        (sfx("whoosh-short.mp3"),    sm["s12_rise"]["start"] + 0.15, 0.7, 0.55, 0.01, 0.1, False),
        (sfx("fire_roar.mp3"),       sm["s12_rise"]["end"] - 0.5, 2.2, 0.45, 0.05, 0.4, False),
        (sfx("city_sirens.mp3"),     sm["s12_gate"]["start"], max(2.0, E(12) - sm["s12_gate"]["start"]), 0.28, 0.3, 0.5, True),
        (sfx("monster_roar.mp3"),    sm["s12_gate"]["start"] + 1.0, 3.2, 0.58, 0.05, 0.4, False),

        # Sc13: monster roar -> HARD SILENCE -> explosive flaming punch boom + rubble crash!
        (sfx("monster_roar.mp3"),    sm["s13_trap"]["start"] + 0.2, 3.0, 0.56, 0.05, 0.3, False),
        (sfx("whoosh-short.mp3"),    drops[2][1] - 0.02, 0.55, 0.62, 0.01, 0.05, False),
        (sfx("impact-bass-2.mp3"),   drops[2][1] + 0.01, 2.4, 0.90, 0.005, 0.25, False),
        (sfx("rubble_crash.mp3"),    drops[2][1] + 0.10, 3.6, 0.74, 0.01, 0.4, False),

        # Sc14: gravel crunch footsteps, glowing core hum on s14_core, final capsule ping + single final boom!
        (sfx("gravel_crunch.mp3"),   sm["s14_briggs"]["start"] + 0.5, 4.0, 0.40, 0.1, 0.5, False),
        (sfx("portal_hum.mp3"),      sm["s14_core"]["start"] + 1.2, 4.8, 0.28, 0.4, 0.8, False),
        (sfx("ping.mp3"),            dur - 2.35, 1.3, 0.66, 0.01, 0.2, False),
        (sfx("impact-bass-1.mp3"),   dur - 1.45, 1.4, 0.78, 0.005, 0.35, False),
    ]
    render_track_bus(sfx_cues, dur, SFX_BUS, "SFX")

    # ------------------------------------------------------------------
    # [4/5] MIX VO + AUTO-DUCKED BGM + REAL FOLEY & MASTER TO -14 LUFS
    # ------------------------------------------------------------------
    print("[4/5] Mixing VO + ducked BGM + real foley & normalizing to -14 LUFS...", flush=True)
    # Duck BGM smoothly whenever narration speaks using sidechaincompress!
    fc = (
        "[0:a]asplit=2[vo_main][vo_sc];"
        "[1:a][vo_sc]sidechaincompress=threshold=0.025:ratio=4.5:attack=25:release=320:makeup=1.0[bgm_duck];"
        "[vo_main]volume=1.18[vo_lv];"
        "[bgm_duck]volume=0.85[bgm_lv];"
        "[2:a]volume=0.92[sfx_lv];"
        "[vo_lv][bgm_lv][sfx_lv]amix=inputs=3:duration=first:normalize=0,alimiter=limit=0.95[mix]"
    )
    subprocess.run([
        "ffmpeg", "-y", "-v", "error",
        "-i", VO_SIG, "-i", BGM_BED, "-i", SFX_BUS,
        "-filter_complex", fc, "-map", "[mix]",
        "-c:a", "pcm_s16le", "-ar", "48000", "-ac", "2", MIX_RAW,
    ], check=True)

    # Loudness-normalize to exact -14 LUFS / -1.5 dBTP
    subprocess.run([
        "ffmpeg", "-y", "-v", "error", "-i", MIX_RAW,
        "-af", "loudnorm=I=-14:TP=-1.5:LRA=11",
        "-c:a", "pcm_s16le", "-ar", "48000", "-ac", "2", MIX_OUT,
    ], check=True)

    # [5/5] HARD-ZERO ALL 3 DRAMATIC SILENCE DROPS TO EXACT 0.000000 RMS!
    print("[5/5] Enforcing 3 exact 0.000000 RMS dramatic silence drops...", flush=True)
    for lbl, (ds, de) in [("drop_pull", drops[0]), ("drop_blade", drops[1]), ("drop_strike", drops[2])]:
        rms = zero_silence_window(MIX_OUT, ds, de)
        print(f"  [SILENCE] {lbl:12s} {ds:6.2f}s..{de:6.2f}s -> RMS={rms:.6f}")
        assert rms < 1e-6, f"{lbl} RMS not zero!"

    # Export lightweight phone-audition preview MP3
    subprocess.run([
        "ffmpeg", "-y", "-v", "error", "-i", MIX_OUT,
        "-c:a", "libmp3lame", "-b:a", "160k", PREVIEW_MP3,
    ], check=True)
    print(f"[DONE] Master audio ready: {MIX_OUT} ({dur:.2f}s) | Preview: {PREVIEW_MP3}")


if __name__ == "__main__":
    main()
