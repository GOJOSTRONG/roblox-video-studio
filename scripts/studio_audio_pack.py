#!/usr/bin/env python3
"""
Reusable Purrfect Squad Studio Audio Pack Mixer (Google Lyria Multi-Mood BGM + Real Recorded Foley SFX)

Uses assets/audio-packs/lyria-bgm/ and assets/audio-packs/foley-sfx/ to assemble:
  1. Seamless multi-mood Lyria BGM beds (crossfading between horror/mystery, duel/comeback, and emotional/sunrise tracks)
  2. Real recorded royalty-free foley SFX layered at millisecond-accurate story & gameplay timestamps
Works both locally on Termux and inside GitHub Actions CI (~4-6s total via FFmpeg).
"""
import os
import subprocess

STUDIO_DIR = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
PACK_DIR = os.path.join(STUDIO_DIR, "assets", "audio-packs")
LYRIA_DIR = os.path.join(PACK_DIR, "lyria-bgm")
FOLEY_DIR = os.path.join(PACK_DIR, "foley-sfx")


def lyria_path(name):
    p = os.path.join(LYRIA_DIR, name)
    return p if os.path.exists(p) else None


def foley_path(name):
    p = os.path.join(FOLEY_DIR, name)
    return p if os.path.exists(p) else None


def build_lyria_multimood_bgm(cues, total_dur, out_wav):
    """
    Assemble multi-mood Google Lyria BGM bed into a 48kHz stereo WAV.
    Each cue dict: {file, start, end, offset=0.0, vol=1.0, fade_in=0.15, fade_out=0.35}
    """
    valid = []
    for c in cues:
        p = c["file"] if os.path.isabs(c["file"]) else lyria_path(c["file"])
        if p and os.path.exists(p) and c["end"] > c["start"] + 0.05:
            valid.append({**c, "abs": p})
    if not valid:
        return False

    cmd = ["ffmpeg", "-y", "-v", "error", "-f", "lavfi", "-t", f"{total_dur:.3f}", "-i", "anullsrc=r=48000:cl=stereo"]
    filters = []
    mix_labels = ["[0:a]"]

    for idx, c in enumerate(valid, start=1):
        cmd += ["-i", c["abs"]]
        seg_dur = max(0.05, c["end"] - c["start"])
        off = float(c.get("offset", 0.0))
        vol = float(c.get("vol", 1.0))
        fi = min(seg_dur * 0.45, float(c.get("fade_in", 0.12)))
        fo = min(seg_dur * 0.45, float(c.get("fade_out", 0.30)))
        fo_st = max(0.0, seg_dur - fo)
        ms = int(round(max(0.0, c["start"]) * 1000.0))
        lbl = f"[b{idx}]"
        chain = (
            f"[{idx}:a]aresample=48000,aformat=channel_layouts=stereo,"
            f"atrim=start={off:.3f}:duration={seg_dur:.3f},asetpts=PTS-STARTPTS,"
            f"afade=t=in:st=0:d={fi:.3f},afade=t=out:st={fo_st:.3f}:d={fo:.3f},"
            f"volume={vol:.3f},adelay={ms}|{ms}{lbl}"
        )
        filters.append(chain)
        mix_labels.append(lbl)

    filters.append(
        f"{''.join(mix_labels)}amix=inputs={len(mix_labels)}:duration=first:dropout_transition=0:normalize=0,"
        f"equalizer=f=2400:t=q:w=1.2:g=-2.5[out]"
    )
    cmd += ["-filter_complex", ";".join(filters), "-map", "[out]", "-c:a", "pcm_s16le", "-ar", "48000", "-ac", "2", out_wav]
    subprocess.run(cmd, check=True)
    return True


def build_real_foley_layer(events, total_dur, out_wav, base_sfx_wav=None, base_vol=0.72):
    """
    Layer real recorded royalty-free foley SFX (optionally on top of synthesized gameplay clicks/chimes).
    Each event dict: {file, t, dur=None, offset=0.0, vol=0.65, fade_in=0.01, fade_out=0.18, pan=0.0}
    """
    valid = []
    for e in events:
        p = e["file"] if os.path.isabs(e["file"]) else foley_path(e["file"])
        if p and os.path.exists(p) and 0.0 <= float(e["t"]) < total_dur:
            valid.append({**e, "abs": p})

    cmd = ["ffmpeg", "-y", "-v", "error"]
    filters = []
    mix_labels = []
    in_idx = 0

    if base_sfx_wav and os.path.exists(base_sfx_wav):
        cmd += ["-i", base_sfx_wav]
        filters.append(f"[0:a]aresample=48000,aformat=channel_layouts=stereo,volume={base_vol:.3f}[base]")
        mix_labels.append("[base]")
        in_idx = 1
    else:
        cmd += ["-f", "lavfi", "-t", f"{total_dur:.3f}", "-i", "anullsrc=r=48000:cl=stereo"]
        mix_labels.append("[0:a]")
        in_idx = 1

    for idx, e in enumerate(valid):
        ci = in_idx + idx
        cmd += ["-i", e["abs"]]
        off = float(e.get("offset", 0.0))
        dur = e.get("dur")
        vol = float(e.get("vol", 0.65))
        fi = float(e.get("fade_in", 0.01))
        fo = float(e.get("fade_out", 0.16))
        ms = int(round(max(0.0, float(e["t"])) * 1000.0))
        lbl = f"[f{idx}]"
        trim_part = f"atrim=start={off:.3f}:duration={float(dur):.3f}" if dur else f"atrim=start={off:.3f}"
        fade_part = f",afade=t=in:st=0:d={fi:.3f}"
        if dur and fo > 0:
            fade_part += f",afade=t=out:st={max(0.0, float(dur) - fo):.3f}:d={min(float(dur) * 0.45, fo):.3f}"
        filters.append(
            f"[{ci}:a]aresample=48000,aformat=channel_layouts=stereo,"
            f"{trim_part},asetpts=PTS-STARTPTS{fade_part},volume={vol:.3f},adelay={ms}|{ms}{lbl}"
        )
        mix_labels.append(lbl)

    filters.append(
        f"{''.join(mix_labels)}amix=inputs={len(mix_labels)}:duration=first:dropout_transition=0:normalize=0,"
        f"alimiter=limit=0.92:attack=3:release=40[out]"
    )
    cmd += ["-filter_complex", ";".join(filters), "-map", "[out]", "-c:a", "pcm_s16le", "-ar", "48000", "-ac", "2", out_wav]
    subprocess.run(cmd, check=True)
    return True
