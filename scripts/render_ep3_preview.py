"""Render 1/N shard of the 8-clip Part 3 v2 Action & Qi VFX Highlight Preview (~30.4s @ 60fps)."""
import argparse, os, shutil, subprocess, sys
from pathlib import Path
import bpy

# 8 showcase clips covering EVERY critical user-flagged overhaul beat in continuous 60fps motion!
PREVIEW_CLIPS = [
    ("bow_and_vault",  38.90,  46.00),  # 7.1s: Sideways recurve bow V-draw + flaming arrows + Briggs rubble vault wrist hit!
    ("shield_split",   51.80,  55.20),  # 3.4s: Unobstructed cleaver slam splitting braced tower shield + Tank tumble!
    ("shin_flurry",    62.90,  66.00),  # 3.1s: Low shin-level X-slashes with golden crescent smears & sparks!
    ("snap_pillar",   101.90, 105.50),  # 3.6s: Horizontal sweep -> mid-frame blade snap + crushed pauldron + pillar slam!
    ("palm_qi",       125.80, 129.40),  # 3.6s: Golden helical Mount Hua Palm Qi vortex bathing Gary's face!
    ("cyan_catch",    140.40, 142.30),  # 1.9s: 620ms silence -> blinding Cyan Flash streak + 1.0x barehanded catch!
    ("plum_slide_qi", 148.90, 151.10),  # 2.2s: Crimson-gold Plum-Blossom crown kick + 40 swirling petals + crown bounce!
    ("low_qi_finale", 154.60, 160.10),  # 5.5s: True low slide under cleaver + Qi blitz + exit-wound golden Qi beam + sunrise!
]


def build_frame_list(fps):
    frames = []
    for _, a, b in PREVIEW_CLIPS:
        f0 = int(round(a * fps))
        f1 = int(round(b * fps))
        frames.extend(range(f0, f1))
    return frames


def main():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    ap = argparse.ArgumentParser()
    ap.add_argument("--shard", required=True, help="k/N e.g. 0/32")
    ap.add_argument("--percent", type=int, default=70)
    ap.add_argument("--samples", type=int, default=10)
    ap.add_argument("--out", required=True)
    args = ap.parse_args(argv)

    k, n = [int(x) for x in args.shard.split("/")]
    s = bpy.context.scene
    fps = int(s.render.fps)
    all_frames = build_frame_list(fps)
    total = len(all_frames)
    lo = (total * k) // n
    hi = (total * (k + 1)) // n
    my_frames = all_frames[lo:hi]
    print(f"[PreviewShard {k}/{n}] Rendering {len(my_frames)}/{total} frames (idx {lo}..{hi-1}) @ {fps}fps {args.percent}% {args.samples}spp", flush=True)

    s.render.resolution_percentage = args.percent
    s.cycles.samples = args.samples
    s.cycles.use_denoising = True
    s.cycles.use_adaptive_sampling = True
    s.cycles.adaptive_threshold = 0.038
    s.render.use_persistent_data = True
    s.render.image_settings.file_format = "PNG"

    out_mp4 = Path(args.out).resolve()
    out_mp4.parent.mkdir(parents=True, exist_ok=True)
    tmp = out_mp4.parent / f"_prev_tmp_{k}"
    if tmp.exists():
        shutil.rmtree(tmp)
    tmp.mkdir(parents=True, exist_ok=True)

    for idx, fnum in enumerate(my_frames):
        s.frame_set(fnum)
        s.render.filepath = str(tmp / f"f_{idx:05d}.png")
        bpy.ops.render.render(write_still=True)
        if idx % 20 == 0 or idx == len(my_frames) - 1:
            print(f"[PreviewShard {k}/{n}] {idx+1}/{len(my_frames)} (scene f={fnum})", flush=True)

    subprocess.run([
        "ffmpeg", "-y", "-loglevel", "error",
        "-framerate", str(fps),
        "-i", str(tmp / "f_%05d.png"),
        "-vf", "scale=1080:1920:flags=lanczos",
        "-r", str(fps), "-vsync", "cfr",
        "-c:v", "libx264", "-crf", "14", "-preset", "medium", "-pix_fmt", "yuv420p",
        "-movflags", "+faststart",
        str(out_mp4),
    ], check=True)
    shutil.rmtree(tmp, ignore_errors=True)
    print(f"[PreviewShard {k}/{n}] Saved {out_mp4} ({out_mp4.stat().st_size / 1e6:.2f} MB)", flush=True)


if __name__ == "__main__":
    main()
