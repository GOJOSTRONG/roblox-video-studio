import * as T from 'three';
import fs from 'node:fs';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
export const scene=new T.Scene(), camera=new T.PerspectiveCamera(54,9/16,.04,200);
export const sets={},props={},cast={},ref={};
const base='../../carry-my-bags/assets/', ep1='../../carry-my-bags-ep1/assets/';
globalThis.self=globalThis;
T.TextureLoader.prototype.load=function(url,done){const t=new T.Texture();if(done)queueMicrotask(()=>done(t));return t};
async function glb(name){
 const url='models/'+name+'.glb';
 const path=['hero_mount_hua','master_tom','mount_hua_sword'].includes(name)?ep1:base;
 const b=fs.readFileSync(path+url);
 return (await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.length),'')).scene;
}
export const pi=Math.PI,V=(...x)=>new T.Vector3(...x);
export function put(parent,o,name,x=0,y=0,z=0){o.name=name;o.position.set(x,y,z);parent.add(o);return o}
export const group=(p,n,...xyz)=>put(p,new T.Group(),n,...xyz);
function set(n){return sets[n]=group(scene,n)}
function prop(n,...pos){return props[n]=group(scene,n,...pos)}
export function mat(n,c,metal=.08,rough=.54,light=0,opacity=1){
 const m=new T.MeshStandardMaterial({color:c,metalness:metal,roughness:rough,emissive:light?c:0,emissiveIntensity:light,opacity});
 m.name=n;return m;
}
function pbr(n,r=2){
 const m=mat(n,0xffffff);
 for(const [key,suf] of [['map','col'],['normalMap','nrm'],['roughnessMap','rgh']]){
   const tex=m[key]=new T.Texture();tex.name='textures/pbr/'+n+'_'+suf+'.png';tex.repeat.set(r,r);
 }
 return m;
}
const steel=mat('Gunmetal',0x364359,.58,.32),ink=mat('Ink',0x111b30),brass=mat('Brushed gold',0xd49641,.65,.32),silver=mat('Nickel',0xb6cedd,.62,.24),stone=mat('Marble',0xc4d1da),paper=mat('Rice paper',0xffebcb),copper=mat('Copper',0xda7732,.5),red=mat('Lacquer',0x8e1530),cloth=mat('Wine silk',0xbc1830,.23,.36),glass=mat('Prism',0x5edcfe,.3,.12,.14,.27),leather=mat('Saddle',0x5d2c22),wood=pbr('noble_wood'),tile=pbr('office_tile',9),brick=pbr('alley_brick',5),street=pbr('city_asphalt',7);
const cyan=mat('Ion',0x3cdfff,.08,.24,1.65),gold=mat('Qi',0xffb127,.08,.32,2.12),green=mat('Pass',0x43ffd6,.1,.4,1.45),white=mat('Light',0xc8f5ff,0,.5,1.2),alarm=mat('Alarm',0xff1237,.06,.29,2.4),dull=mat('Dim',0xb0c9e0,.18,.43,.42);
const mesh=(p,g,m,n,...xyz)=>put(p,new T.Mesh(g,m),n,...xyz);
export function box(p,m,n,x,y,z,w,h,d,rz=0){const o=mesh(p,new T.BoxGeometry(w,h,d),m,n,x,y,z);o.rotation.z=rz;return o}
function cyl(p,m,n,x,y,z,r,h,s=24,rt=r){return mesh(p,new T.CylinderGeometry(rt,r,h,s),m,n,x,y,z)}
function bead(p,m,n,x,y,z,r){return mesh(p,new T.SphereGeometry(r,12,8),m,n,x,y,z)}
function ring(p,m,n,x,y,z,r,d){return mesh(p,new T.TorusGeometry(r,d,6,48),m,n,x,y,z)}
function txt(p,m,label,x,y,z,height,width){
 const o=group(p,'Type '+label,x,y,z);o.userData.typeLine={label,height,width,color:m.color.toArray(),power:m.emissiveIntensity};return o
}
function panel(p,n,x,y,z,w,h,m,title,sub=''){
 const g=group(p,n,x,y,z);
 box(g,ink,'Backing',0,0,0,w,h,.054);
 box(g,m,'Signal',-w*.475,0,.034,.026,h*.88,.023);
 for(const k of [-1,1])box(g,m,'Rule',0,k*h*.46,.034,w*.98,.013,.008);
 txt(g,m,title,0,sub?h*.13:0,.043,h*(sub?.43:.49),w*.88);
 if(sub)txt(g,dull,sub,0,-h*.235,.045,h*.208,w*.84);
 return g
}
function particles(p,name,count,x,y,z,col,size){
 const o=group(p,name);o.userData.dust={area:{x,y,z},count,color:new T.Color(col).toArray(),size};return o
}
function crate(p,n,x,y,z,s=1){
 const g=group(p,n,x,y,z);g.scale.setScalar(s);
 box(g,wood,'Case',0,0,0,2.15,1.4,1.45);
 for(const a of [-1,1]){
  box(g,steel,'Rim',0,a*.65,0,2.26,.15,1.54);
  box(g,steel,'Bracing',a*.83,0,0,.16,1.4,1.55);
  for(const b of [-1,1])box(g,brass,'Rivet',a*.83,b*.58,.795,.09,.09,.04);
 }
 box(g,silver,'Clasp',0,.14,.75,.34,.23,.06);
 return g
}
function hang(p,x,y,z){
 const g=group(p,'Paper lantern',x,y,z);
 cyl(g,steel,'Chain',0,.88,0,.025,.84);
 cyl(g,mat('Lantern silk',0xff7735,.1,.45,.91),'Lantern',0,0,0,.36,.82,10);
 for(let i=-2;i<=2;i++)cyl(g,brass,'Band',0,i*.21,0,.365,Math.abs(i)===2?.09:.016,10);
 cyl(g,red,'Tassel',0,-.64,0,.04,.39);
}
function fx(p,kind,x,y,z,geometry,c){
 const m=mat(kind,c);m.userData.shader=kind;
 return mesh(p,geometry,m,kind,x,y,z)
}
function blossom(p,x,y,z,r){
 const g=group(p,'Plum crest',x,y,z);
 for(let i=0;i<5;i++){
   const a=2*pi*i/5;
   const petal=bead(g,cloth,'Plum petal '+i,Math.sin(a)*r*.58,Math.cos(a)*r*.58,0,r*.45);
   petal.scale.set(.81,1,.099);petal.rotation.z=-a;
   box(g,brass,'Filament',Math.sin(a)*r*.39,Math.cos(a)*r*.39,r*.05,.012,r*.45,.007,-a);
 }
 bead(g,gold,'Pollen',0,0,.011,r*.14).scale.z=.32;
 return g
}
for(const [name,file] of Object.entries({Gary:'hero_hunter',Briggs:'hunter_leader',Boss:'employer_boss',Hunter:'hunter_bully',Scout:'hunter_bully',Guard:'hunter_leader',Hua:'hero_mount_hua',Tom:'master_tom',Beast:'towering_monster'})){
 const root=await glb(file);scene.add(root);root.name=name;
 const c=cast[name]={root,face:'hero_stoic'};
 root.traverse(o=>{
   for(const [key,suffix] of Object.entries({torso:'Torso',head:'Head',faceMesh:'HeadMesh',L:'Arm_L',R:'Arm_R',l:'Leg_L',r:'Leg_R',hand:'HandSocket_R',left:'HandSocket_L',hair:'Hair',strap:'LooseStrapPivot',sash:'SashPivot',jaw:'Jaw'}))if(o.name.endsWith('_'+suffix))c[key]=o;
   if(o.name.endsWith('_Hair'))o.position.y+=.083;
 });
 // Earth and Murim use separate rigs. Keep Hua's original black hair and gold clasp.
 if(name==='Gary'){
   const blonde={HeroHunter_HairSh:0xb87724,HeroHunter_HairMain:0xedb64b,HeroHunter_HairHi:0xffda78};
   c.hair.traverse(o=>{
     const color=blonde[o.material?.name];
     if(color!==undefined)o.material.color.setHex(color);
   });
 }
 if(name==='Scout'||name==='Guard')root.traverse(o=>{if(o.isMesh&&/Jacket|TorsoMesh|Sleeve/.test(o.name))o.material=name==='Scout'?red:steel});
}
for(const [n,file] of Object.entries({Capsule:'game_capsule',Pack:'heavy_pack',Core:'monster_core',Blade:'stained_blade',Phone:'phone_cam',Barrier:'road_barrier',Car:'overturned_car',Sword:'mount_hua_sword'})){
 const o=props[n]=await glb(file);o.name=n;scene.add(o)
}
props.Pack.getObjectByName('Body').material=pbr('pack_canvas');
props.Capsule.getObjectByName('Base').material=pbr('capsule_steel');
props.Capsule.traverse(o=>{if(o.name.includes('LidGlass')){o.material=o.material.clone();o.material.opacity=.095}});
props.Core.traverse(o=>{if(o.isMesh)o.material=o.name.includes('Facet')?white:cyan});
ref.lid=props.Capsule.getObjectByName('Capsule_LidPivot');ref.latch=props.Capsule.getObjectByName('Capsule_LatchPivot');
ref.tail=props.Pack.getObjectByName('Pack_LooseStrap');
ref.flower=blossom(props.Capsule,0,1.58,2.85,.35);
for(let i=0;i<9;i++)box(props.Capsule,steel,'Enamel scratch',.21*Math.sin(i*13)+.38,.99+i*.14,2.843,.12+i*.012,.012,.007,.27);
const gate=set('01 Rifts');
box(gate,street,'Wet avenue',0,-.13,-1,40,.26,46);
for(const a of [-1,1]){
 for(let i=0;i<4;i++){
  box(gate,brick,'High rise',a*10,9,6-i*7,6,18,6.75);
  for(let j=0;j<6;j++)for(let k=-1;k<=1;k++)box(gate,(j*4+i+k)%5===0?dull:ink,'Window',a*6.93,2.5+j*2.6,6-i*7+k*1.8,.11,1.47,1.15);
 }
 for(let j=-4;j<=4;j++)box(gate,stone,'Lane',a*2,.016,j*3,.085,.025,1.38);
}
ref.portal=fx(gate,'gate',0,5.75,-9,new T.CircleGeometry(6,64),0x16b7ff);
ring(gate,cyan,'Threshold',0,5.75,-9,6,.076);
ref.water=fx(gate,'water',0,.034,1.5,new T.CircleGeometry(2.6,48),0x112f46);ref.water.rotation.x=-pi/2;
particles(gate,'Rain city',229,15,13,16,0x9ac4ef,.098);
const hall=set('02 Awakening');
const guild=set('03 Dispatch');
for(const g of [hall,guild]){
 box(g,tile,'Stone floor',0,-.12,0,34,.24,35);
 box(g,stone,'Marble wall',0,5,-7.5,28,11,.6);
 for(let i=-3;i<=3;i++){
   box(g,i%2?ink:steel,'Fluted rib',i*3.8,5,-7,.54,10,.48);
   box(g,i%2?gold:cyan,'Lightwell',i*3.8,5,-6.74,.08,10,.04);
   box(g,white,'Skylight',i*3.8,8,-1,.32,.12,13);
 }
 for(const side of [-1,1])box(g,steel,'Colonnade',side*10,4,-1,1,8,16);
}
const crystal=prop('Awakening crystal');
for(const [y,r,h,m] of [[.25,1.22,.5,steel],[1.04,.82,1.18,ink],[1.63,1.1,.15,brass],[1.79,1.04,.12,cyan]])cyl(crystal,m,'Plinth',0,y,0,r,h,8);
const gem=group(crystal,'Quartz');
cyl(gem,glass,'Quartz octagon',0,3.04,0,1.06,2.42,8,.91);
cyl(gem,glass,'Facet crown',0,4.96,0,.91,1.42,8,.02);
for(let i=0;i<8;i++){
 const a=i*pi/4;
 box(gem,cyan,'Edge',Math.sin(a)*.98,3.04,Math.cos(a)*.98,.022,2.42,.022);
}
ref.spark=group(gem,'Hidden vein');
for(let i=0;i<8;i++)box(ref.spark,gold,'Vein',.087*(i%2),2.3+i*.28,.58,.065,.37,.06,i%2?.51:-.51);
ref.sparkLight=bead(ref.spark,gold,'Flash',.04,3.24,.65,.26);
ref.scan=ring(gem,cyan,'Scan sweep',0,3,0,1.22,.048);ref.scan.rotation.x=-pi/2;
panel(crystal,'Sensor',0,1.02,.85,1.78,.65,dull,'GATE MANA','SENSOR  /  01');
ref.ladder=group(hall,'Rank ladder',0,0,-5.9);
for(const [i,c] of [...'SABCDE'].entries()){
 const y=7.08-i*1.12,m=i<3?gold:dull;
 panel(ref.ladder,'Class '+c,0,y,0,3.95,.98,m,c+'    '+['SOVEREIGN','ELITE','VANGUARD','HUNTER','SUPPORT','PORTER'][i]);
}
ref.laces=[];
for(const leg of [cast.Gary.l,cast.Gary.r]){
 for(let j=0;j<5;j++)for(const side of [-1,1]){
   const tread=box(leg,ink,'Tread chevron',.24*side,-2.006,-.35+.198*j,.44,.017,.075);
   tread.rotation.y=side*.23;
 }
 const lace=group(leg,'Lace tension',0,-1.71,.596);
 ref.laces.push(lace);
 for(const a of [-1,1]){
   for(let i=0;i<2;i++)box(lace,leather,'Cord',0,.064-i*.122,.003*a,.41,.027,.022,.32*a);
   box(lace,brass,'Eyelet',.21*a,.11,.004,.055,.051,.025);
 }
}
ref.door=group(guild,'Storm doors',-2,0,-6.52);
box(ref.door,ink,'Recess',0,3.42,0,6.35,6.84,.26);
for(const side of [-1,1]){
 box(ref.door,steel,'Storm glass',1.52*side,3.39,.16,2.91,6.63,.07);
 box(ref.door,cyan,'Seal',.09*side,3.39,.2,.044,6.42,.08);
 box(ref.door,silver,'Push bar',1.53*side,2.7,.24,2.86,.18,.11);
 for(let i=0;i<19;i++)box(ref.door,dull,'Rain streak',(.21+(i*.79)%2.61)*side,.33+(i*1.67)%6.1,.209,.012,.16+i%5*.046,.01,-.31);
}
ref.arch=group(guild,'Scanner gate');
for(const a of [-1,1]){
 box(ref.arch,ink,'Scanner arch',a*2.65,3,-1, .46,6,1);
 box(ref.arch,green,'Iris guide',a*2.38,3,-.45,.09,5.9,.08);
}
box(ref.arch,steel,'Lintel',0,6,-1,5.9,.68,1);
panel(ref.arch,'VIP gate',0,6,-.46,5.1,.81,green,'VIP ACCESS   /   C+');
ref.beam=box(guild,green,'ID scan',0,3,-.48,4.8,.043,.05);
panel(ref.arch,'Exchange',0,7.72,-5.96,8,1.17,gold,'CORE RATE    48,000 CR');
ref.rail=group(guild,'Dispatch rail',0,0,3.65);
for(const y of [.49,2.24])box(ref.rail,silver,'Cold rail',0,y,0,14,.11,.14);
for(let i=-4;i<=4;i++)box(ref.rail,steel,'Upright',i*1.62,1.14,0,.12,2.3,.14);
panel(ref.rail,'Dispatch',.1,1.46,.12,3.8,.68,dull,'PORTER DISPATCH');
ref.counter=group(guild,'Payout terminal');
box(ref.counter,ink,'Counter',0,1.1,0,7,2.2,1.85);
box(ref.counter,stone,'Polished top',0,2.23,0,7.1,.14,1.94);
ref.note=group(ref.counter,'Pay envelope');
for(let i=0;i<2;i++)box(ref.note,paper,'Cash',i*.13,.02*i,0,.96,.024,.49).rotation.y=i*.3;

const room=set('04 Tenement');
box(room,wood,'Floor boards',0,-.12,0,18,.24,20);
box(room,mat('Indigo plaster',0x34415b),'Rear wall',0,5,-5.44,18,10,.32);
for(const a of [-1,1])box(room,brick,'Party wall',a*7,5,0,.28,10,13);
box(room,ink,'Baseboard',0,.2,-5.15,14,.37,.14);
box(room,mat('Rainlight',0x315483,.21,.28,.45),'Rain glass',3.8,4.4,-5.18,4.1,5,.09);
for(const y of [1.9,4.4,6.9])box(room,ink,'Sill',3.8,y,-5.05,4.35,.13,.21);
for(const x of [1.72,3.8,5.88])box(room,ink,'Sash',x,4.4,-5.05,.1,5,.22);
for(let i=0;i<40;i++)box(room,dull,'Rain trail',1.89+(i*1.879)%3.86,2.2+(i*1.229)%4.3,-5.11,.008,.15+i%7*.065,.01,-.075);
const bed=group(room,'Cot');
box(bed,wood,'Bed frame',-2.12,.59,-2.5,5.6,1.18,3.7);
box(bed,mat('Frayed cotton',0x858492),'Mattress',-2.12,1.47,-2.5,5.52,.58,3.61);
box(bed,stone,'Pillow',-3.9,1.93,-2.94,1.56,.41,1.99);
bed.position.x=-1.08;
ref.bed=bed;
const rent=group(room,'Final notice',-2.4,4.04,-5.02);
box(rent,paper,'Paper',0,0,0,1.91,1.57,.03,.04);
txt(rent,red,'RENT',0,.28,.04,.45,1.42);
txt(rent,red,'OVERDUE',0,-.13,.04,.34,1.63);
for(const a of [-1,1])box(rent,brass,'Tape',a*.79,.75,.035,.43,.15,.02,a*.6);
ref.clock=group(room,'Clock housing',0,4.72,-4.97);
box(ref.clock,ink,'Case',0,0,0,2.83,1.21,.32);
for(const t of ['05:30','11:42','11:46','11:47'])ref[t]=txt(ref.clock,t==='05:30'?alarm:white,t,0,0,.18,.91,2.38);
ref.tick=box(ref.clock,cyan,'Seconds',0,-.49,.19,.15,.035,.016);
const bucket=ref.bucket=group(room,'Leak',.36,0,-2.8);
cyl(bucket,silver,'Pail',0,.58,0,.55,1.16,24,.71);
cyl(bucket,ink,'Water',0,1.17,0,.66,.012);
ref.ripple=ring(bucket,dull,'Ripple',0,1.186,0,.47,.019);ref.ripple.rotation.x=pi/2;
ref.drip=bead(bucket,cyan,'Drip',0,3,0,.049);
ref.bowl=prop('Cold breakfast');
cyl(ref.bowl,paper,'Bowl',0,0,0,.21,.36,24,.41);
for(let i=0;i<25;i++)bead(ref.bowl,stone,'Rice',Math.sin(i*2.4)*Math.sqrt(i)*.059,.18+.04*Math.cos(i),Math.cos(i*2.4)*Math.sqrt(i)*.059,.09);
const cave=set('05 Camp');
const basalt=pbr('wet_cave_rock',4);
box(cave,basalt,'Stone',0,-.11,0,30,.22,24);
for(let i=0;i<18;i++){
 const a=i*.28-.95;
 const rock=mesh(cave,new T.DodecahedronGeometry(1),basalt,'Basalt',11*Math.cos(a),3,-7.3*Math.sin(a));
 rock.scale.set(2+i%3,5.9+i%4,2.5);rock.rotation.y=i;
}
for(let i=0;i<12;i++)box(cave,wood,'Char',3+.83*Math.sin(i*.53),.18,.83*Math.cos(i*.53),.46,.33,.44,i);
for(let i=0;i<5;i++)fx(cave,'flame',3+.38*Math.sin(i*2.4),1,.38*Math.cos(i*2.4),new T.CylinderGeometry(.04,.32,1.4+i*.2,9,5,true),0xffb531);
particles(cave,'Sparks',60,2.4,4,2,0xffac32,.16).position.x=3;
ref.cloth=prop('Cleaning rag');
box(ref.cloth,dull,'Rag',0,0,0,.64,.21,.64);
ref.coin=prop('Copper tip');cyl(ref.coin,copper,'Token',0,0,0,.22,.058,20);
const alley=set('06 Scrap lane');
box(alley,street,'Drain',0,-.13,0,26,.26,32);
for(const a of [-1,1]){
 box(alley,brick,'Brick tenement',a*6,7,-2,1,14,20);
 for(const z of [1,2,-4,-5])cyl(alley,steel,'Pipe',a*5.34,5,z,.095,10);
 for(let i=0;i<5;i++)crate(alley,'Scrap',a*(3.5+i%2),.7,-9+i*1.2,.94);
}
box(alley,brick,'Shutter',0,6,-10,12,12,.5);panel(alley,'Salvage',0,6,-9.68,6,1.51,cyan,'SALVAGE');
particles(alley,'Rain lane',246,11,12,15,0x87bcee,.11);
ref.drop=bead(alley,white,'Rain on rim',0,0,0,.045);
const stairs=set('07 Stairwell');
for(let i=-4;i<8;i++){
 const floor=i*.36;
 box(stairs,street,'Tread',0,floor-.62,i*1.22,11,1.24,1.22);
 box(stairs,dull,'Nosing',0,floor-.025,i*1.22-.613,11,.035,.015);
 box(stairs,steel,'Baluster',-3.36,floor+1.17,i*1.22,.085,2.34,.085);
}
box(stairs,brick,'Stair wall',-4,5,0,.41,16,20);
box(stairs,steel,'Handrail',-3.38,2.68,1.22,.16,.15,17).rotation.x=-.287;
for(let i=0;i<3;i++)box(stairs,gold,'Sconce',-3.7,3+i*1.12,i*3,.18,.81,.36);
const hua=set('08 Mount Hua');
box(hua,wood,'Terrace',0,-.17,-2,20,.34,23);
box(hua,wood,'Carved bed',0,.54,0,5,1.08,6.35);
box(hua,cloth,'Crimson silk',0,1.22,0,4.88,.33,6.24);
box(hua,red,'Headrest',0,1.58,-1.88,2.5,.4,1.13);
for(const a of [-1,1]){
 for(const z of [-3.1,3.1]){
  cyl(hua,red,'Canopy post',a*2.58,3.4,z,.16,6.8);
  for(const y of [1.29,5.98,6.47])cyl(hua,brass,'Gilding',a*2.58,y,z,.2,.1);
 }
 for(let i=0;i<9;i++)box(hua,i%2?red:cloth,'Pleated silk',a*(2.57+.07*Math.cos(i)),3.9,-3+i*.22,.15,5.2,.32,.045*a);
 box(hua,wood,'Canopy',a*2.56,6.3,0,.51,.56,6.85);
 box(hua,brass,'Inlay',a*2.56,6.14,0,.52,.056,6.92);
 hang(hua,a*3.7,5,-5.6);
 const door=group(hua,'Lattice screen',a*5,0,-6.8);door.rotation.y=-a*.22;
 for(let i=0;i<9;i++)box(door,red,'Lattice',-2.34+i*.585,3.85,0,i%4?.08:.26,7.7,.18);
 for(let i=0;i<10;i++)box(door,brass,'Frets',0,.54+i*.76,0,4.86,.075,.19);
 box(door,wood,'Panel',0,.85,0,4.77,1.7,.22);
}
for(const z of [-3.05,3.05]){
 box(hua,wood,'Crown',0,6.39,z,5.78,.6,.48);
 box(hua,brass,'Crown lining',0,6.19,z,5.82,.065,.52);
 blossom(hua,0,6.39,z+.27,.41);
}
for(let i=-6;i<=6;i++)box(hua,red,'Terrace rail',i*1.54,.79,-12.55,.15,1.58,.15);
box(hua,red,'Rail cap',0,1.48,-12.55,19,.18,.23);
const mist=[mat('Near ridges',0x173454),mat('Far ridges',0x405b81),mat('Mist ridges',0x6685a8)];
for(let i=0;i<25;i++){
 const m=i%3;
 const peak=mesh(hua,new T.DodecahedronGeometry(1,0),mist[m],'Peak',-34+i*2.82,-5,-19-m*8);
 peak.scale.set(5+m,9+Math.sin(i*21)*4+2*m,4);peak.rotation.z=.18*Math.sin(i);
}
bead(hua,white,'Moon',-5,11.4,-29,2.69);
const starGeometry=new T.OctahedronGeometry(.029);
for(let i=0;i<98;i++){
 const star=mesh(hua,starGeometry,dull,'Star',17*Math.sin(1.38*i),6+(i*13.46)%18,-31-(i%7));
 star.scale.setScalar(.77+.48*Math.sin(i*14.58));
}
particles(hua,'Petals',87,16,8,18,0xff943b,.14);
ref.qi=Array.from({length:4},(_,i)=>ring(hua,gold,'Meridian '+i,0,2.82,-.31,1,.019));
const inkSet=set('09 Ink');
ref.tunnel=fx(inkSet,'ink',0,-.17,0,new T.PlaneGeometry(20,20),0x285baa);ref.tunnel.rotation.x=-pi/2;
const dark=set('10 Between worlds');
ref.petal=bead(dark,mat('One petal',0xe3203c,.08,.34,.41),'Plum petal',0,0,0,.135);
ref.haul=prop('Porter load');
crate(ref.haul,'Iron case',0,1.78,0,.91);
for(const a of [-1,1]){
 box(ref.haul,silver,'Spare blade',a*1.05,1.1,0,.22,3.3,.13,a*-.11);
 box(ref.haul,brass,'Hilt',a*1.2,2.6,0,.62,.12,.21);
 cyl(ref.haul,leather,'Torch',a*.71,1.12,-.58,.1,3);
 box(ref.haul,leather,'Strap',a*.65,1.1,.72,.13,2.65,.06);
}
ref.freight=prop('Double load');
crate(ref.freight,'Base crate',0,0,0);
ref.top=group(ref.freight,'Case tipping hinge',1,.69,0);
crate(ref.top,'Overload',-1,.72,0);
ref.snap=group(ref.freight,'Frayed strap pivot',-.77,2.11,.825);
box(ref.snap,leather,'Tension strap',0,-1.43,0,.16,2.86,.06);
for(let i=0;i<5;i++)box(ref.snap,brass,'Thread',-.093+i*.044,-2.87,0,.018,.12,.022,i*.18);
const can=ref.can=prop('Steel canteen');
cyl(can,silver,'Bottle',0,0,0,.34,.92,16);
for(const a of [-1,1])cyl(can,steel,'Cap ring',0,.44*a,0,.356,.08,16);
cyl(can,steel,'Stopper',0,.54,0,.165,.17);
box(can,leather,'Patch',0,0,.34,.26,.35,.028);
ref.change=Array.from({length:19},(_,i)=>cyl(prop('Pay scatter '+i),i%3?brass:silver,'Coin',0,0,0,.17,.05).parent);
ref.hud={};
for(const [id,title,sub,color] of [
 ['Rank','RANK   E','PORTER    /    12',dull],['Locked','RANK   E','POWER  12    /    LOCKED',dull],['VIP','RANK   C','SQUAD LEADER',gold],
 ['High','RANK   B','POWER    420',gold],['Pay','+48,000 CR','CORE EXCHANGE',gold],['Wage','+40 CR','PORTER WINDOW',dull],
 ['Fired','CONTRACT','REVOKED',alarm],['Override','SIGNAL','OVERRIDE',alarm],['Error','ERROR','RANK UNMEASURABLE',gold]]){
 const g=ref.hud[id]=prop('Display '+id);
 panel(g,id,0,0,0,2.64,1.04,color,title,sub);
}
ref.count=[ref.hud.Pay.children[0].getObjectByName('Type +48,000 CR')];
for(const amount of [0,9600,19600,28800,38400]){
 const o=ref.count[0];
 ref.count.push(txt(o.parent,gold,'+'+amount.toLocaleString('en-US')+' CR',...o.position.toArray(),o.userData.typeLine.height,o.userData.typeLine.width));
}
ref.sparks=Array.from({length:38},(_,i)=>box(prop('Fracture '+i),i%3?gold:cyan,'Splinter',0,0,0,.023,.07+i%6*.034,.018).parent);
ref.breaks=[-1,1].map(a=>{
 const g=prop(a===1?'Window right':'Window left');
 const shape=new T.Shape([[-.21,-.5],[a*1.32,-.5],[a*1.32,.5],[.21,.5],[-.095,.04],[.064,-.07]].map(([x,y])=>new T.Vector2(x,y)));
 mesh(g,new T.ShapeGeometry(shape),ink,'Glass');
 box(g,dull,'Edge',a*.66,.5,0,1.32,.02,.018);
 box(g,gold,'Crack',0,0,.02,.024,1.08,.012,-.38);
 txt(g,dull,a===1?'E':'RANK',a*.705,0,.023,.41,.92);return g
});
ref.mist=Array.from({length:12},(_,i)=>bead(prop('Vapor '+i),mat('Vapour',0xabedff,0,.8,.25,.018),'Hiss',0,0,0,.22).parent);
