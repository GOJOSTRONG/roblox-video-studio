"""Render a local MP4 with the packed mix. Run inside Blender after opening the file."""
import argparse
from pathlib import Path
import shutil
import subprocess
import sys
import bpy

s=bpy.context.scene
p=argparse.ArgumentParser()
p.add_argument('--start',type=int,default=s.frame_start)
p.add_argument('--end',type=int,default=s.frame_end)
p.add_argument('--percent',type=int,default=100)
p.add_argument('--samples',type=int,default=s.cycles.samples)
p.add_argument('--output',type=Path,default=Path(bpy.data.filepath).with_suffix('.mp4'))
args=p.parse_args(sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else [])
if not (s.frame_start<=args.start<=args.end<=s.frame_end and 1<=args.percent<=100 and args.samples>=1):
    p.error('Check frame range, scale and sample count.')
if not shutil.which('ffmpeg'):
    p.error('FFmpeg is required on PATH.')
output=args.output.resolve()
if output.exists():
    p.error('Choose a new output path to keep the previous render.')
if output.suffix.lower()!='.mp4':
    p.error('Output should end in .mp4')
output.parent.mkdir(parents=True,exist_ok=True)
# Preserve completed PNGs between runs. Invalidate on file save or quality changes.
tag=f'{Path(bpy.data.filepath).stat().st_mtime_ns}_{args.percent}_{args.samples}'
work=output.parent/'cache'/tag
work.mkdir(parents=True,exist_ok=True)
audio=work/'sound.flac'
audio.write_bytes(bpy.data.sounds[0].packed_file.data)
s.render.resolution_percentage=args.percent
s.cycles.samples=args.samples
s.render.use_sequencer=False
s.render.image_settings.file_format='PNG'
for f in range(args.start,args.end+1):
    dest=work/f'{f:04d}.png'
    if dest.exists() and dest.stat().st_size>0:continue
    s.frame_set(f)
    temp=work/f'pending_{f:04d}.png'
    s.render.filepath=str(temp)
    bpy.ops.render.render(write_still=True)
    temp.replace(dest)
fps=s.render.fps
duration=(args.end-args.start+1)/fps
# Pad to the last complete video frame, including any tail shorter than one frame.
subprocess.run(['ffmpeg','-nostdin','-n','-loglevel','error','-framerate',str(fps),
                '-start_number',str(args.start),'-i',str(work/'%04d.png'),
                '-ss',str(args.start/fps),'-i',str(audio),'-t',str(duration),
                '-vf','pad=ceil(iw/2)*2:ceil(ih/2)*2','-af','apad',
                '-c:v','libx264','-crf','16','-pix_fmt','yuv420p','-c:a','aac',
                '-ar','48000','-b:a','192k','-movflags','+faststart',str(output)],check=True)
print('Movie saved',output)
