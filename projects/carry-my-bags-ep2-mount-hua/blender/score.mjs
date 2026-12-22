import fs from 'node:fs';
import {fileURLToPath} from 'node:url';
process.chdir(fileURLToPath(new URL('.',import.meta.url)));
export const ep=Number(process.argv[2]);
if(![2,3].includes(ep))throw Error('Choose episode 2 or 3');
export const hua=ep===2,source='../../carry-my-bags-ep'+(ep-1),out=hua?'.':'../../carry-my-bags-ep3-red-gate/blender';
fs.mkdirSync(out+'/cache',{recursive:true});
fs.mkdirSync('cache',{recursive:true});
const raw=JSON.parse(fs.readFileSync((hua?'..':source)+'/script-timed.json','utf8').replace(/^\uFEFF/,''));
const marks=hua?[0,5,15,23,33,43,47.45,48,55,63,74,83,92,101,111,119,126,133.35,134,144,154,158.45,159,171]:
[0,5,10,15,21,27,36,42,48,53,60,66,73,79,84,91,97,103,110,115,120,125,131,137,140.38,141,145,154,157.4,158,166,172,177];
const script=raw.segments.map((s,i)=>({...s,start:marks[i],end:marks[i+1]}));
const duration=marks.at(-1),drops={};
for(const row of script)if(row.silence){
 if(Math.abs(row.end-row.start-row.silence)>1e-5)throw Error(row.id);
 drops[row.id.slice(5)]=[row.start,row.end];
}
const boundaries=hua?[0,5,15,23,33,43,55,63,74,83,92,101,111,126,144,154,171]:
 [0,10,21,36,48,60,73,84,97,110,120,131,137,145,154,166,177];
const scenes=boundaries.slice(0,-1).map((start,i)=>({scene:i+1,start,end:boundaries[i+1]}));
export const score={ep,duration,drops,script,scenes,shots:[]};
export const legacy=hua?{duration,drops:{...drops,wake:drops.return},keywords:{locked:27,caught:48,split:71.8,logout:147},
scenes:[...scenes.slice(0,4).map((s,i)=>({...s,scene:i+3})),{scene:7,start:33,end:55},...scenes.slice(6,10).map((s,i)=>({...s,scene:i+8})),{scene:11,start:92,end:101},...scenes.slice(11,14),{scene:15,start:144,end:158.45},{scene:16,start:158.45,end:171}],
segments:Object.entries({e1_s04_liu:11,e1_s07_tom2:46.42,e1_s13_gasp:119,e1_s15_nod:148.5}).map(([id,start])=>({id,start,end:start+4}))}:
{duration,drops,segments:script,scenes,keywords:{crimson:12,goblin:28,cracked:53,snapped:103,crown:151.12}};
const labels=hua?[
[0,1.2],[5,8.3,9.75,12.9],[15,17.5,19.16,21.4],[23,25,28.5],[33,37.4,40.4],[43,47.45,48,49.8],[55,58.84],
[63,66,68.6,70.15,71.8],[74,76,78.05,80.1],[83,87.32,90.02],[92,95,99.02],[101,105.5,108],
[111,112,113.8,115.5,117,119,121.2],[126,131.7,133.35,134,134.85,136.1,139],[144,146.45,148.5],[154,158.45,159,165]]:
[[0,5],[10,14.6],[21,28.8,32.7],[36,39,42,45],[48,51,53,54.6,57],[60,63,66,69.5],[73,76,79],[84,87.6,91,94],[97,101,103,104.4,107],[110,115],[120,125],[131,134],[137,140.38,141,142.6],[145,147.34,149.86,151.12,152.3],[154,157.4,158,159.3,162.2],[166,169,172]];
for(const [i,list] of labels.entries())for(const [j,t] of list.entries())score.shots.push({id:String(i+1).padStart(2,'0')+String.fromCharCode(65+j),frame:Math.ceil(t*30-1e-6),start:t});
for(const [i,s] of score.shots.entries()){
 s.end=score.shots[i+1]?.start??duration;
 s.sample=Math.floor((s.frame+Math.ceil(s.end*30-1e-6))/2);
 if(hua&&s.id==='16C')s.sample=4805;
}
const fmt=x=>new Date(Math.round(x*1000)).toISOString().slice(11,23).replace('.',',');
const sub=[];
for(const s of script.filter(s=>s.text)){
 const w=s.text.split(' '),n=Math.ceil(w.length/5);
 for(let j=0;j<n;j++){
   const f=k=>fmt(s.start+(s.end-s.start-s.pause)*k/n);
   sub.push([sub.length+1,f(j)+' --> '+f(j+1),w.slice(Math.round(j*w.length/n),Math.round((j+1)*w.length/n)).join(' ')].join('\n'))
 }
}
fs.writeFileSync(out+'/Episode '+ep+'.srt',sub.join('\n\n')+'\n');
fs.writeFileSync(out+'/Timing.json',JSON.stringify(score,null,2));
