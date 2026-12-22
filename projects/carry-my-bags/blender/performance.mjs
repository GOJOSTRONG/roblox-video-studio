// Additional staging in the native cut. Three coordinates are in original rig units.
import * as T from 'three';
const V=(...v)=>new T.Vector3(...v), point=o=>o.getWorldPosition(V());
const clamp=x=>Math.min(1,Math.max(0,x)), smooth=x=>(x=clamp(x),x*x*(3-2*x));
const Y=V(0,1,0),mix=T.MathUtils.lerp;
const rest=new Map(),shards=new Map();
let release,contact,launch;
function save(o){
  if(!rest.has(o))rest.set(o,o.position.clone());
  o.position.copy(rest.get(o));
}
// Distance-driven gait. The supporting leg retracts at the root's travel speed.
// Shorten the swing and return both hips to neutral as the actor settles.
function stride(p,d,len,n,phase=0){
  const step=len/n, s=d/step, weight=Math.min(1,s*2,(n-s)*2);
  const cycle=s+phase;
  for(const [i,leg] of [p.legL,p.legR].entries()){
    const u=(cycle+i)%2, swing=u>1?Math.sin((u-1)*Math.PI):0;
    const reach=step*(u<=1?.5-u:smooth(u-1)-.5)*weight;
    const a=-Math.asin(reach/2);
    leg.rotation.x=a;
    leg.position.y=2*Math.cos(a)+Math.abs(Math.sin(a))*.56+.05*Math.sin(a)+swing*.20-p.root.position.y;
  }
  const roll=Math.sin(cycle*Math.PI)*weight;
  p.torso.rotation.z=.035*roll;
  p.head.rotation.z=-.024*roll;
  if(p.sashPivot)p.sashPivot.rotation.z=.12*Math.sin(cycle*Math.PI-.65)*weight;
}
export function direct(S,t,f){
  const {CHARS:C,PROPS:P,activeShotLabel:L,camera:cam,activeFocalTarget:aim}=S;
  const h=C.hero_hunter,m=C.hero_martial,b=C.hunter_leader,c=C.enemy_captain;
  const ease=(start,dur)=>smooth((t-start)/dur);
  function frame(x,y,z,ax,ay,az,fov){
    cam.position.set(x,y,z);aim.set(ax,ay,az);cam.lookAt(aim);cam.fov=fov;
  }
  for(const p of Object.values(C)){
    save(p.legL);save(p.legR);
    if(!p.root.visible||p===C.towering_monster||p===C.red_master)continue;
    if((p===h||p===m)&&p.root.parent===S.scene&&Math.abs(p.root.rotation.x)<.3){
      p.head.rotation.z+=.014*Math.sin(2.5*t);
      p.torso.position.y+=.018*Math.sin(2.65*t-.45);
    }
  }
  if(L==='04A')stride(h,5.2-h.root.position.z,4.35,5);
  if(L==='07A'){
    stride(m,m.root.position.x+5.2,4,5);
    stride(C.noble_guard,5.8-C.noble_guard.root.position.x,3.5,4,.4);
  }
  if(L.startsWith('10')){
    stride(m,4.8-m.root.position.z,2.6,2);
    stride(C.guard2,C.guard2.root.position.z+5.8,15.6,18,.55);
    stride(C.noble_guard,C.noble_guard.root.position.z+4.5,16,17);
  }
  if(L==='13B')stride(h,7.2-h.root.position.z,9.75,9);
  if(['01B','01C'].includes(L))cam.fov+=4;
  if(L==='02A')frame(.8,4.6,16.9,.15,2,.2,61);
  if(L==='02A'||L==='02B'){
    const sw=P.stained_blade;
    const stroke=(h.armR.rotation.x+1)*1.6;
    h.armL.rotation.set(-1.19,0,.12);
    h.armR.rotation.set(-1.08,0,-.24-stroke*.58);
    const glove=point(h.handR), grip=point(h.handL);
    const line=glove.clone().sub(grip).normalize();
    sw.quaternion.setFromUnitVectors(Y,line);
    sw.position.copy(grip).addScaledVector(line,.36);
    const cloth=P.cave_meal_props.getObjectByName('Meal_Cloth');
    if(cloth)cloth.position.copy(P.cave_meal_props.worldToLocal(glove.add(V(0,-.16,.16))));
    if(L==='02B')frame(2.22,4.42,7.57,2.98,2.51,1.78,60);
  }
  if(L==='03A'||L==='03B')cam.fov+=7;
  if(L==='04A')frame(2.15,4.18,9.4-ease(29.7,4.1)*1.8,-.24,2.18,-.35,59);
  if(L==='04B')frame(5.86,5.7,-4.4,0,2.58,-1.25,69);
  if(L==='04C'||L==='12A'){
    const x=P.game_capsule.position.x;
    frame(x+5,8.25,-4.4,x,2.15,0,64);
  }
  if(L==='05A')frame(5,cam.position.y+1.22,3,0,1.95,-.76,57);
  if(L==='06C'){
    S.accentPoint.position.set(-.8,6.8,1.9);
    S.accentPoint.intensity=2.7;
    m.head.rotation.x=.25;
  }
  if(L==='07A'||L==='07B'||L==='08A'||L==='08B')cam.fov+=10;
  if(L==='09B')frame(-10.5,3.66,2.1,.5,2.57,-1.2,59);
  // The training pine belongs to the plateau outside the cave.
  for(const o of S.SETS[9].children){
    if([0x1e3c2a].includes(o.material?.color?.getHex()) || (o.position.x===-5.6&&o.position.z===-2.4))
      o.visible=!(L==='09C'||L==='09D');
  }
  if(L==='09C'||L==='09D'){
    C.red_master.root.position.set(3.6,0,-4.4);
    const kick=cam.position.y-4.1;
    frame(-8.5,4.35+kick,2.1,-.2,2.39,-.66,65);
    if(L==='09D'){
      const hit=ease(78.94,.168)*(1-ease(80.18,.35));
      m.torso.rotation.x=.35*hit;
      m.torso.rotation.y-=hit*.68;
      m.armR.rotation.x+=hit*.38;
      m.armR.rotation.z=-.39*hit;
      S.palmFlame1.position.copy(point(m.handR)).add(V(0,-.03,-.26));
    }
  }
  if(L==='10A')frame(1.45,6.8,19.45,0,3,-3.5,64);
  if(L==='10B')frame(1.35,2.65,m.root.position.z+8,0,2.55,m.root.position.z-2,61);
  if(L.startsWith('11')){
    // Keep the witness outside the silhouette of the shattering steel.
    C.noble_guard.root.position.z=-5.4;
  }
  if(L==='11A'||L==='11C'){
    const shake=L==='11C'?cam.position.y-3.90:0;
    frame(12.35+shake,4.22+shake,2.15,.12,2.99,0,59);
  }
  if(L==='12B'){
    h.armR.rotation.z=-.32;
    const grip=point(h.handR);
    for(const [i,fire] of [S.palmFlame1,S.palmFlame2].entries()){
      fire.position.copy(grip).add(V(i?-.17:.04,.4+fire.scale.x*.59,.07));
      fire.scale.multiplyScalar(1.52);
    }
    S.warmPoint.position.copy(grip).add(V(0,.7,.3));
    frame(4.62,4.36,5.8,1.9,3.74,.1,52);
  }
  if(L==='12C'){
    const pan=ease(102.24,.42);
    frame(cam.position.x+.65,cam.position.y+.48,4.4,1.87+pan*.75,aim.y,-3,54);
    S.REFS.sc12WindowShadow.position.y+=.25;
    for(const [j,sil] of S.REFS.sc12FleeSil.entries()){
      sil.position.y=3.28+.046*Math.sin(t*24+j);
      sil.rotation.z=.18;
      sil.children.forEach((ch,i)=>{if(i>0)ch.rotation.z=(i<3?1:-1)*Math.sin(t*19+j)*(i%2?.62:-.62)});
    }
  }
  if(L==='13C'){
    S.palmFlame1.rotation.x=-.5;
    S.palmFlame1.scale.multiplyScalar(1.48);
    S.palmFlame1.position.copy(point(h.handR)).add(V(0,.27,-.45));
    frame(1.14,3.72,-8.6,-.41,3.44,-2.78,54);
  }
  if(L==='13D'){
    const extension=.29*(1-ease(116.55,.58));
    h.torso.position.z+=extension;
    S.palmFlame1.position.z-=extension;
    cam.fov=61;
    const fall=ease(116.5,.44);
    const monster=C.towering_monster;
    if(t>=116.8845){
      const time=t-116.8845,u=clamp(time/.87);
      const from=point(monster.chestCore);
      const destination=V(.35,.38,1.55);
      const core=P.monster_core;
      const bounce=Math.max(0,(u-.55)/.45);
      core.position.copy(from).lerp(destination,1-(1-u)**1.45);
      core.position.y=mix(from.y,.38,clamp(u/.55))+
          1.05*Math.sin(Math.PI*clamp(u/.55))+.26*Math.sin(bounce*2*Math.PI)**2*(1-bounce);
    }
    aim.x-=.74*fall;aim.y+=.76*(1-fall);
    cam.lookAt(aim);
  }
  if(L==='14A')frame(1.22,2.70,1.46,-3.2,2.93,3.4,59);
  if(L==='InsertF')frame(2.07,1.08,.46,.32,.88,1.58,54);
  if(L==='14B')cam.fov=59;
  if(L==='14C')frame(.3,3.7,7-ease(132.65,1)*.53,.45,3.92,.3,50);
  if(L==='14D')frame(4.65,5.9,9.72-ease(136,2)*1.4,.22,1.54,0,57);
  if(L==='01A'){
    // Hang the bag from Briggs's right hand until release.
    const lift=ease(2.2,.38);
    b.armR.rotation.z=-.28+.58*lift;
    b.torso.rotation.y+=.22*lift;
    const bag=P.heavy_pack;
    bag.position.copy(point(b.handR)).add(V(-.2+.24*lift,-.68,.49));
    release=bag.position.clone();
    const u=ease(.39,.55);
    frame(mix(2.05,2.8,u)+.82*lift,mix(1.1,3.3,u),mix(4.9,7.96,u),2.42+.58*lift,mix(.18,3.68,u),.48,mix(46,48,u));
  }
  if(L==='01B'&&t<3.03){
    const u=clamp((t-2.65)/.38),bag=P.heavy_pack;
    h.armL.rotation.z=.35*smooth(u);h.armR.rotation.z=-.35*smooth(u);
    h.armL.rotation.x=h.armR.rotation.x=mix(-.18,-.97,smooth(u));
    bag.position.copy(release).lerp(V(0,2.88,3.84),u);
    bag.position.y+=1.68*u*(1-u);
    bag.rotation.x=-.42*Math.sin(u*Math.PI)+u*.14;
  }
  if((L==='01B'&&t>=3.03)||L==='01C'||L==='InsertA'){
    const bag=P.heavy_pack;
    h.armL.rotation.z=.35;h.armR.rotation.z=-.35;
    const give=ease(3.03,.10)*(1-ease(3.21,.36));
    h.armL.rotation.x=h.armR.rotation.x=-.97+.19*give;
    const mid=point(h.handL).lerp(point(h.handR),.5);
    bag.position.copy(mid).add(V(0,-.06,.06));
    if(L==='InsertA')frame(.96,3.38,5.62,.36,bag.position.y+.18,bag.position.z+.42,35);
  }
  if(L==='06C'){
    // Bisect the true view/reflection angle at the bronze disc for a Cycles mirror.
    const mirror=P.bronze_mirror, center=mirror.position.clone().add(V(0,2.86,0));
    const toward=point(m.headMesh).sub(center).normalize().add(cam.position.clone().sub(center).normalize()).normalize();
    mirror.quaternion.setFromUnitVectors(V(0,0,1),toward);
    mirror.position.copy(center).sub(V(0,2.86,0).applyQuaternion(mirror.quaternion));
  }
  if(L.startsWith('11')){
    const sword=P.shatter_blade,hand=point(c.handR),palm=point(m.handL);
    const u=ease(91.29,.30),stop=92.2493;
    if(t<stop){
      const line=palm.clone().sub(hand).normalize();
      const held=new T.Quaternion().setFromUnitVectors(Y,line);
      sword.quaternion.slerp(held,u);
      contact=sword.quaternion.clone();
    }else sword.quaternion.copy(contact).multiply(new T.Quaternion().setFromAxisAngle(V(1,0,0),-.48*ease(stop,.82)));
    sword.position.copy(hand).add(V(0,.42,0).applyQuaternion(sword.quaternion));
    sword.updateMatrixWorld(true);
    if(t<stop)launch=sword.matrixWorld.clone();
    for(let i=0;i<18;i++){
      const piece=sword.getObjectByName('Shard_'+i);
      if(!shards.has(i))shards.set(i,piece.position.clone());
      if(t<stop)continue;
      const origin=shards.get(i).clone().applyMatrix4(launch);
      const vy=1.2+(i%4)*.76,dt=t-stop,angle=i*2.4, speed=2.5+.55*(i%5);
      const land=(vy+Math.sqrt(vy*vy+40*(origin.y-.055)))/20;
      const flying=Math.min(dt,land),bounce=Math.max(0,dt-land);
      const run=speed*(flying+.085*(1-Math.exp(-bounce*11)));
      origin.add(V(Math.cos(angle)*run,vy*flying-10*flying*flying+.15*Math.abs(Math.sin(bounce*21))*Math.exp(-bounce*10),Math.sin(angle)*run));
      piece.position.copy(sword.worldToLocal(origin));
      const spin=new T.Quaternion().setFromEuler(new T.Euler(flying*(9+i),flying*7,flying*12));
      spin.slerp(new T.Quaternion().setFromEuler(new T.Euler(Math.PI/2,0,angle)),smooth((dt-land+.125)/.125));
      piece.quaternion.copy(sword.quaternion).invert().multiply(spin);
    }
    if(L==='11B'){
      const at=hand.lerp(palm,.72);
      frame(at.x+4.45,at.y+.96,at.z+.51,at.x,at.y,at.z,47);
    }
  }
  if(L==='14B'||L==='14C'){
    // A dipping shoulder brings the socket to the core. Carry it in grip space.
    const reach=ease(127.67,.46)*(1-ease(128.18,.46)),core=P.monster_core;
    const lean=new T.Quaternion().setFromEuler(new T.Euler(.65,-1.20,-1.14,'YXZ'));
    h.torso.quaternion.slerp(lean,reach);
    const floor=V(.35,.38,1.55);
    const local=floor.clone().add(V(.32,-.08,-.18)).sub(h.root.position).sub(h.torso.position)
      .applyQuaternion(lean.clone().invert()).sub(h.armR.position).normalize();
    const arm=new T.Quaternion().setFromUnitVectors(h.handR.position.clone().normalize(),local);
    const raise=ease(128.18,.55);
    const showcase=new T.Quaternion().setFromUnitVectors(h.handR.position.clone().normalize(),
      V(-1.03+.08*ease(129.77,.65),-.78,.95).normalize());
    h.armR.quaternion.slerp(arm,reach).slerp(showcase,raise);
    if(L==='14B'){
      aim.x+=.07*raise;aim.y+=.20*raise;
      cam.lookAt(aim);
    }
    const grip=point(h.handR).add(V(-.32,.08,.18));
    const correction=floor.clone().sub(grip).multiplyScalar(reach**8);
    h.torso.position.add(correction);
    core.position.copy(t<128.13?floor:grip.add(correction));
  }
}
