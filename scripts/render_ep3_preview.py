"""Render 1/N shard of the 5-clip REAL Episode 3 Cycles highlight preview (~18.2s @ 60fps)."""
import argparse, os, shutil, subprocess, sys
from pathlib import Path
import bpy

# 5 showcase clips proving speaker lip-sync, real shield split, real catch, real M1 combo & payback!
PREVIEW_CLIPS = [
    ("briggs_quote", 4.80,   9.00),    # 4.2s: "Briggs smirked. 'Easy gold...'" (speaker lip-sync!)
    ("shield_split", 52.00,  54.80),   # 2.8s: Real cleaver splitting Tank's tower shield over molten rifts
    ("the_catch",    140.20, 142.40),  # 2.2s: 620ms silence -> barehanded catch + cyan rings + B&W flash
    ("m1_combo",     154.00, 158.40),  # 4.4s: Real 4-dash cyan trails + leaping M1 chest-core combo + Qi palm
    ("gary_payback", 171.80, 176.40),  # 4.6s: "Gary looked down and smirked. 'Carry my bags...'"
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
    ap.add_argument("--shard", required=True, help="k/N e.g. 0/16")
    ap.add_argument("--percent", type=int, default=100)
    ap.add_argument("--samples", type=int, default=12)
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
    s.cycles.adaptive_threshold = 0.03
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
