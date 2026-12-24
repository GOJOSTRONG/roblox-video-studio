// Master pose keys. All times below are local integer 30 Hz frames.
// The same score drives the pose sampler, Foley, Blender notes and the timing sheets.
import fs from 'node:fs';
import {hua,out} from './score.mjs';
const ease={
  smooth:x=>x*x*(3-2*x),inQuad:x=>x*x,outCubic:x=>1-(1-x)**3,
  linear:x=>x,hold:()=>0
};
const moves=[];
let start=hua?3414:4620;
function add(name,keys){
 const poses=keys.map(([at,label,curve='smooth',sound=''])=>({at,label,curve,sound}));
 const length=poses.at(-1).at;
 moves.push({name,start,length,poses});
 start+=length;
}
const wind=[0,'Guard'],load=[3,'Load','inQuad'],release=[5,'Drive','outCubic'];
const hit=(f,name='Contact',sound='strike')=>[f,name,'hold',sound];
const through=f=>[f,'Follow through','outCubic'];
const recover=f=>[f,'Recovery'];
if(hua){
 add('Steel parry and orbit',[
   wind,[5,'Sink and read','inQuad'],[8,'Raise guard','outCubic'],hit(11,'Parry','steel'),
   [13,'Redirect','outCubic'],[17,'Unweight','inQuad'],[22,'Pass flank','linear','rush'],
   [28,'Land behind','outCubic'],[32,'Wind back','inQuad'],[35,'Pivot','outCubic'],
   hit(37,'Back cut','steel'),through(39),[43,'Check blade'],recover(51)]);
 add('Spinning pivot kick',[
   wind,[4,'Counterturn','inQuad'],[7,'Knee chamber','linear'],[10,'Spot target','outCubic'],
   hit(13,'Heel strike','heavy'),through(15),[18,'Retract'],recover(22)]);
 add('Vanish behind',[
   wind,load,[5,'Dash in','outCubic','rush'],[7,'Vanish','hold'],[10,'Reappear at back','smooth'],
   [13,'Load pivot','inQuad'],[15,'Snap','outCubic'],hit(16,'Back strike'),through(18),recover(23)]);
 add('Launcher and air chase',[
   wind,[5,'Deep coil','inQuad'],[8,'Rising drive','outCubic'],hit(10,'Launcher','heavy'),
   through(12),[16,'Compress to jump','inQuad'],[20,'Air chase','outCubic','rush'],
   [27,'Overtake'],[31,'Chamber overhead','inQuad'],[34,'Cut down','outCubic'],
   hit(36,'Downward strike'),[38,'Drive to floor','inQuad'],hit(44,'Ground slam','slam'),
   through(47),[51,'Landing compression'],[55,'Rebound','outCubic'],recover(59)]);
}else{
 for(const d of ['forward','left','right','back']){
   add('Dash '+d,[wind,[2,'Load against travel','inQuad'],[4,'Push off','outCubic','rush'],
     hit(7,'Brake','plant'),through(8),[10,'Absorb'],recover(12)]);
 }
 for(const [i,label] of ['Left jab','Right cross','Left hook','Heavy right'].entries()){
   const heavy=i===3;
   add('M1 '+(i+1)+' - '+label,[wind,load,release,hit(heavy?8:7,label,heavy?'heavy':'strike'),
    through(heavy?10:9),[heavy?12:11,'Retract'],recover(heavy?14:13)]);
 }
}
export const first=moves[0].start,last=moves.at(-1).start+moves.at(-1).length;
const seconds=n=>(n/30).toFixed(4);
const cols=['Move','Pose','Frame','Episode seconds','Move seconds','Ease to next','Sound'];
const rows=[],bake=[],sounds=[];
for(const {name,start,poses,length} of moves){
 for(const {at,label,curve,sound} of poses){
   rows.push([name,label,start+at,seconds(start+at),seconds(at),at===length?'end':curve,sound]);
   if(sound)sounds.push([start+at,sound]);
 }
 for(let i=0;i<length;i++){
   const key=poses.findLast(p=>p.at<=i);
   bake.push([name,start+i,seconds(start+i),seconds(i),key.label,key.curve]);
 }
}
bake.push([moves.at(-1).name,last,seconds(last),seconds(moves.at(-1).length),'Recovery','end']);
const write=(file,lines)=>fs.writeFileSync(out+'/'+file,lines.map(a=>a.join(',')).join('\n')+'\n');
write('Fight keys.csv',[cols,...rows]);
write('Fight samples.csv',[['Move','Frame','Episode seconds','Move seconds','From pose','Master curve'],...bake]);
fs.writeFileSync(out+'/cache/foley.json',JSON.stringify(sounds));
export function beat(f){
 const fc=Math.max(first,Math.min(last-1e-4,f));
 const index=Math.max(0,moves.findLastIndex(m=>m.start<=fc));
 const {name,start,length,poses}=moves[index],at=fc-start;
 const k=Math.max(0,Math.min(poses.length-2,poses.findLastIndex(p=>p.at<=at)));
 const a=poses[k],b=poses[k+1],span=b.at-a.at;
 // Hips move first. The chest and hands catch up before the contact pose.
 function phase(lag){
   const delay=Math.min(span*.52,lag);
   const x=Math.max(0,Math.min(1,(at-a.at-delay)/(span-delay)));
   return x===1?1:ease[a.curve](x);
 }
 const mix=(values,lag=0)=>{
   if(values.length!==poses.length)throw Error(name+' has '+poses.length+' poses, got '+values.length);
   const u=phase(lag);
   return values[k]+(values[k+1]-values[k])*u;
 };
 const held=a.curve==='hold';
 return {name,index,at,length,k,mix,phase,held,time:held?a.at:at,frame:held?start+a.at:fc};
}
