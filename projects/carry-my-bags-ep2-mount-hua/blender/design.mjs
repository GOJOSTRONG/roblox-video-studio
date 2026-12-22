import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {hua} from './score.mjs';
const {sin,cos,PI}=Math;
const mat=(color,glow=0,metal=.1)=>new T.MeshStandardMaterial({color,metalness:metal,roughness:.46,emissive:color,emissiveIntensity:glow});
const ink=mat(0x16202f),wood=mat(0x4a1f22),gold=mat(0xebb14e,.19,.66),jade=mat(0x489987),warm=mat(0xff8734,2.5),iron=mat(0x343849,0,.6),slate=mat(0x46495b),red=mat(0xab202d),pink=mat(0xff7d9c,.46),white=mat(0xffde9f,3);
const cube=new T.BoxGeometry();
function put(p,o,name,x,y,z){p.add(o);o.name=name;o.position.set(x,y,z);return o}
const mesh=(p,n,g,m,...v)=>put(p,new T.Mesh(g,m),n,...v);
const group=(p,n,x=0,y=0,z=0)=>put(p,new T.Group(),n,x,y,z);
const box=(p,n,m,x,y,z,w,h,d)=>{const o=mesh(p,n,cube,m,x,y,z);o.scale.set(w,h,d);return o};
const cyl=(p,n,m,x,y,z,r,h,b=r)=>mesh(p,n,new T.CylinderGeometry(r,b,h,12),m,x,y,z);
function crest(p,x,y,z,r){
 const c=group(p,'Plum emblem',x,y,z);
 for(let i=0;i<5;i++){
  const a=2*i*PI/5;
  const o=cyl(c,'Plum leaf',red,sin(a)*r*.56,0,cos(a)*r*.56,r*.42,.018);
  o.rotation.y=a;o.scale.x=.78;
 }
 cyl(c,'Heart',gold,0,.013,0,r*.19,.035);
 return c;
}
function lantern(p,x,y,z){
 const a=group(p,'Silk lantern',x,y,z);
 cyl(a,'Chain',iron,0,.9,0,.025,1.4);
 cyl(a,'Paper',warm,0,0,0,.4,1.12);
 for(const h of [-.55,-.37,.37,.55])cyl(a,'Cord',red,0,h,0,.42,.05);
 cyl(a,'Fringe',gold,0,-.82,0,.054,.57);
 return a
}
function troops(S,D){
 const war=S.SETS[9],armor=mat(0x9b1b29),ivory=mat(0xebdccc);
 D.rows=[];
 // Merge troop parts by row and finish. Only the formation pivots need animation curves.
 for(const [enemy,count,width] of [[true,25,40],[false,8,25]])for(let j=0;j<count;j++){
   const row=group(war,(enemy?'Blade':'Hua')+' rank '+(j+1)),batch=[[],[],[]];
   const block=(m,x,y,z,w,h,d,a=0)=>batch[m].push(cube.clone().scale(w,h,d).rotateZ(a).translate(x,y,z));
   for(let i=0;i<width;i++){
    let x=(i-(width-1)/2)*1.48+.18*cos(14*i+j);x+=x<0?-5.1:5.1;
    const z=.25*sin(i*.7+j),s=sin(i*13+j*3);
    for(const side of [-1,1]){
      block(0,x+side*.24,.55,z+side*.18*s,.41,1.1,.47);
      block(1,x+side*.56,1.98,z,.33,.62,.72);
    }
    block(1,x,1.61,z,1,1.32,.65);
    block(0,x,2.57,z,.78,.79,.74);
    block(2,x,2.56,z+.375,.59,.21,.02);
    block(1,x,2.9,z,.9,.26,.8);
    block(2,x+.72,2.74,z+.38,.09,2.69,.1,.22*s);
    block(0,x,1.36,z,1.06,.16,.72);
   }
   batch.forEach((geos,i)=>mesh(row,['Boots and helms','Armor','Steel'][i],mergeGeometries(geos),[ink,enemy?armor:ivory,gold][i],0,0,0));
   row.rotation.y=enemy?0:PI;
   D.rows.push({row,enemy,j});
 }
 for(let i=0;i<3;i++){
   box(war,'Terrace',slate,0,.68*i-.11,21+i*8,68,.21,8);
   for(let k=0;k<4;k++)box(war,'Step',iron,0,.68*i+.17*k-.1,24.8+k*.53,48,.2,.56)
 }
 D.doors=[];
 for(const side of [-1,1]){
  const door=group(war,'Gate hinge',side*5,0,8.6);D.doors.push([door,side]);
  box(door,'Lacquer',red,-side*2.5,4.17,0,5,8.34,.48);
  for(const h of [.36,4,7.9])box(door,'Lintel',wood,-side*2.5,h,0,5,.3,.61);
  for(let i=0;i<5;i++)for(let j=0;j<4;j++)box(door,'Boss',gold,-side*(.58+j*1.24),1.1+i*1.46,-.26,.17,.17,.12);
  cyl(war,'Vermilion post',red,side*6.34,4.53,8.6,.55,9.12);
  for(let k=0;k<3;k++)box(war,'Tiled eaves',k===0?gold:ink,0,8.73+.38*k,8.6,16-1.5*k,.45,3.5-.74*k);
  for(let j=0;j<6;j++){
    const z=5-j*7,x=side*6.25;
    cyl(war,'Brazier base',iron,x,1,z,.27,2,.54);
    cyl(war,'Fire bowl',gold,x,2,z,.65,.5,.26);
    for(let k=0;k<3;k++)D.flames.push(cyl(war,'Torch flame',warm,x+.22*(k-1),2.68,z,.02,1.32,.25));
  }
 }
}
export function design(S){
 const {SETS:A,REFS:R,PROPS:P,CHARS:C}=S;
 const D=S.REFS.design={flames:[],lamps:[]};
 const prop=n=>P[n]=group(S.scene,n);
 D.burst=prop('Strike burst');D.sparks=[];
 for(let i=0;i<32;i++)D.sparks.push(box(D.burst,'Spark',i%4?white:warm,0,0,0,.03,.31,.035));
 D.halo=mesh(D.burst,'Shock front',new T.TorusGeometry(1,.014,5,54),white,0,0,0);
 D.clock=prop('Wall clock');
 box(D.clock,'Bezel',ink,0,0,0,2.51,1.08,.17);
 const type=group(D.clock,'Time',0,0,.1);
 type.userData.typeLine={label:'11:47',height:.79,width:2.01,color:[.56,.86,1],power:1.35};
 if(!hua){
  const arena=A[2];
  for(let i=0;i<36;i++){
   const a=i*PI/18,x=26*sin(a),z=26*cos(a);
   const section=group(arena,'Royal gallery',x,0,z);section.rotation.y=a;
   for(let j=0;j<3;j++)box(section,'Basalt tier',j===2?iron:slate,0,1+j*1.4,j,4.87,1.4,1.5);
   box(section,'Lava seam',warm,0,.38,-.8,4.57,.042,.07);
   if(i%3===0){
     box(section,'War standard',red,0,8,.6,2.18,6.4,.16);
     for(let j of [-1,1])box(section,'Gilt rune',gold,.37*j,7.6,.49,.14,1.86,.04,j).rotation.z=.43*j;
     cyl(section,'Crown',iron,0,11.3,0,.3,.7,1.4);
     D.flames.push(cyl(section,'Torch flame',warm,0,12.26,0,.02,2.2,.54));
   }
  }
  D.rifts=prop('Cleaver fault lines');
  for(let i=0;i<8;i++){
   let x=0,z=0;
   for(let j=0;j<4;j++){
    const a=PI*i/4+.39*sin(34*i+j*2.9),l=1+j*.52;
    box(D.rifts,'Molten fault',warm,x+sin(a)*l*.5,.047,z+cos(a)*l*.5,.13-j*.028,.018,l+.04).rotation.y=a;
    x+=sin(a)*l;z+=cos(a)*l;
   }
  }
  return
 }
 troops(S,D);
 const room=A[5],court=A[6],pond=A[7],training=A[8];
 D.jar=prop('Celadon jug');
 cyl(D.jar,'Flask',jade,0,0,0,.39,.74,.48);
 cyl(D.jar,'Neck',jade,0,.47,0,.14,.27,.34);
 cyl(D.jar,'Rim',gold,0,.63,0,.19,.09);
 for(let i=0;i<4;i++){
   const jar=D.jar.clone();room.add(jar);jar.position.set(-4.7+cos(i)*1.35,.39,1.4+i*.72);jar.rotation.z=i%2?1.57:0
 }
 for(const a of [-1,1]){
  D.lamps.push(lantern(room,a*3.44,4.7,-3.7));
  for(let j=0;j<6;j++)box(room,'Silk pleat',red,a*2.35-.4,3.25,-3.42+.3*j,.2+.06*(j%2),4.6,.31);
  for(let j=0;j<4;j++){
   cyl(court,'Column',red,a*7.64,4,6-j*4,.48,8);
   D.lamps.push(lantern(court,a*6.64,6.23,6-j*4));
   for(let k=0;k<6;k++)box(court,'Baluster',wood,a*(1+j*4+.63*k),3.2,-2.94,.09,1.46,.12);
  }
  for(let j=0;j<4;j++)D.lamps.push(lantern(training,a*4,4.55,-7+j*4));
 }
 box(court,'Elders gallery',wood,0,2.27,-4.19,29,.48,2.7);
 box(court,'Railing',red,0,3.91,-2.94,29,.17,.27);
 cyl(court,'Water basin',slate,-3.46,.85,1.93,1.21,1.7,.62);
 cyl(court,'Water',jade,-3.46,1.71,1.93,1.04,.022);
 for(let i=0;i<21;i++){
   const a=i*2.4;
   mesh(pond,'Plum blossom',new T.IcosahedronGeometry(.53+.3*cos(i)),pink,-4.8+cos(a)*2.3,6.2+sin(a)*1.38,-3.5+sin(i)*1.81);
 }
 cyl(pond,'Tree trunk',wood,-5.38,2.95,-3.55,.23,6.6,.68).rotation.z=-.21;
 for(const p of [pond,training] )for(let i=-8;i<=8;i++){
   const peak=mesh(p,'Misty ridge',new T.DodecahedronGeometry(1),i%2?slate:ink,i*4.5,-1,-24-4*cos(i));
   peak.scale.set(4,7+4.5*sin(i*2.51),6);peak.rotation.z=sin(i)*.3;
 }
 D.steps=group(pond,'Thousand steps',0,7.6,0);
 for(let i=0;i<32;i++){
  box(D.steps,'Granite tread',i%2?slate:iron,0,-.23-i*.37,9+i*1.3,6,.46,1.34);
  if(i%3===0)for(const side of [-1,1])D.lamps.push(lantern(D.steps,side*2.93,.55-i*.37,9+i*1.3));
 }
 D.rain=new T.Points(new T.BufferGeometry(),new T.PointsMaterial({color:0x9edbff,size:.074}));
 D.rain.userData={count:175,area:{x:14,y:12,z:10}};D.rain.name='Rain on posts';training.add(D.rain);
 D.seal=crest(pond,0,.077,-1.83,1.5);
 crest(training,0,.039,.6,2.17);
 D.grooves=group(pond,'Broom cuts',0,.105,-.58);
 for(let i=-1;i<=1;i++)box(D.grooves,'Cut',ink,0,0,i*.24,4.8,.03,.057).rotation.y=.33;
 D.posts=group(training,'Cliff poles');
 for(let i=-2;i<=2;i++){
  cyl(D.posts,'Balance post',wood,i*3,1.61,1,.68,3.22);
  cyl(D.posts,'Binding',gold,i*3,3.03,1,.7,.12)
 }
 D.petal=prop('Severed blossom');
 D.halves=[-1,1].map(a=>{
  const o=mesh(D.petal,'Half petal',new T.SphereGeometry(.3,18,9,a<0?0:PI,PI),pink,0,0,0);
  o.scale.set(1,1.34,.65);o.rotation.y=PI*.5;return o});
}
