"""Local sound design. No dialogue substitution. The script marks drive the three silent intervals."""
from pathlib import Path
import numpy as np, subprocess, json, os, functools
os.chdir(Path(__file__).parent)
score=json.loads(Path('Timing.json').read_text())
R=48000
def sample(t):return round(t*R)
audio=np.zeros((sample(score['duration']),2),'f')
@functools.lru_cache(None)
def read(name):
    group='bgm' if name.startswith('@') else 'sfx'
    file=Path('../../carry-my-bags-ep1/assets')/group/(name.lstrip('@')+'.mp3')
    buf=subprocess.check_output(['ffmpeg','-v','error','-i',str(file),'-f','f32le','-ar',str(R),'-ac','2','-'])
    return np.frombuffer(buf,dtype='f').reshape((-1,2))
def cue(name,start,length=1,gain=.6,offset=0,fade=.12,rate=1,pan=0):
    src=read(name)
    count=min(sample(length),len(audio)-sample(start))
    idx=(sample(offset)+np.arange(count)*rate).astype(int)%len(src)
    snd=src[idx].copy()
    snd*=gain/max(.02,np.abs(snd).max())
    snd*=np.minimum(1,np.minimum(np.arange(count)/sample(min(.008 if not name.startswith('@') else 1,length*.2)),np.arange(count)[::-1]/sample(fade)))[:,None]
    audio[sample(start):sample(start)+count]+=snd*[1-max(0,pan),1+min(0,pan)]
for n,a,b in [('soft_synth',0,15),('uneasy_strings',12,32.1),('lonely_piano',31.5,49.9),('uneasy_strings',49,78),('lonely_piano',76.8,87),('uneasy_strings',85,108),('lonely_piano',107,129),('soft_synth',125,133.35),('bamboo_flute',134,149.45),('soft_synth',150,156.28),('epic_heroic',157,173.5)]:
    cue('@'+n,a,b-a,.21,0,1.2)
for a,b in [(0,12.9),(32.1,40),(49.9,62.6),(107.55,126.65),(150,156.28)]:cue('alley_rain',a,b-a,.105,0,.42)
for name,at,d,g in [('portal_hum',3,9,.23),('campfire',62.6,14,.14),('mock_laugh',54.5,1.5,.22),('mock_laugh',93.1,1.4,.3),('heartbeat',122.8,3.6,.21),('riser',129,4.29,.27),('portal_hum',136,12,.12),('heavy_breathing',139,4,.12)]:
    cue(name,at,d,g)
for at in [1.8,10.9,15.6,23.3,41.6,77.94,81.82,119.9,140.1,151.2,163.62]:cue('ping',at,.73,.34,.31,rate=.78 if at==81.82 else 1)
for at in [20.97,89.2,93.62,127.42,162.35]:cue('electric_spark',at,.43,.37)
for at in [22.8,101.68,128.7]:cue('error',at,.61,.31)
for at in [51.82,88.94,95.85,127.06,154.03]:cue('whoosh-short',at,.56,.52,.105)
for at in [52.17,89.52,127.31]:cue('bag_thud',at,.81,.78,.01)
for at in [33.3,34.34,35.29,71.14,71.49,90.22,91.37,96.29,96.45,96.7,151.22,153.75]:cue('ping',at,.27,.17,.31,.08,1.35)
for at in [56.7+i*.59 for i in range(10)]+[115.98,117.06,118.14]:cue('mud_splash',at,.36,.21)
cue('lid_slam',127.3,.46,.73,.095)
cue('glitch-2',128.6,.7,.44)
cue('glitch-1',161.51,.6,.36)
cue('metal_shatter',162.36,.75,.58,.105)
for at in [52.17,127.31,157,162.36]:cue('impact-bass-2',at,1.35,.68,.02)
for row in score['script']:
    if 'silence' in row:
        a,b=map(sample,(row['start'],row['end']))
        audio[a:b]=0
        audio[a-480:a]*=np.linspace(1,0,480)[:,None]
        audio[b:b+480]*=np.linspace(0,1,480)[:,None]
# Cut silence after the mastering filter, including its resampler tail.
master=subprocess.check_output(['ffmpeg','-v','error','-f','f32le','-ar','48000','-ac','2','-i','pipe:0','-af','loudnorm=I=-14:LRA=11:TP=-1.8,aresample=48000','-f','s16le','-'],input=audio.tobytes())
pcm=np.frombuffer(master,'<i2').copy().reshape(-1,2)
for row in score['script']:
    if 'silence' in row:pcm[sample(row['start']):sample(row['end'])]=0
subprocess.run(['ffmpeg','-y','-v','error','-f','s16le','-ar','48000','-ac','2','-i','pipe:0','-c:a','flac','Review.flac'],input=pcm.tobytes(),check=True)
