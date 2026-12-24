import * as T from 'three';
import {hua} from './score.mjs';
import {fighter,plant,tuck,arms,V,world,yaw} from './duel-rig.mjs';
import {first,last,beat} from './fight-score.mjs';
const {sin,cos,PI,min,max,abs}=Math,tau=2*PI,up=V(0,1,0);
const clamp=x=>min(1,max(0,x)),smooth=x=>(x=clamp(x),x*x*(3-2*x));
const phase=(a,b,x)=>smooth((x-a)/(b-a));
const sides=['L','R'];
const mix=(a,b,x)=>a.map((v,i)=>v+x*(b[i]-v));
const guard=[.38,.34,.05,1.58,.16,-.24],draw=[-.51,.17,.32,1.23,-.26,.41];
const punch=[1.46,.04,.03,.14,.11,.1];
function body(r,pos,heading,hip,twist,lean,bank,load,reach){
 r.root.position.copy(pos);r.root.rotation.set(0,heading+hip,0);
 r.torso.rotation.set(lean,twist,bank,'YXZ');
 r.head.rotation.set(-.71*lean-.065,-.73*(hip+twist),-.5*bank);
 arms(r,'L',mix(guard,[.82,.51,.2,1.32,-.38,.47],load));
 arms(r,'R',mix(mix(guard,draw,load),punch,reach));
 if(r.ribbon)r.ribbon.rotation.set(-.28-.42*abs(lean),0,bank*1.6+twist*.51);
}
function stance(r,x,z,heading){
 for(const s of sides){
   const k=s==='R'?1:-1;
   plant(r,s,yaw(heading,V(.65*k,0,-.22*k)).add(V(x,0,z)),heading+.1*k);
 }
}
function align(o,grip,vector){
 o.visible=true;
 o.quaternion.setFromUnitVectors(up,vector.clone().normalize());
 o.position.copy(grip).addScaledVector(up.clone().applyQuaternion(o.quaternion),.36);
}
function camera(S,eye,target,fov,roll=0){
 S.camera.position.copy(eye);S.camera.lookAt(target);
 S.camera.rotateZ(roll);S.camera.fov=fov;
}
function effects(S){
 const root=new T.Group();S.scene.add(root);root.visible=false;
 const line=new T.MeshBasicMaterial({color:hua?0xff6384:0x45cffe});
 const pearl=new T.MeshBasicMaterial({color:0xffecac});
 const add=(g,m,name)=>{
   const o=new T.Mesh(g,m);o.name=name;root.add(o);return o;
 };
 const cone=new T.ConeGeometry(1,1,6);
 const streaks=Array.from({length:9},(_,i)=>add(cone,i%3?line:pearl,'Velocity thread'));
 const rings=[line,pearl].map(m=>add(new T.TorusGeometry(1,.014,6,56),m,'Pressure edge'));
 const traces=Array.from({length:10},(_,i)=>add(cone,i%2?line:pearl,'Swept edge'));
 const history=[];
 function thread(o,a,b,w){
   o.visible=a.distanceTo(b)>.035;
   o.position.copy(a).lerp(b,.5);
   o.scale.set(w,a.distanceTo(b),w);
   o.quaternion.setFromUnitVectors(up,b.clone().sub(a).normalize());
 }
 return {root,reset(){
   root.visible=true;
   for(const o of root.children)o.visible=false;
 },rush(a,b,u){
   for(const [i,o] of streaks.entries()){
     const offset=V(.99*cos(i*2.4),1.91+1.5*sin(i*2.4),.69*sin(17*i));
     const x=a.clone().add(offset),y=b.clone().add(offset);
     thread(o,x.clone().lerp(y,clamp(1.5*u-.89+i%3*.07)),x.lerp(y,clamp(u*1.8-i%3*.08)),.018+.008*(i%3));
   }
 },wave(p,t,ground){
   for(const [i,o] of rings.entries()){
     const u=(t-i)/(ground?11:6);
     if(u<0||u>1)continue;
     o.visible=true;o.position.copy(p);
     if(ground){o.rotation.set(PI/2,0,0);o.position.y=.075}
     else o.quaternion.copy(S.camera.quaternion);
     o.scale.setScalar((ground?4.6:1.31)*(.18+.82*(1-(1-u)**2)));
   }
 },trail(a,b,enabled){
   if(!enabled){history.length=0;return}
   history.unshift([a,b]);history.length=min(6,history.length);
   for(let i=1;i<history.length;i++){
     for(const j of [0,1])thread(traces[2*i-2+j],history[i-1][j],history[i][j],(.076-j*.031)*(6-i)/5);
   }
 }};
}
export function prepare(S){
 const r=fighter(hua?S.CHARS.hero_mount_hua:S.CHARS.hero_hunter);
 S.scene.add(r.root);
 const fx=effects(S);
 const blade=hua?S.PROPS.mount_hua_sword.clone():null;
 if(blade){
   S.scene.add(blade);blade.visible=false;
   blade.traverse(o=>{if(o.isMesh){o.material=o.material.clone();o.material.color.setHex(0x845343)}});
 }
 return {r,fx,blade};
}

export function fight(S,state,f,burst){
 const {r,fx,blade}=state;
 r.root.visible=fx.root.visible=false;
 if(blade)blade.visible=false;
 if(hua){
   // Follow the duel downhill, clear the near row of braziers for the tracking camera.
   const active=f>=first&&f<=last;
   S.SETS[9].position.z=active?8.3:0;
   for(const o of S.SETS[9].children){
     if(['Torch flame','Brazier base','Fire bowl'].includes(o.name)&&o.position.x>0){
       o.userData.lane??=o.position.x;
       o.position.x=o.userData.lane+(active?8:0);
     }
   }
 }
 if(f<first||f>last)return;
 fx.reset();r.root.visible=true;
 const B=beat(f);
 S.REFS.design.burst.visible=false;
 S.accentPoint.intensity=0;
 function contact(key,p,power=1,floor=false){
   const dt=B.at-key;
   const tag=B.index*100+key;
   if(dt>=0&&dt<0.75&&state.lastOriginTag!==tag){state.origin=p.clone();state.lastOriginTag=tag;}
   if(dt<0||dt>10||!state.origin)return;
   burst((f-dt)/30,state.origin,power);
   fx.wave(state.origin,dt,floor);
   const jolt=dt<2?0:sin((dt-1)*2.1)*Math.exp(-.44*(dt-2))*power;
   S.camera.translateY(.13*jolt);S.camera.rotateZ(.018*jolt);
 }
 if(hua)mountain(S,r,fx,blade,B,contact);
 else arena(S,r,fx,B,contact);
}

function mountain(S,r,fx,sabre,B,contact){
 const {CHARS:A,PROPS:P,REFS:R}=S;
 const {index:i,time:t,mix:m}=B;
 const enemy=i===0?A.sol2:A.sol3,blade=P.mount_hua_sword;
 A.hero_mount_hua.root.visible=A.blade_soldier.root.visible=false;
 A.sol2.root.visible=A.sol3.root.visible=false;
 A.master_tom.root.visible=P.tom_sabre.visible=false;
 R.warHuaArc.visible=R.warTomArc.visible=R.warShock.visible=false;
 // Keep the first line behind the two-fighter lane during the reverse angles.
 for(const {row,enemy} of R.design.rows)if(enemy)row.position.z-=10.3;
 enemy.root.visible=true;
 enemy.root.position.set(0,0,3);
 enemy.root.rotation.set(0,i===0?PI:0,0);
 enemy.torso.rotation.set(0,0,0);
 enemy.armR.rotation.x=-.86;enemy.armL.rotation.x=-.59;
 const hand=()=>world(r.handR);
 const grip=()=>world(enemy.handR);
 const edge=()=>blade.localToWorld(V(0,3,0));
 function sword(dir){align(blade,hand(),dir)}
 function track(){fx.trail(edge(),blade.localToWorld(V(0,2.4,0)),r.root.visible)}
 if(i===0){
   const turn=m([0,0,0,0,0,0,.43,1,1,1,1,1,1,1])*PI;
   const sweep=m([0,.08,.41,.64,.64,.81,.87,.44,0,.32,.88,.88,1,.53],1.3);
   const twist=m([0,.26,.12,-.22,-.22,-.43,-.5,-.1,.56,.16,-.59,-.59,-.77,0],.68);
   const hip=m([0,.12,.04,-.11,-.11,-.2,.11,.04,.28,-.03,-.3,-.3,-.31,0]);
   const dy=m([1.78,1.48,1.56,1.77,1.77,1.57,2.22,1.58,1.46,1.63,1.72,1.72,1.64,1.78]);
   const orbit=V(-3.45*sin(turn),dy,3-3.45*cos(turn));
   body(r,orbit,turn,hip,twist,.2+.11*sin(turn),-.27*sin(turn),1-sweep,.74*sweep);
   if(t<=17||t>=28)stance(r,0,t<=17?-.45:6.45,t<=17?0:PI);
   else {
     tuck(r,'L',1.41,1.22,.14);tuck(r,'R',-.44,1.22,.18);
   }
   const bind=V(.41,4.19,1.17),back=V(.08,3.09,3.51);
   const clash=phase(5,11,t)-phase(13,18,t);
   const cut=phase(32,37,t)-phase(39,44,t);
   const u=phase(8,11,t),throwBack=phase(39,51,t);
   enemy.armR.rotation.set(-2.38+1.29*u+.64*phase(13,20,t),0,.16+.76*phase(13,20,t));
   enemy.root.position.z-=throwBack*3.6;
   enemy.root.position.y=1.74*sin(throwBack*PI);
   enemy.torso.rotation.x=.17*u-.38*phase(13,27,t)+.85*throwBack;
   enemy.head.rotation.y=.66*phase(20,35,t);
   align(sabre,grip(),V(.28,1.28-1.46*u,-.81).lerp(bind.clone().sub(grip()).normalize(),clash));
   const dir=yaw(turn,V(1.21-2.41*sweep,1.28-sweep,1.04));
   sword(dir.lerp(bind.clone().sub(hand()).normalize(),clash).lerp(back.clone().sub(hand()).normalize(),cut));
   const cam=phase(13,33,t);
   camera(S,V(11.3-.45*cam,4.76+9.14*sin(cam*PI),4.76-3.72*cam),
     V(0,2.85,1.61+2.84*cam),62,.06*sin(cam*PI));
   contact(11,bind,.7);contact(37,back,.9);
   track();
 }else if(i===1){
   // Pivot about the left sole, never about the body's centre.
   const a=m([0,-.58,.74,3.71,6.28,6.28,6.68,tau]);
   const coil=m([0,.51,-.21,-.57,-.21,-.21,.32,0],.65);
   const lean=m([.18,.34,.07,-.16,-.46,-.46,-.3,.18],.61);
   const load=m([0,1,.89,.4,.14,.14,.6,0],1.4);
   const heading=PI+a;
   const anchor=V(.65,0,5.54);
   const pos=anchor.clone().add(yaw(heading,V(.65,m([1.76,1.51,1.62,1.78,1.89,1.89,1.67,1.75]),-.22)));
   body(r,pos,heading,0,coil,lean,.31*sin(a*.4),load,.12);
   plant(r,'L',anchor,heading-.1);
   const raise=m([1.32,1.77,1.84,1.97,1.95,1.95,1.72,1.38],.35);
   const fold=m([.7,1.35,1.84,1.52,.09,.09,1.44,.81],.58);
   tuck(r,'R',raise,fold,m([0,-.1,.18,.32,.29,.29,.11,0]));
   if(t===0||t===22)plant(r,'R',V(-.65,0,5.98),PI+.1);
   enemy.root.position.z=3.33-.52*phase(15,22,t);
   enemy.torso.rotation.x=-.39*phase(15,19,t);
   enemy.head.rotation.z=-.25*phase(15,21,t);
   sword(yaw(heading,V(1.06,-.22,-.67)));
   const heel=r.ankleR.localToWorld(V(0,-.39,.05));
   camera(S,V(11.23,2.4+1.2*phase(0,14,t),6.31),V(0,2.65,4.87),65,-.057);
   contact(13,heel,1.04);
   fx.trail(heel,world(r.ankleR),t>=5&&t<19);
 }else if(i===2){
   const behind=t>=10;
   const z=m([5.76,5.76,5.17,4.39,.08,.08,.08,.08,.08,.08]);
   const hip=m([0,.16,-.06,-.19,.21,.34,-.12,-.27,-.27,0]);
   const twist=m([0,.23,.17,-.1,.22,.44,-.04,-.56,-.56,0],.65);
   const reach=m([0,0,.33,.42,.02,0,.27,1,1,0],1.3);
   const dy=m([1.75,1.45,1.84,2.06,1.56,1.46,1.59,1.72,1.72,1.77]);
   body(r,V(0,dy,z),behind?0:PI,hip,twist,.19+.17*reach,-.17*reach,1-reach,reach);
   if(t<=3||behind)stance(r,0,z,behind?0:PI);
   else {tuck(r,'L',1.55,1.56);tuck(r,'R',-.83,.88)}
   r.root.visible=blade.visible=t<7||behind;
   enemy.root.position.z=2.81+.6*phase(3,10,t)+.33*phase(18,23,t);
   enemy.head.rotation.y=-.74*phase(8,16,t);
   enemy.torso.rotation.x=-.39+.39*phase(0,10,t)+.33*phase(18,23,t);
   if(r.root.visible)sword(yaw(behind?0:PI,V(1-reach,-.4+1.48*reach,-.77)));
   fx.rush(V(0,0,5.76),V(0,0,.08),clamp((t-3)/11));
   camera(S,V(10.8,4.43,4.67-3.4*phase(3,16,t)),V(0,2.91,4.29-2.91*phase(4,15,t)),62,.04);
   contact(16,hand(),.84);
 }else{
   aerial(S,r,enemy,B,fx,contact,sword);track();
 }
}


function aerial(S,r,e,B,fx,contact,sword){
 const {mix:m,time:t}=B;
 const height=m([1.77,1.25,1.48,1.83,1.83,1.32,4.7,8.61,9.36,8.91,8.48,8.48,3.32,3.32,1.37,1.26,1.63]);
 const z=m([.08,.08,.08,.08,.08,.08,.62,1.64,2.03,2.23,2.53,2.53,3.45,3.45,4.14,4.14,4.14]);
 const turn=m([0,.25,-.03,-.21,-.21,.19,.07,-.28,.26,.08,-.32,-.32,-.21,-.21,-.08,.06,0]);
 const twist=m([0,.51,.35,-.57,-.57,-.44,-.07,.35,.66,.14,-.63,-.63,-.49,-.49,-.18,.13,0],.69);
 const lean=m([.19,.53,.29,-.21,-.21,.57,.42,.07,-.3,.13,.63,.63,.94,.94,.58,.79,.21],.65);
 const lift=m([.32,-.46,.25,1.69,1.69,2.21,1.22,2.36,2.92,2.7,1.08,1.08,.22,.22,.23,.11,.38],1.25);
 const flex=m([1.58,1.31,.56,.14,.14,.45,1.35,.7,.32,.15,.21,.21,.15,.15,.73,.95,1.58],1.26);
 const load=m([0,1,.61,.1,.1,.23,.8,.39,.22,.38,.87,.87,.94,.94,1,.75,0],1.21);
 body(r,V(0,height,z),0,turn,twist,lean,.26*twist,load,0);
 arms(r,'R',[lift,.24,.11+.22*load,flex,.14*lift-.27,.51*twist]);
 if(t<=16||t>=51)stance(r,0,z,0);
 else if(t===17||t===49||t===50){
   const lift=t===17?.15:t===49?.31:.14;
   plant(r,'L',V(-.63,lift,z+.31),-.16);
   plant(r,'R',V(.63,lift,z-.35),.16);
 }
 else {
   const fold=sin(PI*(t-16)/35);
   tuck(r,'L',.56+1.11*fold,1.16+.59*fold,.04+.19*fold);
   tuck(r,'R',.44-.92*fold,.87+.68*fold,.26*fold);
 }
 const rise=phase(12,29,t),fall=clamp((t-38)/6)**2,land=phase(47,57,t);
 e.root.position.set(0,5.37*rise-4.61*fall+.4*sin(PI*land),3.74+.34*rise+1.54*fall+1.03*land);
 e.torso.rotation.x=.33*(1-phase(0,10,t));
 e.root.rotation.x=1.47*rise+.1*fall;
 e.legR.rotation.x=-.62*rise*(1-fall);
 e.legL.rotation.x=.31*rise*(1-fall);
 e.armL.rotation.x=-.59-1.89*rise;e.armR.rotation.x=-.86-1.41*rise;
 const grip=world(r.handR),point=e.torso.localToWorld(V(0,.51,-.48));
 const strike=phase(6,10,t)-phase(12,16,t)+phase(31,36,t)-phase(38,45,t);
 const dir=V(.41+.5*twist,sin(lift-.64),cos(lift-.64)).normalize().lerp(point.clone().sub(grip).normalize(),strike);
 dir.lerp(V(.75,.17,.69),phase(45,54,t));
 sword(dir);
 const y=phase(15,30,t)-phase(38,46,t),pan=phase(16,45,t),wide=phase(12,28,t);
 camera(S,V(11.7+3.8*wide,3.1+6.65*y+6.13*pan,4.76+6.03*wide),V(0,2.73+4.95*y,1.42+2.51*wide+2.26*pan),65,.055*sin(PI*pan));
 contact(10,point,.88);contact(36,point,.84);contact(44,V(0,.1,7.44),1.29,true);
 if(t>=16&&t<=26)fx.rush(V(0,0,0),V(0,7,1.7),(t-16)/10);
}


function arena(S,r,fx,B,contact){
 const {index:i,mix:m,time:t,frame}=B;
 const {GK:g,PROPS:P,REFS:R}=S;
 S.CHARS.hero_hunter.root.visible=false;
 S.palmFlame1.visible=false;
 R.garyAura.group.visible=false;
 const clock=frame-first;
 const cleaver=P.goblin_cleaver;
 const heavy=i===7;
 const core=()=>world(g.chestCore);
 const yawKing=.23*(phase(13,19,clock)-phase(26,30,clock))-.21*(phase(26,31,clock)-phase(36,46,clock));
 g.root.position.set(0,0,-6.5+5*phase(0,48,clock));
 g.root.rotation.set(.16,yawKing,0,'YXZ');
 R.goblinAura.group.position.copy(g.root.position);
 g.armR.rotation.x=-1.65-.76*(phase(3,13,clock)-phase(18,25,clock));
 g.armL.rotation.x=-1.45-.51*(phase(15,27,clock)-phase(30,40,clock));
 g.head.rotation.y=.76*yawKing;
 // His near gauntlet swings wide after the feint, exposing the core.
 const open=phase(39,53,clock)-phase(97,101,clock);
 g.armL.rotation.x+=1.72*open;
 g.armL.rotation.z=-.42*open;
 if(i<4){
   const spots=[[0,7.8],[0,3.35],[3.16,3.35],[-1.64,3.35],[-1.64,5.73]];
   const [x,z]=spots[i],[ex,ez]=spots[i+1],dx=ex-x,dz=ez-z;
   const u=m([0,0,.24,1,1,1,1]);
   const drive=m([0,-.33,.84,1,1,.26,0],.7);
   const power=m([0,-.28,.3,.98,.98,.43,0],1.35);
   const h=m([1.77,1.43,2.09,1.62,1.62,1.49,1.77]);
   const heading=PI;
   const k=i%2?1:-1;
   const pos=V(x+dx*u,h,z+dz*u);
   body(r,pos,heading,-.16*k*drive,-.27*k*drive,.18-.083*dz*drive,.112*dx*drive,.44+.54*power,0);
   arms(r,'R',mix(guard,i%2?draw:[1.13,.43,.29,.85,-.23,.68],power));
   arms(r,'L',mix(guard,i%2?[1.08,.38,.16,1.1,-.34,.4]:draw,power));
   if(t<=2||t>=7)stance(r,pos.x,pos.z,heading);
   else{
     tuck(r,i%2?'R':'L',1.51,1.56,.24);
     tuck(r,i%2?'L':'R',-.72,1.13,.31);
   }
   fx.rush(V(x,0,z),V(ex,0,ez),clamp((t-2)/9));
   const move=phase(0,48,clock);
   camera(S,V(-7.8+3.5*move,8.41+6.67*sin(PI*move),15.26),V(.61*pos.x,3.4,1.77+.32*pos.z),63,.027*dx*drive);
   if(t>=7)fx.wave(V(ex,.07,ez),t-7,true);
 }else{
   // A rising jab off the last brake, straight cross, bent-arm hook and a heavy return.
   const k=i%2?1:-1,side=k>0?'R':'L';
   const hip=m([0,-.23,-.04,.31,.31,.19,0]);
   const twist=m([0,-.45,-.29,.53,.53,.61,0],.67);
   const drive=m([0,-.13,.21,1,1,1.14,0],1.34);
   const lean=m([.18,.04,.25,heavy?.35:.16,heavy?.35:.16,.32,.18],.69);
   const coil=m([0,1,.72,.18,.18,.32,0],1.14);
   const reaction=m([0,0,0,0,0,1,0]);
   const travel=phase(3,7,clock-48);
   const recoil=heavy?phase(10,14,t):0;
   const y=5.26+.16*sin((clock-48)*.12);
   const pos=V(-1.64,1.77,5.73).lerp(V(0,y,4.28),travel);
   if(i===4)pos.y-=.36*(phase(0,3,t)-phase(3,7,t));
   pos.lerp(V(0,1.77,7.8),recoil);
   body(r,pos,PI,-k*hip,-k*twist,lean,-k*twist*.34,coil,0);
   const extension=i===6?[1.21,.73,.54,.93,-.28,.46]:heavy?[1.81,-.1,.08,.08,-.16,.73]:[1.58,.01,.08,.13,.16,.37];
   arms(r,side,mix(mix(guard,draw,coil),extension,drive));
   arms(r,k>0?'L':'R',mix(guard,[.21,.59,.35,1.78,-.31,.56],drive));
   const hand=()=>world(r['hand'+side]);
   g.torso.rotation.set(-reaction*(heavy?.19:.09),k*.12*reaction,k*.04*reaction);
   g.head.rotation.x=-.24*reaction;
   const target=core().add(V(-.19*k,.19*(i-5),.61));
   const lock=clamp(drive);
   r.root.position.addScaledVector(target.clone().sub(hand()),lock*(heavy?1-recoil:1));
   if((i===4&&t<=3)||(heavy&&t>=13.99))stance(r,r.root.position.x,r.root.position.z,PI);
   else {
     const scissor=sin((clock-48)*.126);
     tuck(r,'L',.43+.97*scissor,1.21+.41*scissor,.23*scissor);
     tuck(r,'R',.43-.97*scissor,1.21-.41*scissor,-.23*scissor);
   }
   const u=phase(48,98,clock),zoom=phase(48,55,clock)-recoil;
   camera(S,V(-14.7+2.77*zoom,6.47+3.98*u,9.6-4.41*u),V(0,4.84+2.53*zoom,3.8-1.13*zoom),66-6*zoom,-.05*k*drive);
   contact(heavy?8:7,target,heavy?1.21:.64);
   fx.trail(hand(),world(r['elbow'+side]),t>=3&&t<=11);
 }
 const handle=world(g.handR);
 cleaver.rotation.set(.34+.68*phase(17,25,clock)-.68*phase(27,39,clock),.1+yawKing,-.15);
 cleaver.position.copy(handle).addScaledVector(up.clone().applyQuaternion(cleaver.quaternion),.8);
}
