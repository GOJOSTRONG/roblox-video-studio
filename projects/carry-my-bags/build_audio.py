#!/usr/bin/env python3
"""
Master Audio Mixer & Active-Word Karaoke Timing Engine for 'Carry My Bags (Part 1)'.

Locked Channel Voice & High-Quality Sync Architecture:
  1. Preserves exact signature channel voice (en-US-AndrewMultilingualNeural,
     constant rate="+16%", constant pitch="+38Hz", 1.09x sparkle lift, verbatim 379 words).
  2. Re-attaches segment punctuation onto Edge TTS WordBoundary words and builds
     clean clause-respecting 1-3 word Active-Word Karaoke chunks (cat-king / blind-prince
     style) into vo-words.json (`karaoke_chunks`) AND export/subtitles/carry-my-bags.srt,
     clamped strictly before every silence drop and the wordless 14D apartment cut.
  3. Mixes 100% real recorded foley & acoustic/orchestral music with exact measured
     lead-in `trim_start` alignment and ALL 7 direction.md Edit Notes sync fixes:
       - 03A: Coin clinks shifted to exact first tile bounce (~22.410s)
       - 05A: Distinct mechanical latch click (39.576s) + seal slam transient (39.936s)
       - 09D: Boulder crack & bass advanced 1.583s to exact punch contact (79.108s)
       - 11C/13D: Clean post-silence shatter & punch transients + beast back-slam crash (116.885s)
       - 13C: Zero whoosh inside the 600ms silence drop
       - 14B: Core hum blooms strictly on the lift (~128.680s), tucked under consonants
       - 14D: Captions end cleanly before apartment cut; cyan ping (136.023s) + low hit (136.923s)
  4. Enforces 3 exact sample-accurate 0.000000 RMS silence windows at 48 kHz and
     normalizes master stereo mix to -14 LUFS / -1.5 dBTP.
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


def clean_alnum(s):
    return re.sub(r"[^a-z0-9']+", "", (s or "").lower())


def attach_segment_punctuation(words, segments):
    """
    Edge TTS WordBoundary strips sentence punctuation. Re-attach trailing punctuation
    from each segment's exact screenplay text onto each word so Karaoke chunks ALWAYS
    break cleanly on sentence/clause boundaries (e.g., 'trash.' | 'Carry the bags',
    'trembling.' | 'Gary... how?', 'Carry my bags, Briggs,' | 'he said,' | 'and try not to die.').
    """
    seg_tokens = {}
    for seg in segments:
        txt = (seg.get("text") or "").strip()
        if not txt:
            seg_tokens[seg["id"]] = []
            continue
        seg_tokens[seg["id"]] = txt.split()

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
            # Search short lookahead window in segment text for exact token match
            for j in range(ci, min(len(toks), ci + 4)):
                if clean_alnum(toks[j]) == k_w or (k_w and k_w in clean_alnum(toks[j])):
                    display = toks[j]
                    cursors[sid] = j + 1
                    break
        w2["display"] = display
        enriched.append(w2)
    return enriched


def build_karaoke_chunks(words, silence_windows, apt_cut_time):
    """
    Build crisp, high-retention 1-3 word Active-Word Karaoke chunks (cat-king / blind-prince style)
    that respect sentence/clause boundaries and never bleed into silence drops or the 14D cut.
    """
    chunks = []
    cur = []

    def flush():
        nonlocal cur
        if not cur:
            return
        t0 = cur[0]["start"]
        t1 = cur[-1]["end"]
        txt = " ".join(w["display"] for w in cur).strip()
        seg_id = cur[0].get("seg", "")
        chunks.append({
            "start": round(t0, 3),
            "end": round(t1, 3),
            "seg": seg_id,
            "text": txt,
            "words": [
                {
                    "text": w["display"],
                    "start": round(w["start"], 3),
                    "end": round(w["end"], 3),
                }
                for w in cur
            ],
        })
        cur = []

    for i, w in enumerate(words):
        disp = w["display"]
        sid = w.get("seg", "")
        if cur:
            prev = cur[-1]
            # Never cross segment boundary or >0.42s breath gap
            if prev.get("seg") != sid or (w["start"] - prev["end"]) > 0.42:
                flush()

        # Specific dramatic splits requested in direction.md:
        # 1. Start 'Gary... how?' cleanly together on its own chunk (don't flush on 'Gary...')
        if sid == "s14_briggs" and clean_alnum(disp) == "gary" and cur:
            flush()
        # 2. Keep 'Carry my bags, Briggs,' | 'he said,' | 'and try not to die.' clean
        if sid == "s14_payback" and clean_alnum(disp) in ("he", "and") and cur:
            flush()
        # 3. Keep 'Stay in the back,' | 'trash.' | 'Carry the bags' | 'and try not to die.' clean
        if sid == "s01_line" and clean_alnum(disp) in ("trash", "carry", "and") and cur:
            flush()

        cur.append(w)

        is_ellipsis = disp.endswith("...") or disp.endswith("…")
        hard_end = (disp.endswith((".", "!", "?")) and not is_ellipsis)
        soft_end = disp.endswith((",", ";", ":"))
        joined_chars = sum(len(x["display"]) + 1 for x in cur)

        if sid == "s14_payback":
            # Flush after 'Briggs,', 'said,', or 'die.'
            if clean_alnum(disp) in ("briggs", "said", "die"):
                flush()
        elif sid == "s14_briggs":
            # Keep 'Gary... how?' together; break after 'trembling.' or 'how?'
            if clean_alnum(disp) == "gary":
                pass
            elif hard_end or (len(cur) >= 3 and clean_alnum(disp) != "gary"):
                flush()
        elif sid == "s01_line":
            if clean_alnum(disp) in ("back", "trash", "bags", "die"):
                flush()
        else:
            if hard_end or is_ellipsis:
                flush()
            elif soft_end and len(cur) >= 2:
                flush()
            elif len(cur) >= 3:
                flush()
            elif len(cur) >= 2 and joined_chars >= 17:
                flush()
    flush()

    # Smooth tail holds while STRICTLY respecting silence drops, next chunk, and 14D cut!
    for i, ch in enumerate(chunks):
        nxt_start = chunks[i + 1]["start"] - 0.03 if i + 1 < len(chunks) else apt_cut_time - 0.06
        for ds, de in silence_windows:
            if ch["start"] < ds < nxt_start:
                nxt_start = min(nxt_start, ds - 0.04)
        if ch["start"] < apt_cut_time:
            nxt_start = min(nxt_start, apt_cut_time - 0.05)
        desired_end = ch["end"] + 0.14
        ch["end"] = round(max(ch["start"] + 0.16, min(nxt_start, desired_end)), 3)
        # Ensure individual word end doesn't exceed clamped chunk end
        for ww in ch["words"]:
            if ww["end"] > ch["end"]:
                ww["end"] = ch["end"]

    return chunks


def write_srt_from_chunks(chunks, srt_path):
    lines = []
    for idx, ch in enumerate(chunks, 1):
        lines.append(f"{idx}\n{fmt_srt_time(ch['start'])} --> {fmt_srt_time(ch['end'])}\n{ch['text']}\n")
    with open(srt_path, "w", encoding="utf-8") as f:
        f.write("\n".join(lines))


def zero_silence_window(wav_path, t_start, t_end):
    """Exact sample-accurate 48 kHz PCM mute across silence interval (0.000000 RMS)."""
    with wave.open(wav_path, "rb") as wf:
        params = wf.getparams()
        sr, ch, nf = wf.getframerate(), wf.getnchannels(), wf.getnframes()
        pcm = array.array("h")
        pcm.frombytes(wf.readframes(nf))
    f0 = max(0, int(round(t_start * sr)))
    f1 = min(nf, int(round(t_end * sr)))
    # 2ms anti-click micro-fade immediately outside boundaries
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
        p = os.path.join(directory, n)
        if os.path.exists(p) and os.path.getsize(p) > 1500:
            return p
    return None


def find_word_time(words, seg_id, needle, fallback):
    n_clean = clean_alnum(needle)
    for w in words:
        if w.get("seg") == seg_id and clean_alnum(w.get("text")) == n_clean:
            return float(w["start"])
    return float(fallback)


def render_track_bus(cues, total_dur, out_wav, label):
    """
    Mix real studio MP3 clips onto a 48 kHz stereo WAV bus with exact lead-in `trim_start`.
    Each cue: (file_path, start_s, dur_s, volume, fade_in, fade_out, loop_flag[, trim_start])
    """
    valid = []
    for c in cues:
        if not c[0] or not os.path.exists(c[0]) or c[2] <= 0.04:
            continue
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
            f"aresample=48000,aformat=channel_layouts=stereo",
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
    print(f"  [{label}] Mixed {len(valid)} real studio audio clips -> {os.path.basename(out_wav)}")


def main():
    print("[1/5] Synthesizing locked signature narration (en-US-AndrewMultilingualNeural +16%/+38Hz)...", flush=True)
    subprocess.run([
        sys.executable, TTS_SCRIPT, SCRIPT_JSON,
        "--out-wav", VO_RAW, "--out-json", WORDS_JSON, "--out-srt", SRT_OUT, "--concurrency", "4",
    ], check=True)

    with open(WORDS_JSON, encoding="utf-8") as f:
        wd = json.load(f)
    raw_dur = float(wd["duration"])

    speed = 1.0
    if raw_dur > MAX_SHORTS_CAP:
        speed = min(1.18, raw_dur / (MAX_SHORTS_CAP - 0.5))
        print(f"  [Calibrate] Raw VO={raw_dur:.2f}s -> tempo {speed:.4f}x -> {raw_dur/speed:.2f}s", flush=True)

    # Exact locked 1.09x channel sparkle pitch lift!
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

    # Sync check (direction.md Edit Notes): ensure 14D apartment cut ALWAYS lands cleanly after last spoken word!
    last_word_end = max((float(w["end"]) for w in wd.get("words", [])), default=sm["s14_payback"]["end"])
    apt_cut_time = round(max(dur - 2.450, last_word_end + 0.420), 4)
    if apt_cut_time > dur - 1.80:
        apt_cut_time = round(dur - 2.450, 4)

    # Re-attach punctuation & build Active-Word Karaoke chunks + synchronized SRT!
    enriched_words = attach_segment_punctuation(wd.get("words", []), wd.get("segments", []))
    karaoke_chunks = build_karaoke_chunks(enriched_words, drops, apt_cut_time)
    phrases = [{"start": c["start"], "end": c["end"], "text": c["text"]} for c in karaoke_chunks]

    # Anchor key word timestamps for exact visual-word sync inside scene.js!
    keywords = {
        "trash1":   round(find_word_time(enriched_words, "s01_line", "trash", 0.664), 3),
        "dog":      round(find_word_time(enriched_words, "s03_line", "dog", 25.603), 3),
        "snapped":  round(find_word_time(enriched_words, "s09_snap", "snapped", 72.640), 3),
        "trash2":   round(find_word_time(enriched_words, "s13_trap", "trash", 108.857), 3),
        "how":      round(find_word_time(enriched_words, "s14_briggs", "how", 123.079), 3),
        "instead":  round(find_word_time(enriched_words, "s14_core", "instead", 127.311), 3),
        "picked":   round(find_word_time(enriched_words, "s14_core", "picked", 128.194), 3),
        "smiled":   round(find_word_time(enriched_words, "s14_core", "smiled", 131.395), 3),
        "briggs":   round(find_word_time(enriched_words, "s14_payback", "briggs", 133.443), 3),
        "die2":     round(find_word_time(enriched_words, "s14_payback", "die", 135.016), 3),
    }

    wd["words"] = enriched_words
    wd["karaoke_chunks"] = karaoke_chunks
    wd["phrases"] = phrases
    wd["scenes"] = scene_list
    wd["apt_cut_time"] = apt_cut_time
    wd["keywords"] = keywords
    wd["drops"] = {
        "pull":   [round(drops[0][0], 4), round(drops[0][1], 4)],
        "blade":  [round(drops[1][0], 4), round(drops[1][1], 4)],
        "strike": [round(drops[2][0], 4), round(drops[2][1], 4)],
    }
    with open(WORDS_JSON, "w", encoding="utf-8") as f:
        json.dump(wd, f, indent=2)
    with open(SCENES_JSON, "w", encoding="utf-8") as f:
        json.dump({
            "duration": dur, "scenes": scene_list, "drops": wd["drops"],
            "apt_cut_time": apt_cut_time, "keywords": keywords,
        }, f, indent=2)
    write_srt_from_chunks(karaoke_chunks, SRT_OUT)
    print(f"  [VO] Duration={dur:.3f}s | {len(karaoke_chunks)} Karaoke chunks | 14D cut={apt_cut_time:.3f}s (last word {last_word_end:.3f}s)", flush=True)

    S = lambda n: scenes[n]["start"]
    E = lambda n: scenes[n]["end"]
    D = lambda n: max(0.2, scenes[n]["end"] - scenes[n]["start"])
    bgm = lambda *names: pick_existing(BGM_DIR, *names)
    sfx = lambda *names: pick_existing(SFX_DIR, *names)

    # Compute exact animation contact times (mirroring scene.js & direction.md!)
    t_01_throw = sm["s01_line"]["end"] - 0.550       # ~2.650s
    t_01_catch = t_01_throw + 0.380                  # ~3.030s
    t_03_fling = sm["s03_nar1"]["start"] + 0.550     # ~22.170s
    t_03_bounce = t_03_fling + 0.240                 # ~22.410s (Edit Note #1!)
    t_05_latch = sm["s05_slam"]["start"]             # ~39.576s
    t_05_seal  = sm["s05_slam"]["start"] + 0.360     # ~39.936s (Edit Note #2!)
    t_07_shove = sm["s07_serv"]["end"] - 0.150       # ~57.290s
    t_08_tap1  = sm["s08_trap"]["end"] - 0.350       # ~66.372s
    t_08_tap2  = sm["s08_real"]["start"] + 0.450     # ~67.622s
    t_08_tap3  = sm["s08_real"]["start"] + 1.150     # ~68.322s
    t_09_split = sm["s09_train"]["start"] + (E(9) - sm["s09_train"]["start"]) * 0.680  # ~79.108s (Edit Note #3!)
    t_13_hit   = drops[2][1]                         # ~116.305s
    t_13_land  = t_13_hit + 0.580                    # ~116.885s (beast back hits asphalt!)
    t_14_lift  = keywords["picked"] + 0.486          # ~128.680s (Edit Note #6!)

    # ------------------------------------------------------------------
    # [2/5] REAL ACOUSTIC / ORCHESTRAL MUSIC BED (direction.md arcs!)
    # ------------------------------------------------------------------
    print("[2/5] Arranging real acoustic/orchestral BGM bed per act...", flush=True)
    st_uneasy = bgm("uneasy_strings.mp3", "soft_synth.mp3", "lonely_piano.mp3")
    st_piano  = bgm("lonely_piano.mp3", "uneasy_strings.mp3")
    st_synth  = bgm("soft_synth.mp3", "uneasy_strings.mp3")
    st_flute  = bgm("bamboo_flute.mp3", "lonely_piano.mp3")
    st_drums  = bgm("war_drums.mp3", "epic_heroic.mp3")
    st_heroic = bgm("epic_heroic.mp3", "war_drums.mp3")

    bgm_cues = [
        # Sc1: restrained uneasy strings leaving room for puddle splash & cloth
        (st_uneasy, S(1), D(1) + 0.3, 0.19, 0.35, 0.80, True, 0.0),
        # Sc2: lonely piano in damp cave
        (st_piano,  S(2), D(2) + 0.2, 0.22, 0.55, 0.90, True, 0.0),
        # Sc3: pulls back completely BEFORE office insult ("Even a dog...")!
        (st_piano,  S(3), max(0.5, sm["s03_line"]["start"] - S(3) - 0.25), 0.12, 0.05, 1.80, False, 0.0),
        # Sc4: curious soft synth in alley & apartment
        (st_synth,  S(4), D(4) + 0.3, 0.19, 0.70, 0.60, True, 0.0),
        # Sc5: rising tension swelling cleanly up to 750ms blackout silence!
        (sfx("riser.mp3"), max(S(5) + 0.3, drops[0][0] - 5.2), min(5.15, drops[0][0] - S(5) - 0.35), 0.30, 0.45, 0.04, False, 2.0),
        # Sc6: gentle bamboo flute entering softly after Gary's morning gasp
        (st_flute,  S(6) + 0.55, max(0.5, D(6) - 0.45), 0.23, 0.85, 0.85, True, 0.0),
        # Sc7: slow low courtyard drum
        (st_drums,  S(7), D(7) + 0.3, 0.17, 0.55, 0.55, True, 0.0),
        # Sc8: tense night strings at moonlit pond
        (st_uneasy, S(8), D(8) + 0.15, 0.22, 0.50, 0.45, True, 0.0),
        # Sc9: training drums building into heroic swell at boulder cavern
        (st_drums,  S(9), D(9) * 0.56, 0.23, 0.50, 0.90, True, 0.0),
        (st_heroic, S(9) + D(9) * 0.46, D(9) * 0.52, 0.25, 0.90, 0.55, True, 0.0),
        # Sc10: war drums at burning estate gates
        (st_drums,  S(10), D(10) + 0.25, 0.28, 0.30, 0.40, True, 0.0),
        # Sc11: stops at drop_blade, heroic theme enters ONLY AFTER steel shatters (direction.md!)
        (st_drums,  S(11), max(0.2, drops[1][0] - S(11) - 0.02), 0.24, 0.10, 0.12, True, 0.0),
        (st_heroic, drops[1][1] + 0.02, max(0.4, E(11) - drops[1][1] - 0.10), 0.34, 0.06, 0.90, True, 0.0),
        # Sc12: heroic theme WITHDRAWS for quiet return home (soft ominous synth only)
        (st_synth,  S(12), D(12) + 0.15, 0.18, 0.60, 0.40, True, 0.0),
        # Sc13: uneasy dread under monster -> silence -> heroic theme RETURNS WITH THE PUNCH!
        (st_uneasy, S(13), max(0.2, drops[2][0] - S(13) - 0.02), 0.24, 0.20, 0.10, True, 0.0),
        (st_heroic, drops[2][1] + 0.02, max(0.4, E(13) - drops[2][1] + 0.35), 0.36, 0.05, 0.85, True, 0.0),
        # Sc14: softens gently through sunset reversal, NO music hit after "die"!
        (st_piano,  S(14), max(0.5, sm["s14_payback"]["end"] - S(14) - 0.25), 0.21, 0.60, 1.40, True, 0.0),
    ]
    render_track_bus(bgm_cues, dur, BGM_BED, "BGM")

    # ------------------------------------------------------------------
    # [3/5] REAL RECORDED FOLEY SFX BUS (Transient-Trimmed & Frame-Locked!)
    # ------------------------------------------------------------------
    print("[3/5] Placing transient-trimmed real foley SFX across all 56 shots...", flush=True)
    sfx_cues = [
        # Sc1: gate hum, puddle splash at 0.300s (quieter than first word), bag thud at 3.050s, mock laugh, Insert A leather creak
        (sfx("portal_hum.mp3"),      S(1),             D(1), 0.18, 0.25, 0.55, True,  0.15),
        (sfx("mud_splash.mp3"),      S(1) + 0.28,      1.10, 0.34, 0.01, 0.20, False, 0.40),
        (sfx("bag_thud.mp3"),        t_01_catch + 0.01, 0.80, 0.76, 0.005, 0.15, False, 0.01),
        (sfx("mock_laugh.mp3"),      sm["s01_nar"]["start"] + 0.05, 2.30, 0.34, 0.08, 0.38, False, 0.05),
        (sfx("gravel_crunch.mp3"),   E(1) - 2.049,     0.32, 0.18, 0.03, 0.08, False, 0.00),  # Insert A leather creak

        # Sc2: campfire crackle, Insert B ceramic bowl scrape, cave drip, 02B metal strokes fading BEFORE office cut!
        (sfx("campfire.mp3"),        S(2),             D(2), 0.24, 0.35, 0.55, True,  0.15),
        (sfx("metal_scrape.mp3"),    S(2) + 1.868,     0.34, 0.15, 0.03, 0.10, False, 0.02),  # Insert B ceramic slide
        (sfx("cave_drip.mp3"),       S(2) + 3.200,     3.80, 0.24, 0.15, 0.40, True,  1.60),
        (sfx("metal_scrape.mp3"),    sm["s02_nar2"]["start"] + 0.584, 0.88, 0.42, 0.02, 0.18, False, 0.01),  # 02B stroke 1
        (sfx("metal_scrape.mp3"),    sm["s02_nar2"]["start"] + 1.554, 0.90, 0.38, 0.02, 0.32, False, 0.01),  # 02B stroke 2 -> fades before office cut

        # Sc3: FIX #1 — Coins hit tile at exact 22.410s + trailing skip; shutters at 25.698s & 27.998s!
        (sfx("coins_clink.mp3"),     t_03_bounce,      1.60, 0.62, 0.005, 0.28, False, 1.22),
        (sfx("coins_clink.mp3"),     t_03_bounce + 0.51, 0.70, 0.32, 0.01, 0.25, False, 2.05),
        (sfx("camera_shutter.mp3"),  sm["s03_line"]["start"] + 0.34, 0.35, 0.54, 0.005, 0.08, False, 0.105),
        (sfx("camera_shutter.mp3"),  sm["s03_line"]["end"] + 0.14,   0.35, 0.48, 0.005, 0.08, False, 0.105),
        (sfx("whispers.mp3"),        sm["s03_nar2"]["start"], max(0.8, E(3) - sm["s03_nar2"]["start"]), 0.22, 0.10, 0.35, False, 0.05),

        # Sc4: FIX — trim_start=8.10 on alley_rain so real rain pours! Short dust wipe scrape ending at latch clear; spark at 36.081s!
        (sfx("alley_rain.mp3"),      S(4),             sm["s04_sleep"]["start"] - S(4) + 0.15, 0.46, 0.15, 0.35, True, 8.10),
        (sfx("metal_scrape.mp3"),    sm["s04_sleep"]["start"] + 0.30, 0.36, 0.24, 0.02, 0.12, False, 0.02),
        (sfx("electric_spark.mp3"),  sm["s04_sleep"]["start"] + 1.19, 0.20, 0.52, 0.005, 0.05, False, 0.070),

        # Sc5: FIX #2 — Distinct mechanical latch click at 39.576s + heavy seal slam peak at exact 39.936s (no 2nd low hit)!
        (sfx("camera_shutter.mp3"),  t_05_latch,       0.12, 0.30, 0.005, 0.03, False, 0.110),  # metallic latch release click!
        (sfx("lid_slam.mp3"),        t_05_seal - 0.005, 0.35, 0.88, 0.005, 0.08, False, 0.095), # exact seal contact transient!
        (sfx("whoosh-cinematic.mp3"), max(S(5) + 1.5, drops[0][0] - 3.30), 3.25, 0.46, 0.20, 0.04, False, 1.85),

        # Sc6: sharp gasp at 45.961s leading morning birds, wind chime at 51.012s!
        (sfx("heavy_breathing.mp3"), sm["s06_wake"]["start"] + 0.24, 0.52, 1.35, 0.01, 0.18, False, 0.02),
        (sfx("morning_birds.mp3"),   sm["s06_wake"]["start"] + 0.38, max(1.0, D(6) - 0.55), 0.34, 0.35, 0.65, True, 0.10),
        (sfx("wind_chime.mp3"),      sm["s06_mirror"]["start"] + 0.20, 2.40, 0.38, 0.10, 0.65, False, 0.20),

        # Sc7: whispers, boosted stone footsteps (peak_amp=0.01!), crisp dry shove thud at 57.290s -> heartbeat!
        (sfx("whispers.mp3"),        S(7) + 0.25,      D(7) * 0.58, 0.28, 0.25, 0.45, True,  0.05),
        (sfx("stone_footsteps.mp3"), S(7) + 0.20,      D(7) * 0.52, 2.40, 0.15, 0.35, True,  0.10),
        (sfx("bag_thud.mp3"),        t_07_shove,       0.55, 0.70, 0.005, 0.12, False, 0.01),
        (sfx("heartbeat.mp3"),       t_07_shove + 0.25, max(1.0, E(7) - t_07_shove - 0.30), 0.46, 0.18, 0.40, True, 0.42),

        # Sc8: system ping at 62.676s, dry boosted error buzz on taps 1 & 2, glitch break on tap 3, heavy breathing!
        (sfx("ping.mp3"),            sm["s08_trap"]["start"] + 0.19, 0.85, 0.58, 0.005, 0.18, False, 0.31),
        (sfx("error.mp3"),           t_08_tap1,        0.75, 1.55, 0.005, 0.12, False, 0.58),
        (sfx("error.mp3"),           t_08_tap2,        0.75, 1.65, 0.005, 0.12, False, 0.58),
        (sfx("glitch-2.mp3"),        t_08_tap3,        1.10, 0.56, 0.005, 0.25, False, 0.02),
        (sfx("heavy_breathing.mp3"), t_08_tap3 + 0.45, max(0.8, E(8) - t_08_tap3 - 0.50), 1.35, 0.12, 0.35, False, 0.02),

        # Sc9: Insert D boot grit scrapes, 2 stone impacts, fire roar,
        #      FIX #3 — Boulder crack & bass advanced 1.583s to EXACT split contact + delayed gravel!
        (sfx("gravel_crunch.mp3"),   sm["s09_train"]["start"] - 1.987, 0.30, 0.28, 0.01, 0.08, False, 0.00),  # Insert D Tom heel grit
        (sfx("gravel_crunch.mp3"),   sm["s09_train"]["start"] - 1.553, 0.26, 0.20, 0.01, 0.08, False, 0.02),  # Insert D Gary heel grit
        (sfx("stone_impact.mp3"),    sm["s09_train"]["start"] + 0.50, 0.85, 0.68, 0.005, 0.15, False, 0.50),
        (sfx("stone_impact.mp3"),    sm["s09_train"]["start"] + 1.80, 0.85, 0.72, 0.005, 0.15, False, 0.50),
        (sfx("fire_roar.mp3"),       sm["s09_train"]["start"] + 2.00, max(1.5, E(9) - (sm["s09_train"]["start"] + 2.00)), 0.34, 0.25, 0.45, True, 0.20),
        (sfx("rock_crack.mp3"),      t_09_split,       0.55, 0.86, 0.005, 0.12, False, 0.105),
        (sfx("impact-bass-1.mp3"),   t_09_split,       1.35, 0.72, 0.005, 0.35, False, 0.045),
        (sfx("gravel_crunch.mp3"),   t_09_split + 0.48, 0.36, 0.48, 0.01, 0.10, False, 0.00),

        # Sc10: war horn at 82.291s, arrows at 85.836s & 86.986s, crisp heroic step at 87.180s!
        (sfx("war_horn.mp3"),        sm["s10_war"]["start"] + 0.15, 3.20, 0.56, 0.06, 0.55, False, 1.45),
        (sfx("arrow_whoosh.mp3"),    sm["s10_war"]["end"] - 0.40,   0.42, 0.52, 0.005, 0.08, False, 0.075),
        (sfx("arrow_whoosh.mp3"),    sm["s10_step"]["start"] + 0.30, 0.42, 0.50, 0.005, 0.08, False, 0.075),
        (sfx("bag_thud.mp3"),        sm["s10_step"]["start"] + 0.49, 0.26, 0.36, 0.005, 0.08, False, 0.01),

        # Sc11: captain laugh -> 650ms ZERO-RMS silence -> metal shatter + deep boom -> single small offscreen clink at 95.050s!
        (sfx("mock_laugh.mp3"),      sm["s11_raise"]["start"] + 0.20, 1.85, 0.38, 0.05, 0.20, False, 0.05),
        (sfx("metal_shatter.mp3"),   drops[1][1] + 0.010, 0.52, 0.88, 0.005, 0.10, False, 0.105),
        (sfx("impact-bass-1.mp3"),   drops[1][1] + 0.010, 1.80, 0.84, 0.005, 0.30, False, 0.045),
        (sfx("coins_clink.mp3"),     drops[1][1] + 2.790, 0.30, 0.22, 0.005, 0.10, False, 1.24),  # small offscreen shard clink!

        # Sc12: capsule hiss at 98.191s -> palm spark/fire tapering under boosted sirens -> glass-rattling roar at 102.943s!
        (sfx("whoosh-short.mp3"),    sm["s12_rise"]["start"] + 0.15, 0.45, 0.52, 0.005, 0.10, False, 0.105),
        (sfx("electric_spark.mp3"),  sm["s12_rise"]["end"] - 0.50,   0.18, 0.42, 0.005, 0.05, False, 0.070),
        (sfx("fire_roar.mp3"),       sm["s12_rise"]["end"] - 0.46,   1.65, 0.34, 0.05, 0.55, False, 0.20),
        (sfx("city_sirens.mp3"),     sm["s12_gate"]["start"], max(2.0, E(12) - sm["s12_gate"]["start"]), 1.45, 0.25, 0.45, True, 0.10),
        (sfx("monster_roar.mp3"),    sm["s12_gate"]["start"] + 1.00, 2.80, 0.60, 0.04, 0.40, False, 0.15),

        # Sc13: monster roar peaking 107.787s -> ZERO whoosh during 600ms silence -> punch boom at 116.305s -> beast crash at 116.885s!
        (sfx("monster_roar.mp3"),    sm["s13_trap"]["start"] + 0.20, 2.80, 0.58, 0.04, 0.35, False, 0.15),
        (sfx("impact-bass-2.mp3"),   t_13_hit + 0.005,  2.20, 0.92, 0.005, 0.30, False, 0.020),
        (sfx("rubble_crash.mp3"),    t_13_land,         0.82, 0.88, 0.005, 0.18, False, 3.680),  # FIX: trim 3.68s silent lead-in!
        (sfx("gravel_crunch.mp3"),   t_13_land + 0.25,  0.36, 0.44, 0.01, 0.10, False, 0.00),

        # Sc14: Briggs shifting gravel (121.256s), core hum blooming ONLY on lift (~128.680s), wordless 14D ping + low hit!
        (sfx("gravel_crunch.mp3"),   sm["s14_briggs"]["start"] + 0.50, 0.36, 0.42, 0.01, 0.10, False, 0.00),
        (sfx("portal_hum.mp3"),      t_14_lift,         max(1.2, sm["s14_payback"]["start"] - t_14_lift + 1.4), 0.22, 0.35, 0.75, False, 0.15),
        (sfx("ping.mp3"),            apt_cut_time + 0.100, 0.90, 0.68, 0.005, 0.20, False, 0.31),
        (sfx("impact-bass-1.mp3"),   apt_cut_time + 1.000, 1.35, 0.64, 0.005, 0.38, False, 0.045),
    ]
    render_track_bus(sfx_cues, dur, SFX_BUS, "SFX")

    # ------------------------------------------------------------------
    # [4/5] MIX VO + AUTO-DUCKED BGM + TRANSIENT FOLEY & MASTER -14 LUFS
    # ------------------------------------------------------------------
    print("[4/5] Mixing VO + ducked BGM + real foley & normalizing to -14 LUFS...", flush=True)
    fc = (
        "[0:a]asplit=2[vo_main][vo_sc];"
        "[1:a][vo_sc]sidechaincompress=threshold=0.022:ratio=4.8:attack=22:release=300:makeup=1.0[bgm_duck];"
        "[vo_main]volume=1.18[vo_lv];"
        "[bgm_duck]volume=0.84[bgm_lv];"
        "[2:a]volume=0.92[sfx_lv];"
        "[vo_lv][bgm_lv][sfx_lv]amix=inputs=3:duration=first:normalize=0,alimiter=limit=0.95[mix]"
    )
    subprocess.run([
        "ffmpeg", "-y", "-v", "error",
        "-i", VO_SIG, "-i", BGM_BED, "-i", SFX_BUS,
        "-filter_complex", fc, "-map", "[mix]",
        "-c:a", "pcm_s16le", "-ar", "48000", "-ac", "2", MIX_RAW,
    ], check=True)

    subprocess.run([
        "ffmpeg", "-y", "-v", "error", "-i", MIX_RAW,
        "-af", "loudnorm=I=-14:TP=-1.5:LRA=11",
        "-c:a", "pcm_s16le", "-ar", "48000", "-ac", "2", MIX_OUT,
    ], check=True)

    # [5/5] SAMPLE-ACCURATE 48 kHz HARD-ZERO ALL 3 DRAMATIC SILENCE DROPS!
    print("[5/5] Enforcing 3 exact 0.000000 RMS dramatic silence drops...", flush=True)
    for lbl, (ds, de) in [("drop_pull", drops[0]), ("drop_blade", drops[1]), ("drop_strike", drops[2])]:
        rms = zero_silence_window(MIX_OUT, ds, de)
        print(f"  [SILENCE] {lbl:12s} {ds:7.4f}s..{de:7.4f}s ({(de-ds)*1000:.0f}ms) -> RMS={rms:.6f}")
        assert rms < 1e-6, f"{lbl} RMS not zero!"

    subprocess.run([
        "ffmpeg", "-y", "-v", "error", "-i", MIX_OUT,
        "-c:a", "libmp3lame", "-b:a", "160k", PREVIEW_MP3,
    ], check=True)
    print(f"[DONE] Master audio ready: {MIX_OUT} ({dur:.3f}s) | Preview: {PREVIEW_MP3}")


if __name__ == "__main__":
    main()
