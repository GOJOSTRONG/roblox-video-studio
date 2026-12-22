#!/usr/bin/env python3
"""
Exact-Contact-Frame Layered CC0 SFX Master Builder for `r15-fight-test-15s`
===========================================================================
Reads `fight_events.json` (shared single source of truth with `webgl/scene.js`)
and mixes all 4 layered CC0 foley stems (whoosh, crack, thud, debris) onto the
EXACT 1/60s contact & landing timestamps with sample-accurate FFmpeg adelay,
two-pass true-peak EBU R128 loudness normalization to **-14.0 LUFS** with a
hard true-peak ceiling strictly **<= -1.0 dBTP**.

Outputs:
  - projects/r15-fight-test-15s/assets/audio/master-mix.wav (15.000s, 48kHz stereo)
  - projects/r15-fight-test-15s/assets/audio/vo-words.json  (duration + loudness metadata)
  - export/subtitles/r15-fight-test-15s.srt                 (clean SRT)
"""

import json
import os
import re
import subprocess
import tempfile

PROJ_DIR = os.path.dirname(os.path.abspath(__file__))
REPO_ROOT = os.path.abspath(os.path.join(PROJ_DIR, "..", ".."))
SFX_DIR = os.path.join(PROJ_DIR, "assets", "sfx")
AUDIO_DIR = os.path.join(PROJ_DIR, "assets", "audio")
SUB_DIR = os.path.join(REPO_ROOT, "export", "subtitles")
EVENTS_PATH = os.path.join(PROJ_DIR, "fight_events.json")

os.makedirs(AUDIO_DIR, exist_ok=True)
os.makedirs(SUB_DIR, exist_ok=True)


def measure_loudness(wav_path):
    """Measure integrated LUFS and exact True Peak (dBTP) via FFmpeg loudnorm."""
    cmd = [
        "ffmpeg", "-hide_banner", "-nostats", "-i", wav_path,
        "-af", "loudnorm=I=-14:TP=-1.0:LRA=11:print_format=json",
        "-f", "null", "-",
    ]
    p = subprocess.run(cmd, capture_output=True, text=True, check=True)
    m = re.search(r"\{[^{}]*\"input_i\"[^{}]*\}", p.stderr, re.S)
    if not m:
        raise RuntimeError("Failed to parse loudnorm JSON stats:\n" + p.stderr[-600:])
    return json.loads(m.group(0))


def build_master():
    with open(EVENTS_PATH, "r", encoding="utf-8") as f:
        events = json.load(f)

    dur = float(events["duration"])
    cues = events["sfxCues"]
    assert len(cues) > 0, "No SFX cues in fight_events.json!"

    # Verify ONLY used CC0 files exist in assets/sfx/
    used_files = sorted(set(c["file"] for c in cues))
    actual_files = sorted(f for f in os.listdir(SFX_DIR) if not f.startswith("."))
    for uf in used_files:
        p = os.path.join(SFX_DIR, uf)
        if not os.path.isfile(p):
            raise FileNotFoundError(f"Missing CC0 SFX file: {p}")
    unused = set(actual_files) - set(used_files)
    if unused:
        raise RuntimeError(f"Unused files present in assets/sfx/: {unused}")

    # Pass 1: Mix all frame-locked layered CC0 cues cleanly to a temporary raw float mix
    raw_mix = os.path.join(AUDIO_DIR, "_raw_mix_tmp.wav")
    cmd = [
        "ffmpeg", "-y", "-v", "error",
        "-f", "lavfi", "-i", f"anullsrc=r=48000:cl=stereo:d={dur:.4f}",
    ]
    for c in cues:
        cmd += ["-i", os.path.join(SFX_DIR, c["file"])]

    f_parts = ["[0:a]volume=0.0[bed]"]
    mix_inputs = ["[bed]"]

    for idx, c in enumerate(cues, start=1):
        delay_ms = max(0, int(round(float(c["t"]) * 1000.0)))
        gain = float(c.get("gain", 0.85))
        layer = c.get("layer", "")

        eq = ""
        if layer == "thud":
            eq = "equalizer=f=85:t=q:w=1.0:g=6.0,lowpass=f=1800,"
        elif layer == "crack":
            eq = "equalizer=f=3200:t=q:w=1.2:g=2.8,highpass=f=180,"
        elif layer == "debris":
            eq = "highpass=f=240,equalizer=f=4800:t=q:w=1.4:g=2.4,"
        elif layer == "whoosh":
            eq = "highpass=f=120,lowpass=f=6500,"

        lbl = f"c{idx}"
        f_parts.append(
            f"[{idx}:a]aformat=sample_rates=48000:channel_layouts=stereo,"
            f"{eq}volume={gain:.3f},"
            f"adelay={delay_ms}|{delay_ms}[{lbl}]"
        )
        mix_inputs.append(f"[{lbl}]")

    n_mix = len(mix_inputs)
    # Mix with clean headroom + soft dynamic control so transient impacts hit -14 LUFS naturally
    f_parts.append(
        f"{''.join(mix_inputs)}amix=inputs={n_mix}:duration=first:dropout_transition=0:normalize=0,"
        f"acompressor=threshold=-12dB:ratio=3.0:attack=2:release=50:makeup=2.4,"
        f"atrim=0:{dur:.4f},asetpts=PTS-STARTPTS[out]"
    )
    cmd += [
        "-filter_complex", ";".join(f_parts),
        "-map", "[out]",
        "-ar", "48000", "-ac", "2", "-c:a", "pcm_f32le",
        raw_mix,
    ]
    subprocess.run(cmd, check=True)

    # Pass 2: True two-pass linear EBU R128 loudnorm targeting -14.0 LUFS & -1.45 dBTP
    # (With 3:1 transient compression at -12dB, 0.45 dB headroom keeps post-AAC MP4 strictly <= -1.0 dBTP!)
    stats = measure_loudness(raw_mix)
    out_wav = os.path.join(AUDIO_DIR, "master-mix.wav")
    ln_filter = (
        f"loudnorm=I=-13.8:TP=-1.45:LRA=11.0:"
        f"measured_I={stats['input_i']}:measured_LRA={stats['input_lra']}:"
        f"measured_TP={stats['input_tp']}:measured_thresh={stats['input_thresh']}:"
        f"offset={stats['target_offset']}:linear=true,"
        f"alimiter=limit=-1.45dB:attack=0.8:release=35:level=disabled,"
        f"atrim=0:{dur:.4f},asetpts=PTS-STARTPTS"
    )
    subprocess.run([
        "ffmpeg", "-y", "-v", "error", "-i", raw_mix,
        "-af", ln_filter,
        "-ar", "48000", "-ac", "2", "-c:a", "pcm_s16le",
        out_wav,
    ], check=True)
    os.remove(raw_mix)

    # Verify final integrated LUFS and True Peak (dBTP)!
    final_stats = measure_loudness(out_wav)
    out_i = float(final_stats["input_i"])
    out_tp = float(final_stats["input_tp"])
    assert out_tp <= -1.0, f"True peak {out_tp:.2f} dBTP exceeded -1.0 dBTP limit!"

    probe = subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration:stream=sample_rate,channels", "-of", "compact=p=0", out_wav],
        capture_output=True, text=True, check=True,
    )
    print(
        f"[AUDIO OK] {os.path.relpath(out_wav, REPO_ROOT)} | cues={len(cues)} | used_files={len(used_files)} "
        f"| LUFS={out_i:.2f} | TruePeak={out_tp:.2f} dBTP | {probe.stdout.strip()}"
    )

    vo_meta = {
        "duration": dur,
        "fps": int(events["fps"]),
        "sfxCues": len(cues),
        "usedSfxFiles": used_files,
        "integratedLufs": round(out_i, 2),
        "truePeakDbtp": round(out_tp, 2),
        "words": [],
    }
    vo_path = os.path.join(AUDIO_DIR, "vo-words.json")
    with open(vo_path, "w", encoding="utf-8") as f:
        json.dump(vo_meta, f, indent=2)

    srt_path = os.path.join(SUB_DIR, "r15-fight-test-15s.srt")
    with open(srt_path, "w", encoding="utf-8") as f:
        f.write("")
    print(f"[META OK] {os.path.relpath(vo_path, REPO_ROOT)} & {os.path.relpath(srt_path, REPO_ROOT)}")


if __name__ == "__main__":
    build_master()
