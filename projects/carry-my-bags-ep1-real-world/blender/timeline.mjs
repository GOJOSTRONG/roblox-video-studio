import * as T from 'three';
import {sets,props,cast,ref as R,scene,camera as C,pi,V} from './stage.mjs';
import {shots} from './score.mjs';
const {Gary:g,Briggs:b,Hunter:h,Scout:a,Guard:d,Boss:e,Hua:m,Tom,Beast}=cast;
const {Capsule:cap,Pack:bag,Core:core,Phone:phone,Blade:blade}=props;
const {sin,cos,abs,max,min}=Math, mix=T.MathUtils.lerp,cl=x=>min(1,max(0,x)),ease=x=>(x=cl(x),x*x*(3-2*x));
const wp=o=>o.getWorldPosition(V()),RGB=c=>new T.Color(c).toArray();
const rest=new Map();
for(const c of Object.values(cast)){
 for(const node of [c.root,c.torso,c.head,c.L,c.R,c.l,c.r,c.hair,c.sash,c.strap,c.jaw].filter(Boolean))
  rest.set(node,[node.position.clone(),node.quaternion.clone(),node.scale.clone()]);
}
const schemes={
 street:[0x0a1429,0x98c8ff,0xafd9ff,0x2fbcff,.76,1.15],
 guild:[0x405370,0xc7dffa,0xfff2d8,0x94d8ff,1.05,1.36],
 home:[0x0b1424,0x8faff0,0xb7d9ff,0x5aa5ff,.62,.66],
 cave:[0x0b121c,0x709ed5,0x9dc9ff,0xff7222,.56,.79],
 hua:[0x122544,0x89aaff,0xaccfff,0xffbf57,.85,1.04],
 dark:[0x000000,0x010101,0x142136,0x270609,.12,.18]
};
function show(o,x,y,z,ry=0,s=1){
 o.visible=true;o.position.set(x,y,z);o.rotation.set(0,ry,0);o.scale.setScalar(s);return o
}
function place(c,face,x,y,z,ry=0,size=1){
 show(c.root,x,y,z,ry,size);c.face=face;
 return c;
}
function at(o,pos,s=1,ry=0){return show(o,...pos.toArray(),ry,s)}
function display(k,p,s=1){
 const o=at(R.hud[k],p,s);o.quaternion.copy(C.quaternion);return o
}
function view(x,y,z,tx,ty,tz,fov=54){
 C.up.set(0,1,0);C.position.set(x,y,z);C.lookAt(tx,ty,tz);C.fov=fov;C.updateMatrixWorld(true);
}
function overhead(x,y,z,tx,ty,tz,fov){
 C.up.set(0,0,-1);C.position.set(x,y,z);C.lookAt(tx,ty,tz);C.fov=fov;C.updateMatrixWorld(true);
}
function walk(c,distance,length,steps,phase=0,carrying=false){
 const u=cl(distance/length),step=length/steps,cycle=u*steps+phase,weight=min(1,u*steps*2,(1-u)*steps*2);
 const swing=sin(cycle*pi)*weight;
 for(const [i,leg] of [c.l,c.r].entries()){
   const p=(cycle+i)%2,w=p>1?sin((p-1)*pi):0;
   const reach=step*(p<=1?.5-p:ease(p-1)-.5)*weight;
   const a=-Math.asin(reach/2);
   leg.rotation.x=a;leg.position.y=2*cos(a)+abs(sin(a))*.56+.05*sin(a)+w*.21;
 }
 c.torso.rotation.z=.046*swing;
 c.torso.rotation.y=.1*swing;
 c.torso.position.y+=.065*weight*abs(swing);
 c.head.rotation.z=-.035*swing;
 if(!carrying){c.L.rotation.x=.35*cos(cycle*pi)*weight;c.R.rotation.x=-c.L.rotation.x}
}
function kneel(c,u){
 c.root.position.y-=1.24*u;
 c.r.rotation.x=-1.49*u;c.l.rotation.x=1.48*u;
 c.torso.rotation.x=.25*u;
}
function load(c){
 const rear=c.torso.localToWorld(V(0,1.02,-1.06));
 at(bag,rear,.94);bag.quaternion.copy(c.torso.getWorldQuaternion(new T.Quaternion()));
 at(R.haul,c.torso.localToWorld(V(0,1.07,-1.32)));R.haul.quaternion.copy(bag.quaternion)
}
function stairs(t){
 const p=3*cl((t-115.9)/3.23),i=Math.floor(p),u=p-i;
 place(g,'hero_grit',0,.36*(i+ease(u)),1.22*p,0);
 for(const [k,leg] of [g.r,g.l].entries()){
  const up=i%2===k,from=up?max(0,i-1):i,to=up?i+1:i;
  const h=up?sin(pi*u):0;
  const step=mix(from,to,ease(u));
  leg.position.y=2+.36*step-g.root.position.y+.34*h;
  leg.position.z=(step-p)*1.22;
  const angle=cl((step-p)*.56+.5)-.5;
  leg.rotation.x=-angle;
  leg.position.z+=2*sin(leg.rotation.x);
  leg.position.y+=2*(cos(angle)-1)+abs(sin(angle))*.56+.05*sin(leg.rotation.x);
 }
 g.torso.rotation.x=.37+.058*cos(pi*p*2);g.head.rotation.x=-.18;
 g.L.rotation.x=g.R.rotation.x=1.09;
 at(cap,g.torso.localToWorld(V(0,1.02,-.61)),.79);
 cap.quaternion.copy(g.torso.getWorldQuaternion(new T.Quaternion())).multiply(new T.Quaternion().setFromAxisAngle(V(1,0,0),-pi/2));
}
function restInPod(t){
 const u=ease((t-122.86)/1.21),close=ease((t-126.26)/.25),eyes=t>=157;
 show(cap,0,0,0);
 place(g,eyes?'hero_glow_eyes':close>.55?'hero_closed':'hero_tired',0,1.7+.05*(1-u),mix(1.05,2.24,u),0,.8);
 g.root.rotation.x=mix(-.32,-pi/2,u);
 g.l.rotation.x=g.r.rotation.x=-1.25*(1-u);
 g.L.rotation.z=-.075;g.R.rotation.z=.075;
 g.head.rotation.x=(1-u)*.12;
 g.torso.position.z+=.022*sin(t*2.31);
 if(eyes){
   const dt=t-157;
   g.hair.rotation.x=-.105*ease(dt/.09)-.055*sin(dt*10)*Math.exp(-dt*.78);
   g.head.rotation.x=-.08*ease(dt/.32);
 }
}
export function direct(f){
 const t=min(f/30,171.6),shot=shots.findLast(s=>s.frame<=f),id=shot.id,num=Number(id.slice(0,2)),dt=t-shot.start,u=cl(dt/(shot.end-shot.start)),p=ease(u);
 const q=(start,len)=>ease((t-start)/len),bump=(t0,width)=>Math.exp(-(((t-t0)/width)**2));
 for(const node of [...Object.values(sets),...Object.values(props)])node.visible=false;
 for(const [o,[pos,quat,sc]] of rest){o.position.copy(pos);o.quaternion.copy(quat);o.scale.copy(sc)}
 for(const c of Object.values(cast)){
   c.root.visible=false;
   if(c===Beast)continue;
   c.torso.position.y+=.021*sin(t*2.39+c.root.id);
   c.head.rotation.z=.013*sin(t*2.29+c.root.id);
 }
 R.lid.rotation.z=R.latch.rotation.z=R.tail.rotation.x=0;
 R.arch.visible=num===5||num===8;
 R.door.visible=num===9||num===10;
 R.bucket.visible=num===4;
 for(const lace of R.laces)lace.scale.x=.68+.32*q(38.05,.25);
 R.beam.visible=R.rail.visible=R.counter.visible=R.ladder.visible=R.bed.visible=false;
 for(const k of ['05:30','11:42','11:46','11:47'])R[k].visible=false;
 let mode='street',flash=0,fade=0,points=[[0xff7c31,0,0,3,1],[0x39caff,0,0,3,0],[0xffcc70,0,0,4,0]];
 const set=i=>Object.values(sets)[i-1].visible=true;
 const light=(i,c,a,x,y,z)=>points[i]=[c,a,x,y,z];
 if(num===1||num===6){
   set(1);light(1,0x39caff,8,0,4,-4);
   show(props.Car,-5.15,0,-5,.67,.83);show(props.Barrier,4.65,0,-3,-.44,.77);
   place(Beast,'',0,0,-10.66,-.12,.86);
   Beast.jaw.rotation.x=.17+.13*sin(t*3);
   if(num===1){
     place(g,'hero_tired',-.76,0,1,.02);place(b,'briggs_sneer',2.45,0,-2,-.58);
     g.R.rotation.set(-1.09-.36*q(1.3,.63),0,-.18);
     g.head.rotation.x=.24-.21*q(5.7,.6);
     b.R.rotation.x=-1.27;b.R.rotation.z=-.31;
     if(id==='01A'){
       const tilt=q(.17,1.59),out=q(4.35,2.25);
       view(.75+out*1.1,1.35+tilt*2.55,6.38+out*3.2,-.06,.08+tilt*3.86,1.98,50+out*6);
     }else if(id==='01B')view(1.61,1.4+p*.61,17.7-p*2.1,0,4.6,-5.75,59);
     else {
       const a=wp(b.hand);view(a.x+.25,4.05,a.z+3.84-p*.54,a.x,3.91,a.z,43);
       at(core,a.add(V(0,.89+.055*sin(t*5),0)),.83,t*2.05);light(1,0x35baff,2,...core.position.toArray())
     }
     display('Rank',wp(g.hand).add(V(-.24,-.27,.47)),.56);
     if(id==='01B')display('VIP',wp(b.hand).add(V(0,.87,.48)),.81);
   }else{
     place(g,'hero_tired',0,0,1);place(b,'briggs_sneer',3.16,0,-.26,-.77);
     const wind=q(50.97,.51),release=q(51.74,.24),swing=q(51.56,.21);
     b.torso.rotation.y=.51*wind-.7*swing;b.R.rotation.x=-.51-1.95*wind+1.96*release;
     b.R.rotation.z=.14-.57*swing;b.head.rotation.x=-.18*wind+release*.07;
     if(id==='06C'){
       const z=4-8.7*u;
       place(g,'hero_grit',0,0,z,pi);
       walk(g,8.7*u,8.7,10,0,true);
       g.R.rotation.x=g.L.rotation.x=-.43;g.torso.rotation.x=.18;
       load(g);R.tail.rotation.x=.18*sin(t*7);
       for(const [i,c] of [b,h,a].entries()){
         place(c,i?'bully_mock':'briggs_sneer',-2.7+i*2.9,0,z-4.4-i*.89,pi);
         walk(c,u*8.7,8.7,10,.35*i);
       }
       props.Car.visible=false;
       view(-6.32,1.65,z+4.82,0,2.88,z-1.09,63);
     }else{
       const hit=52.17,prep=q(51.86,.29),give=bump(hit+.17,.14);
       g.face=t<hit?(prep>.1?'hero_shock':'hero_tired'):t<hit+.22?'hero_flinch':'hero_stoic';
       g.R.rotation.x=g.L.rotation.x=-.14-.85*prep+.18*give;
       g.L.rotation.z=.35*prep;g.R.rotation.z=-.35*prep;
       g.torso.rotation.x=.175*give;g.head.rotation.x=.16*give;
       const grip=wp(g.hand).lerp(wp(g.left),.5).add(V(0,-.08,.04));
       const from=wp(b.hand).add(V(-.32,-.53,.43));
       if(t<51.85)R.release=from;
       const fly=cl((t-51.85)/.32);
       if(t<51.85)at(bag,from,.85);
       else if(t<hit){
         at(bag,R.release.clone().lerp(V(0,2.88,2.32),fly),.85);
         bag.position.y+=2.12*fly*(1-fly);bag.rotation.z=.2*sin(fly*pi);
       }else{at(bag,grip,.85);bag.rotation.x=.09+.12*give;R.tail.rotation.x=.48*sin(18*(t-hit))*Math.exp(-3*(t-hit))}
       if(id==='06A')view(5.88-p*.63,3.14,8.91-p,3.48,3.64,.3,53);
       else if(id==='06B')view(0,3.5-.16*give,8.9,0,3.1,1,54);
       else{const rise=q(53.62,1.14);view(.15,1.06+rise*2.41,5.46+2.12*rise,0,.47+rise*3,1.44,51)}
     }
   }
 }else if(num===2||num===3){
   mode='guild';set(2);
   if(num===2){
     show(props['Awakening crystal'],0,0,0);
     const elite=id==='02A',c=elite?h:g,arm=elite?q(14.3,.63):q(19.88,.61);
     place(c,elite?'bully_mock':t<21.5?'hero_shock':'hero_stoic',-2.51,0,1.06,1.17);
     c.L.rotation.set(-.18-1.08*arm,0,.24*arm);
     c.head.rotation.y=-.36-.57*q(22.88,.55);c.head.rotation.x=.17*q(23.15,.4);
     const contact=wp(c.left);c.root.position.add(V(-.89,contact.y,.59).sub(contact).multiplyScalar(arm));
     const lit=elite?t>15.3:f>=629&&f<632;
     R.spark.visible=lit;R.scan.position.y=1.91+(elite?2.37:.98)*arm;
     light(2,lit?0xffb819:0x4fd8ff,lit?13:2,0,3.1,1.2);
     if(elite){
       view(-.12,4.32,11.8-p*1.35,-.78,3.54,0,60);
       if(t>15.3)display('High',V(.15,5.23,1.35),.87)
     }else if(id==='02B'){
       view(-.66,3.66,4.43-p*.68,-.51,3.23,.4,43);
     }else{
       const head=wp(g.faceMesh);view(head.x+.55,4.64,6.35-p*.83,head.x+.2,4.12,head.z,48);
       display('Locked',V(head.x+.2,3.22,1.98),.65);
     }
   }else if(id==='03A'){
     R.ladder.visible=true;view(.16,6.5-3*p,3.35,0,4.97-1.43*p,-5.9,49);
   }else{
     const lift=q(30.31,.48),settle=q(30.74,.59);
     place(g,'hero_tired',0,0,1,-.18+.96*settle);
     g.L.rotation.set(-.27-1.84*lift+.99*settle,0,.31*lift);
     g.R.rotation.x=.63*settle;
     g.torso.rotation.z=.14*bump(30.67,.23);g.head.rotation.x=.2*q(30.79,.58);
     const pos=wp(g.left).add(V(-.12,-1.06,.05)).lerp(g.torso.localToWorld(V(0,.97,-1.03)),settle);
     pos.x-=1.51*sin(pi*settle);
     at(bag,pos,.84,-.18-2.18*settle);
     R.tail.rotation.x=.32*sin(14*(t-30.31))*lift*(1-.76*settle);
     view(-4.09-1.57*p,1.85,8.7-1.83*p,-.79,3.12,1.14,52);
   }
 }else if(num===4){
    mode='home';set(4);R.bed.visible=true;R['05:30'].visible=true;
    light(0,0xffc695,4,-1.8,4.11,3.41);
    const rise=q(38.66,.99),bend=bump(38.05,.36);
    place(g,'hero_tired',-2,-.18*(1-rise),-.48+.86*rise,.22);
    g.r.rotation.x=g.l.rotation.x=-1.52*(1-rise);
    g.torso.rotation.x=.15+.54*bend;g.head.rotation.x=.2+.24*bend;
    g.R.rotation.set(-.91-.52*bend+.26*rise,0,-.26-.39*bend+.23*bump(38.29,.12));
    g.L.rotation.set(-1.98+1.08*q(35.92,.51)+.31*rise,0,.28+.29*bend);
    const placeBowl=q(36.33,.68);
    at(R.bowl,wp(g.left).add(V(0,.32,.09)).lerp(V(-3.12,2,-1.06),placeBowl));
    if(id==='04A'){
       g.root.visible=R.bowl.visible=false;
       const pull=q(33.28,1.72);view(.48-1.35*pull,2.11+pull*2.15,.52+pull*3.95,.36-pull*1.44,1.51+pull*2.81,-2.8-2*pull,55);
    }else{
       const close=q(37.02,.7)*(1-q(38.43,.73));
       view(2.1-close*2.1,2.81-close*.62,5.45-close*1.08,-1.85,2.68+.52*rise-close*.82,.17+close,57);
       if(t<37.33)display('Rank',wp(g.hand).add(V(0,.55,.43)),.54)
    }
    const leak=(t-32.1)%1.02;
    R.drip.position.y=4.95-3.79*leak*leak;R.drip.visible=leak<1;
    R.ripple.scale.setScalar(.05+cl(leak*2)*1.27);R.ripple.visible=leak<.5;

 }else if([5,8,9,10].includes(num)){
   set(3);mode='guild';
   if(num===5){
     R.rail.visible=R.beam.visible=true;R.beam.position.y=5.6-5.25*q(41.2,.68);
     for(const [i,c] of [b,h,a].entries()){
       const d=5.2*q(40.17+i*.59,3.1);
       place(c,i?'bully_mock':'briggs_sneer',i===0?0:i===1?-2.34:2.34,0,-4.63+d-i*1.6);
       walk(c,d,5.2,6);
     }
     if(id==='05A')view(1.51,4.55,15.7-p*1.81,0,3.87,-.54,58);
     else{
       const point=q(46.22,.27)*(1-q(48.29,.42));
       place(g,'hero_tired',-2.43,0,2.54,.81);place(b,'briggs_sneer',1.27,0,.51,-.71);
       b.R.rotation.x=-.32-1.35*point;b.R.rotation.z=-.38*point;
       b.head.rotation.z=-.11*point;g.head.rotation.x=.21*q(46.57,.51);
       view(-1.07,2.09,10.65-p*1.05,-.18,3.01,1.66,58);
     }
   }else if(num===8){
     R.counter.visible=true;
     const rich=id==='08A',c=rich?b:g,swipe=q(rich?78:81.8,.22),move=q(83.17,.8);
     c.root.visible=true;
     place(c,rich?'briggs_sneer':'hero_tired',-.5,0,-1.32,-.14+(rich?0:move*1.43));
     const leave=q(83.62,1.33);
     if(!rich){
       c.root.position.x+=1.91*leave;
       c.root.position.z-=.71*leave;
       walk(c,leave*2,2,3,0,true);
     }
     for(const [i,label] of R.count.entries())label.visible=i===(t<78.5?1+Math.floor(5*cl((t-78)/.5)):0);
     c.R.rotation.x=-1.03*swipe+.58*leave;c.R.rotation.z=-.39*swipe;
     c.head.rotation.x=rich?-.18*swipe:.24*q(82.21,.33);
     view(1.07,3.92,6.85-p*.41,0,3.24,.12,54);
     display(rich?'Pay':'Wage',V(.15,3.18,1),.94*max(.07,swipe));
     R.note.visible=!rich;
     R.note.position.copy(V(.46,2.33,.21).lerp(wp(g.hand).add(V(.13,.21,.2)),q(82.82,.37)));
     R.note.rotation.y=.16+move*.56;
     light(0,rich?0xffb200:0x9cb3cf,swipe*4,.16,3.04,.55);
   }else if(num===9){
     const snap=q(89,.18),fall=q(89.18,.52),dist=3.44*q(85.1,3.67);
     place(g,t>89?'hero_shock':'hero_grit',-1.9,0,-3.3+dist,.06+.37*snap);
     walk(g,dist,3.44,5,0,true);
     g.torso.rotation.x=.29+.3*fall;g.torso.rotation.z=.19*snap;
     g.head.rotation.y=.45*snap;
     g.R.rotation.x=-.76-snap;
     at(R.freight,g.torso.localToWorld(V(0,1.4,-1.38)),.97,.35);
     R.snap.rotation.z=1.78*snap+.45*sin(21*dt)*bump(89.29,.23);
     R.top.rotation.z=-1.43*fall;
     place(e,'boss_sneer',2.16,0,1.24,0);
     place(b,'briggs_sneer',2.8,0,-1.95,-.69);
     const roll=cl((t-89.68)/1.68),bounce=Math.max(0,(t-89.68));
     const x=-1.35+2.149*(1-(1-roll)**1.46);
     show(R.can,x,.36+2.5*(1-q(89.17,.52))+.27*abs(sin(bounce*13))*Math.exp(-bounce*3)*(1-q(91.13,.23)),1.34,0);
     R.can.rotation.set(pi/2,-(x+1.35)/.34,0);R.can.visible=t>89.15;
     if(id==='09A'){
       e.root.visible=b.root.visible=false;
       view(5.62,4.44,g.root.position.z+5.08,-1.73,3.28,g.root.position.z-.53,61);
     }
     if(id==='09B')view(x-2.64,.83,4.36,x+.24,.56,1.33,43);
     if(id==='09C'){
       e.root.visible=false;
       const raise=q(92.22,.41);
       b.root.rotation.y=-.33;b.R.rotation.set(-.35-1.36*raise,0,-.41);
       b.head.rotation.x=-.15+.056*sin(t*20);
       at(phone,wp(b.hand).add(V(-.12,.47,.24)),1.22,-.23);
       view(2.68,4.09,4.22-p*.5,3.21,4.31,-1.43,45);
       light(2,0xc8f3ff,28*bump(93.62,.044),2.86,4.17,.44);
     }
   }else{
     for(const [i,c] of [a,h,b,e,d].entries())place(c,i===3?'boss_sneer':i===2?'briggs_sneer':'bully_mock',-8.6+i*4.3,0,-2.95,-.13*(i-2));
     const scatter=q(95.85,.26),drop=q(96.31,.41);
     place(g,t<97.3?'hero_shock':'hero_stoic',-.65,0,1.48,.16);kneel(g,drop);
     g.R.rotation.set(-.8-.66*q(99.47,.53),0,-.25);
     g.head.rotation.x=.34*q(96.58,.4);g.head.rotation.y=.33*q(99.4,.36);
     e.R.rotation.set(-1.9+1.33*scatter,0,-.49);
     for(const [i,o] of R.change.entries()){
       const time=max(0,t-96.018-.004*i),d=min(1,time/(.64+.025*(i%5)));
       const y=3*(1-d*d)+.09+.33*abs(sin(max(0,time-.74)*15))*Math.exp(-max(0,time-.74)*4.7);
       show(o,mix(4.37,-3.45+(i*1.593)%6.3,d),y,mix(-2,1.3+sin(i*3.5)*2.37,d));
       o.visible=time>0;o.rotation.x=sin(time*21)*pi*(1-d);
     }
     if(id==='10A')view(2.83,8.53,13.33-p*1.64,.71,2.07,-.07,64);
     else if(id==='10B'){
       const burn=t>=101.68,arm=wp(g.hand);
       view(arm.x+.48,arm.y+.93,arm.z+3.99-p*.62,arm.x-.18,arm.y+.48,arm.z,46);
       display(burn?'Fired':'Locked',arm.clone().add(V(-.17,.55,.48)),.53+.04*bump(101.74,.12));
       if(burn)light(2,0xff1534,3.6,arm.x,arm.y+.76,arm.z+.47)
     }else{g.root.visible=false;const x=mix(-8.57,8.57,p);view(x,.54,6.84,x,.72,-2.69,44)}
   }
 }else if(num===7){
   mode='cave';set(5);light(0,0xff7420,14,3,2.38,.16);light(1,0x548cff,3,-3,3,2.52);
   place(g,t>73.4?'hero_payback':'hero_tired',-2.18,0,1.38,.29);kneel(g,1);
   place(b,'briggs_sneer',2.42,0,-2,.08);place(h,'bully_mock',5.07,0,-.71,-.81);
   b.R.rotation.set(-1.42,0,-.33);at(core,wp(b.hand).add(V(0,.79,0)),.74,t*.86);
   const stroke=.36*sin(2*pi*t/.56)*(1-q(70.41,.43)),grab=q(71.76,.35),lift=q(72.21,.65);
   g.L.rotation.set(-1.25,0,.29);g.R.rotation.set(-1.16+.53*grab-.64*lift,0,-.49+stroke+.21*grab);
   g.head.rotation.set(.27-.21*lift,.47*grab,0);
   const lh=wp(g.left),rh=wp(g.hand);
   at(blade,lh.clone().add(V(.27,-.065,0)));blade.quaternion.setFromUnitVectors(V(0,1,0),V(.96,-.1,-.23).normalize());
   const stain=blade.getObjectByName('Stain1');
   stain.scale.y=1-.996*q(66.7,3.31);
   const wipe=blade.localToWorld(V(0,1.42-.63*sin(2*pi*t/.56),.14));
   wipe.y+=.13;
   const goal=wipe.clone().add(V(0,.22,-.18));
   const offset=g.torso.worldToLocal(goal).sub(g.torso.worldToLocal(rh.clone()));
   g.R.position.addScaledVector(offset,1-q(70.13,.55));
   at(R.cloth,wipe);R.cloth.rotation.z=-.11;R.cloth.visible=t<70.35;
   const k=cl((t-70.64)/.53),coin=V(mix(1.35,-.76,k),.055+.7*k*(1-k)+.17*bump(71.33,.13),2.38);
   if(t>71.6)coin.lerp(rh.clone().add(V(0,.3,.17)),q(71.87,.41));
   at(R.coin,coin);R.coin.rotation.x=k*pi*4+grab*.72;R.coin.visible=t>=70.6&&t<76.1;
   if(id==='07A')view(.64,4.35,16.78-p*2.1,.72,2.44,0,64);
   else if(id==='07B')view(-1.7,3.23,6.43-p*.33,-1.74,1.81,2.58,55);
   else{
     const up=q(71.56,1.25);
     h.root.position.set(1.82,0,1.71);h.l.rotation.x=-.54*bump(70.64,.13);
     view(-.33,1+2.67*up,5.86+.3*up,-.64-up*1.13,.49+2.5*up,2.1,49);
     if(t>73.18)display('Rank',rh.add(V(-.72,.74,.47)),.41)
   }
 }else if(num===11){
    mode='street';light(1,0x26ccff,6,.6,2.95,.34);
    if(id==='11C'){
      set(7);stairs(t);light(1,0x56ceff,10,3,6,g.root.position.z-2.6);view(9.25,2.93+u*1.54,6.48,0,3.22+u*1.08,g.root.position.z-.63,61)
    }else{
      set(6);show(cap,0,0,-1,0);
      const advance=4.95*q(107.55,3.43);
      place(g,'hero_tired',-2.38,0,7.22-advance,2.56);walk(g,advance,4.95,6);
      g.head.rotation.x=.26;g.head.rotation.y=.38*q(110.5,.56);
      R.drop.visible=id==='11B';R.drop.position.set(-.22+u*.12,2.16-1.12*u,1.89);
      if(id==='11A')view(2.37,3.96,14.89-p*3.14,-.47,2.19,.1,60);
      else view(.48-p*.31,1.94,4.43-p*.61,.0,1.58,1.83,39)
    }
 }else if(num===13&&id!=='13D'){
    set(8);mode='hua';
    place(m,'hero_closed',0,2.15,2.27,0,.84);m.root.rotation.x=-pi/2;
    m.torso.position.z+=.049*sin(t*2.17);
    m.sash.rotation.z=.1*sin(t*2);
    show(props.Sword,1.86,1.54,1.14);props.Sword.rotation.x=-pi/2;
    place(Tom,'master_wise',.34,0,-10.33,-.23);
    Tom.R.rotation.x=Tom.L.rotation.x=-.66;
    for(const [i,o] of R.qi.entries()){
      const phase=(t*.44+i*.25)%1;
      o.position.z=.18;o.position.y=2.78+.58*phase;o.rotation.set(pi*.48,.16*sin(t+i),t*.46);
      o.scale.setScalar((.49+.65*phase)*(.92+.08*sin(t*2.3)));
      o.visible=id!=='13C'&&t>136.31+i*.33
    }
    light(2,0xffb128,3.54+1.35*sin(t*2.2),0,3.34,-.13);
    light(1,0x89baff,7,-1,5,-8.32);
    if(id==='13A')view(1.25,5.6-p*1.65,10.83-p*2,0,5.7-p*2.74,0,58);
    if(id==='13B')view(1.83-p*1.57,5.79,1.51-p*1.22,0,2.58,-1.27,59);
    if(id==='13C')view(-.72+p*.86,4.15,1.16-5.89*p,0,4.33,-10.23,62);
 }else if(id==='12D'||id==='13D'){
   mode='dark';set(10);view(0,0,4,0,0,0);
   R.petal.visible=id==='12D';R.petal.scale.set(.57,1,.21);R.petal.rotation.set(u*3,.34,u*5);
   R.petal.position.set(-.28+.57*u,1-u*1.87,0);fade=id==='13D'?1:0;
 }else{
    set(4);mode='home';restInPod(t);
    const past=num>=14;
    const clock=past?(t>151.22?'11:47':'11:46'):'11:42';
    R[clock].visible=true;R.tick.position.x=1.21*(2*(t%1)-1);
    const slam=cl((t-127.07)/.24)**3,release=q(153.88,.55);
    R.lid.rotation.z=past?release*1.4:1.36*(1-slam);
    R.latch.rotation.z=past?.74*q(153.75,.12):.68*(1-slam);
    light(1,0x32c5ff,2.33,1.45,3.12,-1.78);
    if(id==='12A'||id==='14A'){
      const down=id==='12A'?q(120.97,1.65):0;
      view(.19+3.65*down,4.72+1.87*down,1.16+4.99*down,0,4.72-2.43*down,-4.8+4.63*down,54+down*9);
      if(id==='12A'&&down<.49)g.root.visible=false;
    }else if(id==='12B'){
      view(3.5-p*.63,6.88,3.88-p*1.11,0,2.23,-.68,57);
    }else if(id==='12C'){
      const pull=q(128.63,3.83);
      if(t>128.6){
        Object.values(sets)[3].visible=false;set(9);
        R.tunnel.rotation.z=pull*3.65;
        cap.scale.setScalar(1-.98*pull);cap.position.y=-1.68*pull;
        g.root.scale.multiplyScalar(cap.scale.x);
        g.root.position.multiplyScalar(cap.scale.x).add(cap.position);
        g.root.visible=t<131.32;cap.visible=t<131.38;
      }
      overhead(1.72*(1-pull),8.73-1.4*pull-.19*bump(127.37,.06),1.12*(1-pull),0,1.76,-.49,60);
      if(t>127.61&&t<129.97){
        display('Override',V(.17*sin(55*t),3.2,-.4),.88);
        light(2,0xff163a,4+.9*sin(t*40),0,3.22,0)
      }
      fade=q(132.63,.69)
    }else if(id==='14B'){
      view(4.32,4.15+p*1.56,5.74-p*1.31,0,2.55,-.29,62);
      for(const [i,o] of R.mist.entries()){
        const v=cl((t-153.78-i*.049)/1.42);
        show(o,1.61-v*.82,2.53+v*(1.23+i%4*.42),-2+i*.37,0,1.77*sin(pi*v));o.visible=v>0&&v<1;
      }
    }else{
      const power=t>=157;
      const tear=q(162.35,.41);
      const focal=wp(g.faceMesh);
      const span=id==='15A'?mix(3.06,2.32,p):id==='15B'?2.44+.68*p:id==='15C'?3.68:3.36-.59*q(165.25,6.35);
      overhead(focal.x,focal.y+span,focal.z+.06,focal.x,focal.y,focal.z+(id==='15C'?.43:.02),48);
      if(power){
        flash=f===4710?1:f===4711?2:0;
        light(0,0xffa623,1.25+2.8*Math.exp(-dt*6)*(id==='15B'),-.89,3.56,-1.42);
        light(1,0x52bcff,.84,.93,3.69,-1.51)
      }
      if(id==='15C'){
        const pos=focal.clone().add(V(0,.84,.86));
        if(t<162.35){
          for(const o of R.breaks){at(o,pos,.51);o.quaternion.copy(C.quaternion)}
        }else{
          for(const [i,o] of R.breaks.entries()){
             at(o,pos.clone().add(V((i?1:-1)*tear*1.47,.05,tear*.21)),.51*(1-tear));
             o.quaternion.copy(C.quaternion);o.rotateZ(tear*(i?1:-1)*.63);o.visible=tear<1
          }
          if(t>=162.62)display('Error',pos,.55*(.76+.24*q(162.62,.22)))
        }
        for(const [i,o] of R.sparks.entries()){
          const age=t-162.35-(i%5)*.017;
          if(age<=0||age>.69)continue;
          const phase=i*2.4,r=age*(1.53+i%6*.53);
          at(o,pos.clone().add(V(r*cos(phase),.14,r*sin(phase)+age*age)),1-age/.7);
          o.quaternion.copy(C.quaternion);o.rotateZ(phase+pi/2)
        }
      }
    }
 }
 if(f===5204)fade=1;
 const [bg,sky,key,rim,hemi,power]=schemes[mode];
 const lights=[...RGB(bg),...RGB(sky),hemi,...RGB(key),power,5,11,6,...RGB(rim),1.31,-5,8,-8,...points.flatMap(([col,...v])=>[...RGB(col),...v])];
 return {id,lights,grade:[fade,flash,C.fov,0]}
}
