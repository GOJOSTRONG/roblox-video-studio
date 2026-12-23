"""Local sound design. No dialogue substitution. The script marks drive the three silent intervals."""
from pathlib import Path
import sys
import numpy as np, subprocess, json, os, functools
ep=int(sys.argv[1])
os.chdir(Path(__file__).parent if ep==2 else Path(__file__).parent/'../../carry-my-bags-ep3-red-gate/blender')
score=json.loads(Path('Timing.json').read_text())
R=48000
def sample(t):return round(t*R)
audio=np.zeros((sample(score['duration']),2),'f')
@functools.lru_cache(None)
def read(name):
    group='bgm' if name.startswith('@') else 'sfx'
    file=Path(f'../../carry-my-bags-ep{ep-1}/assets')/group/(name.lstrip('@')+'.mp3')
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
if ep==2:
    music=[('soft_synth',0,8),('lonely_piano',5,33),('bamboo_flute',32,56),('soft_synth',53,75),('uneasy_strings',74,95),('war_drums',85,135),('epic_heroic',134,157),('soft_synth',154,171)]
    cues={'alley_rain':[0,66,159],'portal_hum':[1,26,56,154],'morning_birds':[7,75,144],'mock_laugh':[20,75],'error':[27,28.4],'gravel_crunch':[34,35,36,77,103,122],'electric_spark':[41,42,56,80.4,94,114,115,146,162],'bag_thud':[18,48,72,94,113,136.1],'war_horn':[83,99,121],'fire_roar':[87,98,130],'whoosh-cinematic':[1.2,32,47,83,102,117,133,154],'whoosh-short':[17.6,40.7,64,65,67,71.6,80,93.8,111,113,114,115,116,117,128,133,136],'impact-bass-2':[18,48,71.8,94,117,134,136.1],'rock_crack':[41,71.8,94],'metal_shatter':[134.12],'arrow_whoosh':[95,95.4,96.1],'ping':[5,48,57,80.4,147,160],'city_sirens':[165]}
else:
    music=[('soft_synth',0,11),('uneasy_strings',9,38),('war_drums',35,72),('uneasy_strings',70,88),('war_drums',84,111),('lonely_piano',109,120),('soft_synth',120,137),('uneasy_strings',136,141),('epic_heroic',141,176.9)]
    cues={'portal_hum':[1,10,79],'error':[12,16,79],'monster_roar':[27,46,68,97,116,154],'fire_roar':[23,33,84,109,159],'arrow_whoosh':[40,40.23,41],'impact-bass-2':[12,29,53,77,103,105,141,151.12,158,161],'metal_shatter':[53.1,103,151.12,158.1],'rock_crack':[53,105,141,161],'heavy_breathing':[94,111,115],'heartbeat':[110,138,156],'bag_thud':[43,52.9,76.4,97,103,105,141,151.12,158,163],'whoosh-short':[38,42,52.7,60.5,61,62.1,63,64,65.1,67,68,69,70,76,85,86,87,88,90,91,93,95,102.6,139.9,145,147,149,150.8,157],'electric_spark':[44,53,61,62,63,64,66,68,70,86,87,88,89,91,93,103,126,141,151,158],'alley_rain':[120,127,133],'city_sirens':[131],'whoosh-cinematic':[10,35,52,103,136,140.2,145,150.8,157.1],'ping':[125,148,163.8,173]}
for n,a,b in music:cue('@'+n,a,b-a,.18,0,1)
for k,times in cues.items():
    for i,t in enumerate(times):
        bed=k in ['alley_rain','portal_hum','fire_roar','city_sirens','heavy_breathing']
        cue(k,t,4.3 if bed else 2.1 if k in ['monster_roar','war_horn','impact-bass-2'] else .8,.13 if bed else .67 if k in ['impact-bass-2','bag_thud'] else .31,rate=1+(i%4)*.036,pan=.19*(-1)**i)


# Time the transients to the same Blender contact frames as the actors.
impacts={'steel':('electric_spark',.42), 'rush':('whoosh-short',.24),
         'plant':('bag_thud',.21),'strike':('bag_thud',.46),
         'heavy':('impact-bass-2',.55),'slam':('rock_crack',.61)}
for j,(f,event) in enumerate(json.loads(Path('cache/foley.json').read_text())):
    name,gain=impacts[event]
    cue(name,f/30,.38 if event!='slam' else .8,gain,rate=1.07+(j%3)*.093,pan=.17*(-1)**j)
    if event in ('heavy','slam','steel','strike'):
        cue('whoosh-short', (f-4)/30,.19,.18,rate=1.64,fade=.04)
    if event=='slam':cue('impact-bass-2',f/30,.86,.58)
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
