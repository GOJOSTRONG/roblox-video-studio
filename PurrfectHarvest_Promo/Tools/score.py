"""Original score 'Sprout & Purr'. Ten 3-second phrases at 80 bpm."""
from pathlib import Path
import wave
import numpy as np
root = Path("Assets/Audio")
rate=48000
n=30*rate
rng=np.random.default_rng(997)
score=np.zeros((n,2))
fx=np.zeros_like(score)
def put(bus,x,at,gain,pan=0):
    start=round(at*rate)
    length=min(n-start,len(x))
    if length<=0: return
    bus[start:start+length]+=x[:length,None]*gain*np.sqrt([1-pan,1+pan])
def note(at,midi,amp,kind,pan=0,d=1):
    t=np.arange(round(rate*d))/rate
    phase=2*np.pi*t*440*2**((midi-69)/12)
    if kind=='celesta':
        y=(np.sin(phase)+.36*np.sin(2.002*phase)*np.exp(-4*t)+.12*np.sin(3.985*phase)*np.exp(-6*t))*np.exp(-3.2*t)
    if kind=='piano':
        y=(np.sin(phase)+.42*np.sin(2.004*phase)+.23*np.sin(3.01*phase)*np.exp(-4*t)+.095*np.sin(4.01*phase))*np.exp(-2.6*t)
    if kind=='uke':
        y=sum(np.sin(phase*i)*np.exp(-t*i*1.3)/i for i in range(1,7))*np.exp(-4.5*t)
    if kind=='bass': y=(np.sin(phase)+.22*np.sin(phase*2))*np.exp(-2.9*t)
    if kind=='pad': y=(np.sin(phase*.998)+np.sin(phase*1.002))*.5*np.sin(np.pi*t/d)**1.5
    env=np.minimum(1,t*180)*np.minimum(1,(d-t)*30)
    put(score,y*env,at,amp,pan)
harmony=[[50,57,62,66,69],[43,55,59,62,66],[47,54,59,62,66],[45,52,57,61,64],
         [43,50,55,59,62],[42,54,57,62,66],[40,52,55,59,62],[45,52,57,62,64],
         [43,55,59,62,69],[38,50,57,62,66]]
tune=[[74,0,0,0,81,78,76,0],[79,78,74,0,71,74,76,0],[78,0,81,83,85,0,81,78],
      [76,0,73,76,81,0,76,0],[71,74,79,0,78,76,74,0],[69,74,78,0,76,74,69,0],
      [71,0,74,76,79,0,78,0],[76,81,83,81,76,74,73,0],[79,0,83,0,86,85,81,0],[78,76,74,0,0,0,0,0]]
for bar,(ch,mel) in enumerate(zip(harmony,tune)):
    pos=bar*3
    for j,m in enumerate(ch[1:]):
        note(pos,m,.042,'pad',-.4+j*.25,3.5)
    for j,m in enumerate(mel):
        if m:
            at=pos+j*.375+(.016 if j%2 else 0)
            note(at,m,.093 if j%2 else .12,'piano',.16,1.4)
            note(at+.01,m+12,.045 if j%2 else .065,'celesta',-.13,1.85)
    for j in range(4 if bar!=9 else 2):
        at=pos+.75*j
        if j%2==0: note(at,ch[0],.14,'bass',0,1.28)
        if bar in (0,8): continue
        for k,m in enumerate(ch[1:]):
            note(at+.012*k,m,.059 if j%2 else .04,'uke',-.3,.85)
            if bar in (2,3,4,7): note(at+.409+.009*(3-k),m,.025,'uke',.4,.51)
        t=np.arange(7200)/rate
        put(score,np.sin(2*np.pi*(64*t+1.9*(1-np.exp(-38*t))))*np.exp(-23*t),at,.085)
        noise=np.diff(rng.normal(size=len(t)+1))
        put(score,noise*np.exp(-41*t)*np.minimum(t*300,1),at+.38,.013,.26)
for j in range(7):
    note(27.76+.068*j,[62,66,69,74,78,81,86][j],.08,'celesta',-.55+j*.16,2)
for offset,gain in [(.105,.1),(.219,.072),(.375,.05)]:
    i=int(rate*offset)
    score[i:]+=score[:-i,::-1]*gain
def sound(key,at,gain,pan=0):
    with wave.open(str(root/(key+".wav"))) as w:
        x=np.frombuffer(w.readframes(w.getnframes()),dtype="<i2")/32768
        y=np.interp(np.arange(0,len(x),w.getframerate()/rate),np.arange(len(x)),x)
        put(fx,y/max(.001,np.max(np.abs(y))),at,gain,pan)
sound("EggWobble",0,.28)
for i,t in enumerate([.21,.69,1.11]):sound("EggCrack_"+str(i+1),t,.28)
sound("HatchShatterBoom",1.31,.17)
sound("HatchTextShine",1.38,.19)
sound("CatMeow_Kitten",1.78,.37)
for at in [6.36,7.48,9.69,12.75,14.22,18.45,19.45,20.45,21,21.6,22.2,22.8,23.4,27.12]:
    sound("HatchTextShine",at,.088 if at<21 else .135)
sound("CatMeow_Adult",15.22,.2)
sound("CatPurr_Soft",17.75,.28)
sound("CatMeow_Mystic",24.14,.18)
sound("CatMeow_Kitten",28.38,.27)
fade=np.clip(np.arange(n)[::-1]/(rate*1.05),0,1)[:,None]
for title,buf in [('Sprout_and_Purr',score),('GameCues',fx),('TrailerMix',score+fx)]:
    y=np.tanh(1.5*buf)*fade*.93
    with wave.open(str(root/(title+'.wav')),'wb') as w:
        w.setparams((2,2,rate,n,'NONE','NONE'))
        w.writeframes(np.round(y*32767).astype('<i2').tobytes())
    print(title,round(20*np.log10(np.max(np.abs(y))),2),'dB peak')
