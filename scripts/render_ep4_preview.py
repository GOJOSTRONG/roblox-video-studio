"""Render 1/N shard of the 8-clip Episode 4 Highlight Preview (~30.0s @ 60fps, dynamically synced to Timing.json!)."""
import argparse, json, os, shutil, subprocess, sys
from pathlib import Path
import bpy


def build_ep4_preview_clips(timing_path):
    timing = json.loads(Path(timing_path).read_text(encoding="utf-8"))
    seg = {s["id"]: s for s in timing["script"]}
    drops = timing["drops"]
    dur_total = float(timing["duration"])
    c = lambda t: max(0.0, min(dur_total, round(float(t), 2)))
    return [
        # 1. Sunlit Guild doors swing open + humbled Briggs carrying Gary's 80kg pack (4.0s)
        ("doors_pack_walkin",   c(seg["e4_s01_doors"]["start"] + 1.2), c(seg["e4_s01_pack"]["start"] + 2.8)),
        # 2. Palm on sapphire glass + RANK E / 12 readout + Clue #2 gold crack (3.6s)
        ("retest_e12_crack",    c(seg["e4_s05_e12"]["start"] + 0.4),   c(seg["e4_s05_e12"]["end"])),
        # 3. 0.65s Silence Drop -> Awakening Crystal EXPLODES -> spinning 5-petal gold seal (4.2s)
        ("crystal_shatter_seal",c(drops["crystal"][0]),                c(drops["crystal"][1] + 3.55)),
        # 4. Exchange 1: Lightning thrust -> Cyan Flash -> Two-Finger Spear Catch + Gold Qi Surge (4.2s)
        ("two_finger_catch",    c(seg["e4_s09_catch"]["start"] - 0.3), c(seg["e4_s09_surge"]["start"] + 1.2)),
        # 5. Exchange 2: Cyclone sweep shears rail + Blade-Vault backflip over Kael's crown (3.8s)
        ("halberd_vault_flip",  c(seg["e4_s10_sweep"]["end"] - 1.2),   c(seg["e4_s10_vault"]["start"] + 2.6)),
        # 6. Exchange 3: 0.55s Silence -> Helical Golden Palm Counter + Halberd Shatter & Kael Skid (4.4s)
        ("storm_vs_palm_qi",    c(drops["counter"][0]),                c(seg["e4_s12_shatter"]["start"] + 1.8)),
        # 7. Chairman on upper balcony closing matching 5-petal Mount Hua dossier (2.8s)
        ("chairman_balcony",    c(seg["e4_s14_heir"]["start"] + 0.4),  c(seg["e4_s14_heir"]["start"] + 3.2)),
        # 8. Midnight 00:00 capsule -> Master Tom hologram warning + Gary golden eye cliffhanger (3.4s)
        ("midnight_tom_warning",c(seg["e4_s16_tom"]["end"] - 3.4),     c(seg["e4_s16_tom"]["end"])),
    ]


def build_frame_list(clips, fps):
    frames = []
    for _, a, b in clips:
        f0 = int(round(a * fps))
        f1 = int(round(b * fps))
        frames.extend(range(f0, f1))
    return frames


def main():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    ap = argparse.ArgumentParser()
    ap.add_argument("--shard", required=True, help="k/N e.g. 0/32")
    ap.add_argument("--timing", required=True, help="Path to projects/.../blender/Timing.json")
    ap.add_argument("--percent", type=int, default=70)
    ap.add_argument("--samples", type=int, default=10)
    ap.add_argument("--out", required=True)
    args = ap.parse_args(argv)

    k, n = [int(x) for x in args.shard.split("/")]
    s = bpy.context.scene
    fps = int(s.render.fps)
    clips = build_ep4_preview_clips(args.timing)
    all_frames = build_frame_list(clips, fps)
    total = len(all_frames)
    lo = (total * k) // n
    hi = (total * (k + 1)) // n
    my_frames = all_frames[lo:hi]
    print(f"[Ep4PreviewShard {k}/{n}] Rendering {len(my_frames)}/{total} frames (idx {lo}..{hi-1}) @ {fps}fps {args.percent}% {args.samples}spp", flush=True)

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
        s.frame_set(min(s.frame_end, max(0, fnum)))
        s.render.filepath = str(tmp / f"f_{idx:05d}.png")
        bpy.ops.render.render(write_still=True)
        if idx % 20 == 0 or idx == len(my_frames) - 1:
            print(f"[Ep4PreviewShard {k}/{n}] {idx+1}/{len(my_frames)} (scene f={fnum})", flush=True)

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
    print(f"[Ep4PreviewShard {k}/{n}] Saved {out_mp4} ({out_mp4.stat().st_size / 1e6:.2f} MB)", flush=True)


if __name__ == "__main__":
    main()
