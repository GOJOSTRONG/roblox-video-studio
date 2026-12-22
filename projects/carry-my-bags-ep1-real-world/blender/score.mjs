// Seconds are editorial marks. Blender samples the first frame at or after each mark.
import fs from 'node:fs';
const times={
 '01A':0,'01B':6.6,'01C':10.3,'02A':12.9,'02B':19.45,'02C':22.6,'03A':26.1,'03B':29.4,
 '04A':32.1,'04B':35.6,'05A':40.1,'05B':45.1,'06A':49.9,'06B':51.85,'06B2':52.85,'06C':56.35,
 '07A':62.6,'07B':66.6,'07C':70.2,'08A':77.4,'08B':81.25,'09A':84.95,'09B':89.6,'09C':92.1,
 '10A':95,'10B':100.9,'10C':104.25,'11A':107.55,'11B':112,'11C':115.25,
 '12A':119.6,'12B':122.75,'12C':126.65,'12D':133.35,'13A':134,'13B':138.75,'13C':144.15,
 '13D':149.45,'14A':150,'14B':152.9,'15A':156.28,'15B':157,'15C':160.1,'15D':165.25};
export const duration=173.5;
export const shots=Object.entries(times).map(([id,start],i)=>({id,start,end:Object.values(times)[i+1]??duration,frame:Math.ceil(start*30-1e-5)}));
const sample={'01A':92,'02B':630,'04A':1058,'04B':1078,'06B':1569,'06B2':1594,'15B':4738};
for(const [i,shot] of shots.entries()){
  const end=shots[i+1]?.frame??Math.round(duration*30);
  shot.sample=sample[shot.id]??Math.floor((shot.frame+end)/2);
  if(shot.sample<shot.frame||shot.sample>=end)throw Error('Check board sample for '+shot.id);
}
export const frame=(id)=>shots.find(x=>x.id===id).frame;
const speech=JSON.parse(fs.readFileSync(new URL('../script-timed.json',import.meta.url),'utf8')).segments;
const marks=['01A','01B','02A','02B','03A','04A','05A','06A','06C','07A','07C','08A','09A','10A','11A','12A','12C','12D','13A',141.2,'13D','14A','15A','15B','15D'];
const stamp=i=>typeof marks[i]==='number'?marks[i]:(times[marks[i]]??duration);
export const script=speech.map((item,i)=>({...item,start:stamp(i),end:stamp(i+1)}));
if(script.length!==marks.length||shots.length!==44)throw Error('Script changed, reconcile edit.');
for(const r of script)if(r.silence&&Math.abs(r.end-r.start-r.silence)>.0001)throw Error(r.id);
const fmt=t=>new Date(Math.round(t*1000)).toISOString().slice(11,23).replace('.',',');
const subs=[];
for(const row of script.filter(r=>r.text)){
  const words=row.text.split(' '), n=Math.ceil(words.length/4);
  for(let i=0;i<n;i++){
    const t=j=>row.start+(row.end-row.start-row.pause)*j/n;
    subs.push([subs.length+1,fmt(t(i))+' --> '+fmt(t(i+1)),words.slice(Math.round(i*words.length/n),Math.round((i+1)*words.length/n)).join(' ')].join('\n'));
  }
}
fs.writeFileSync('Episode 1.srt',subs.join('\n\n')+'\n');
fs.writeFileSync('Timing.json',JSON.stringify({duration,shots,script},null,2));
