import {fight} from './duel.mjs';
import {design} from './design.mjs';
import * as T from 'three';
import {score,hua,legacy} from './score.mjs';
legacy.segments.push({id:'e1_s03_slam',start:-.3,end:5});
legacy.drops.pull=[5,5];
export function dress(S){
 design(S);
 if(hua)S.CHARS.hero_mount_hua.root.traverse(o=>{if(o.material?.name==='HeroMountHua_Robe')S.REFS.design.robe=o.material});
 S.CHARS.hero_hunter.root.traverse(o=>{
   const color={HeroHunter_HairSh:0xb87724,HeroHunter_HairMain:0xedb64b,HeroHunter_HairHi:0xffda78}[o.material?.name];
   if(color!==undefined)o.material.color.setHex(color);
 });
 for(const ch of Object.values(S.CHARS))ch.root.traverse(o=>{if(o.name.endsWith('_Hair'))o.position.y+=.083});
}
export function direct(S,t,f,duel){
 action(S,t,f,duel);
 const fps=score.fps||30;
 const fl=fps>=50?[1,1,2,2,0]:[1,2,0];
 for(const end of hua?[134]:[141,158]){
   const df=f-Math.round(end*fps);
   if(df>=0&&df<fl.length)S.gradePass.uniforms.uImpactFlash.value=fl[df];
 }
}
const {sin,cos,PI,abs,max,min}=Math,V=(...v)=>new T.Vector3(...v),wp=o=>o.getWorldPosition(V());
const cl=x=>max(0,min(x,1)),ease=x=>(x=cl(x),x*x*(3-2*x));
function action(S,t,f,duel){
 const {camera:C,PROPS:P,CHARS:A,REFS:R,GK:g,SETS:B}=S,{design:D}=R;
 const {hero_mount_hua:m,hero_hunter:h,blade_general:j,master_tom:tom,hunter_leader:b}=A;
 const shot=score.shots.findLast(s=>f>=s.frame),id=shot.id,p=ease((t-shot.start)/(shot.end-shot.start));
 const q=(a,d)=>ease((t-a)/d),hit=(a,d)=>Math.exp(-(((t-a)/d)**2));
 function view(x,y,z,a,b,c,lens=56){C.position.set(x,y,z);C.fov=lens;C.lookAt(a,b,c)}
 function follow(o,x,y,z,lens=54,dy=0){const a=wp(o);view(a.x+x,a.y+y,a.z+z,a.x,a.y+dy,a.z,lens)}
 function at(o,x,y,z){o.visible=true;o.position.set(x,y,z);return o}
 function face(o,n){o._curFace=n}
 for(const o of [D.clock,D.burst])o.visible=false;
 for(const [i,o] of D.lamps.entries())o.rotation.z=.043*sin(t*2+i);
 for(const [i,o] of D.flames.entries()){o.scale.y=.7+.36*sin(t*9+i)+.13*sin(21*t+i);o.rotation.z=.21*sin(t*6+i)}
 function burst(time,pos,r=1){
   const v=(t-time)/.59;
   if(v<0||v>=1)return;
   at(D.burst,...pos.toArray());D.burst.scale.setScalar(r);
   D.halo.scale.setScalar(.1+4*v);D.halo.visible=v<.36;
   D.halo.quaternion.copy(C.quaternion);
   D.sparks.forEach((o,i)=>{
     const a=i*2.4,d=(1-(1-v)**2)*(1.6+i%6*.82);
     o.position.set(d*cos(a),d*sin(a)-2.2*v*v,d*.62*sin(i*17));
     o.quaternion.setFromUnitVectors(V(0,1,0),o.position.clone().normalize());
     o.scale.set(.024,.62*(1-v),.024)
   })
   S.accentPoint.position.copy(pos);S.accentPoint.color.setHex(0xff9f45);S.accentPoint.intensity=13*(1-v)**4;
 }
 if(hua){
  const {disc2:e,disc3:d}=A;
  D.robe.color.setHex(t<33?0x8c283a:t<74?0x554849:0x1d2c52);
  if(m.sashPivot&&m.root.visible)m.sashPivot.rotation.z=.05*sin(t*3.5)+.18*hit(117.35,.32);
  if(m.root.visible)m.head.rotation.z+=.026*sin(2.5*t);
  if(t>=83&&t<159)R.warSparkHalo.visible=false;
  D.rain.visible=false;D.jar.visible=D.posts.visible=D.petal.visible=false;
  D.steps.visible=t>=33&&t<37.4;
  D.seal.visible=D.grooves.visible=t>=37.4;
  for(const {row,enemy,j} of D.rows){
    const travel=q(83,10),charge=q(121+j*.062,5),retreat=q(136.1+j*.066,4);
    row.visible=!enemy||t<143;
    row.position.set(0,.045*abs(sin(t*6+j)),enemy?-14-j*2.13+10*travel-22*retreat:10.8+j*1.73-13*charge);
    row.position.y+=max(0,Math.floor((row.position.z-17)/8))*.68;
    row.rotation.y=(enemy?retreat:1)*PI+.023*sin(6*t+j)
  }
  for(const [o,s] of D.doors){o.rotation.y=-s*q(105.24,1.17)*1.5;o.visible=t>=101&&t<144}
  if(t<5){
    if(t<1.2){
      face(h,'hero_glow_eyes');const a=wp(h.headMesh);
      view(a.x,a.y+2.85+p*2,a.z+.06,a.x,a.y,a.z,53);
      P.game_capsule.getObjectByName('Capsule_LidPivot').rotation.z=1.2*(1-q(.76,.44))
    }else{
      const pull=q(1.2,3.5);P.game_capsule.scale.setScalar(1-.96*pull);
      P.game_capsule.visible=h.root.visible=pull<.98
    }
  }else if(t<15){
    const roll=q(8.62,.84);
    at(D.jar,1.6+roll*1.22,.43,2.44);D.jar.rotation.set(PI/2,-3*roll,0);
    if(id==='02B'){
      m.root.position.set(.65,0,2.1);m.root.rotation.y=1.38;m.legR.rotation.x=-.44*hit(8.68,.18);
      view(3.74,1.02,6.55,1.6+roll,1.26,2.1,52)
    }
    if(id==='02C'||id==='02D'){
      const mirror=P.bronze_mirror,origin=V(.95,2.86,.85);
      const eye=V(2.61,3.84,5.45);
      const normal=wp(m.headMesh).sub(origin).normalize().add(eye.clone().sub(origin).normalize()).normalize();
      mirror.quaternion.setFromUnitVectors(V(0,0,1),normal);
      mirror.position.copy(origin).sub(V(0,2.86,0).applyQuaternion(mirror.quaternion));
      if(id==='02D')view(...eye.toArray(),.95,2.86,.85,44-p*8);
      else view(5.67,4.5,7.53,-.58,3.43,1.26,59)
    }
  }else if(t<23){
    e.root.position.set(-2,2.51,-3.67);d.root.position.set(1.2,2.51,-3.67);
    if(id==='03A')view(4,5.4,16-p*3,-.41,4.3,-2,63);
    if(id==='03C')view(-.3,5.57,7,-.39,6.42,-3.67,51);
    if(id==='03D')follow(m.headMesh,1,0,4.4-p,48,-.47)
  }else if(t<33){
    if(id==='04A')view(-7,6.28,17-p*4,-.5,4,-1,66);
    if(id==='04C')follow(m.headMesh,2.41,.15,3.7-p,47,-.22);
    if(id==='04C')R.sc7SysPanel.visible=false
  }else if(t<55){
    if(t<37.4){
      const step=10*p,phase=step%1;
      m.root.position.set(0,7.6-.37*(10-step),9+1.3*(10-step));
      m.legL.rotation.x=.39*sin(step*PI);m.legR.rotation.x=-m.legL.rotation.x;
      m.root.position.y+=.22*sin(phase*PI);
      view(7.91-p*4,m.root.position.y+12-p*6,34-13*p,0,m.root.position.y+1.12,m.root.position.z-1.4,64)
    }else if(t<43){
      const sweep=q(40.71,.35);D.grooves.scale.x=.002+.998*sweep;
      tom.root.position.y=0;tom.root.position.z=-3.46;
      tom.armR.rotation.set(-.72,0,.72-1.61*sweep);
      const o=P.wooden_sword;
      at(o,...wp(tom.handR).toArray());o.quaternion.setFromUnitVectors(V(0,1,0),V(1.8-3.6*sweep,-2.29,1.72).normalize());
      if(t<40.4)view(1.28,3.52,-.01,0,.04,-1.92,66);
      else view(5.88,2.15,4.52-p,0,2.36,-2.28,62);
      burst(40.93,V(0,.1,-1.11),.51)
    }else{
      const u=q(47.17,.28),catchIt=q(47.97,.13),o=P.wooden_sword;
      if(t<49.8){
        m.armL.rotation.set(-.27-1.21*u,0,.14+.88*catchIt);
        m.armR.rotation.set(-.27-1.21*u,0,-.14-.88*catchIt);
        const grip=wp(m.handL).lerp(wp(m.handR),.5);
        grip.y+=.14;
        const pos=wp(tom.handR).lerp(grip,u);
        at(o,...pos.toArray());o.rotation.set(1.57,.06,0);
        o.position.z-=1.84*u;
        if(t>=47.45)view(4.53,4.68,-1.58,0,4.24,1.39,50);else if(t>46)view(7.4,4.53,2.5,0,4.05,-1,57);
        burst(48,grip,.64)
      }else {m.root.visible=false;P.wooden_sword.visible=false;tom.root.position.set(.21,0,-1.83);follow(tom.headMesh,-.72,.22,4.62-p,49,-.32)}
    }
  }else if(t<63){
    if(t<58.84)view(3.4*cos(t*.61),8.9,3.6*sin(t*.61),0,1.25,.6,56)
  }else if(t<74){
    if(t<66){S.scene.background.setHex(0xf6a7ab);S.keyLight.color.setHex(0xffc4a6)}
    if(t>=66&&t<68.6){
      D.posts.visible=D.rain.visible=true;S.scene.background.setHex(0x304565);S.keyLight.color.setHex(0xadd6ff);
      const shift=sin(t*4.4);
      m.root.position.set(0,3.22,1);m.root.rotation.y=1.34;m.legL.rotation.x=-.35-.36*abs(shift);
      tom.root.position.set(3,3.22,1);tom.root.rotation.y=-1.34;
      m.armR.rotation.x=-1.53+.52*shift;tom.armL.rotation.x=-1.54-.6*shift;
      P.mount_hua_sword.visible=false;
      view(2.86,4,14-p*2,1.4,5.3,1,59)
    }else if(t>=68.6){S.scene.background.setHex(0xb54324);S.keyLight.color.setHex(0xffab68)}
    if(t>=68.6){
      tom.root.visible=false;
      if(t<70.15)view(1.9,3.7,8.34,0,3,1,55);
      else if(t<71.8)view(-7,3,-.74,0,2.55,-.73,59);
      else view(-8.62,4.88,6.86,0,2.22,-1.4,64);
    }
    burst(71.8,V(0,3,-.87),1.2)
  }else if(t<83){
    if(id==='09A')follow(e.headMesh,-.74,.36,4.9-p,48,-.51);
    if(id==='09B')view(-.18,1.71,-2.61,0,3.13,m.root.position.z,68);
    if(t>=78.05){
      const cut=q(80.4,.46);
      at(D.petal,0,4.64+.57*cos((t-78.05)*.85),.46);
      D.petal.rotation.z=.32*sin(t*3);
      D.halves.forEach((o,i)=>{o.position.x=(2*i-1)*(cut*1.03);o.position.y=-(cut**2)*.8});
      if(t>78.05)m.root.visible=false;
      view(0,4.45,12.46-p*1.46,0,4.4,0,56);
      if(t>80.41){face(A.mount_hua_disciple,'disciple_shock');face(e,'disciple_shock')}
    }
  }else if(t<101){
    if(t<87.32)view(6-p*9,56-19*p,31-21*p,0,0,-18-13*p,79);
    if(t>=87.32&&t<90.02)view(1.4,2.81,-.5,7.84,2.42,-16,63);
    if(id==='10C'||id==='11C'){j.root.visible=false;P.shatter_blade.visible=false;view(0,4.53,-4.21,0,3.5,6.5,69)};
    if(t>=92&&t<95){follow(j.headMesh,3.13,-3.69,9-p,57,-1.38);j.armR.rotation.x=-2.3+1.95*q(93.75,.25)}
    burst(94,V(1.7,.27,-7),1.5)
  }else if(t<111){
    // The downhill camera looks up the -Z march. Tom leads on screen left.
    const step=q(106.07,3.96),z=11.26-9.05*step;
    m.root.position.set(-2.08,0,z);tom.root.position.set(2.08,0,z-.19);
    const draw=q(107.81,.33),breath=sin((t-108.12)*19)*hit(108.19,.18);
    for(const [i,actor] of [m,tom].entries()){
      const stride=sin(PI*step*10+i*.19)*.54;
      actor.legL.rotation.x=stride;actor.legR.rotation.x=-stride;
      actor.armR.rotation.x=-.37-.75*draw-.14*breath;
      actor.torso.position.y+=abs(stride)*.14;
      const sword=i?P.tom_sabre:P.mount_hua_sword;
      sword.position.copy(wp(actor.handR));sword.rotation.set(2.62-2.32*draw+.12*breath,PI,.04-.35*draw);
      const ring=i?R.warTomAura:R.warGaryAura;
      ring.group.position.copy(actor.root.position);ring.group.visible=draw>.08;
    }
    if(t<105.5){
      for(const [i,c] of [A.mount_hua_disciple,e,d].entries()){
        at(c.root,(i-1)*3.4,0,16.45+i*.55);
        c.root.rotation.y=PI-.08*(i-1);
        c.armR.rotation.x=-.88+.052*sin(24*t+i);
        c.head.rotation.y=.41*q(103.85+i*.21,.38);
        face(c,'disciple_shock')
      }
      view(-.94+p*1.78,4.11,10.36,0,4.04,16.35,62);
      m.root.visible=tom.root.visible=P.tom_sabre.visible=P.mount_hua_sword.visible=false;
    }else if(t<108)view(0,3,-5.39+p*2.27,0,3.98,9,58);
    else view(.15,1.46,z-14.4+p*.8,0,3.1,z,60)
  }else if(t<119){
    R.warTomArc.material.uniforms.uOpacity.value*=.32;
    R.warHuaArc.material.uniforms.uOpacity.value*=.42;
    const move=q(113.68,.22)-q(115.4,.24)+q(116.9,.29);
    m.root.position.x+=.93*move;m.torso.rotation.y+=.85*hit(115.59,.21)-.74*hit(117.16,.27);
    P.mount_hua_sword.position.copy(wp(m.handR));
    const target=t<113.8?tom:m;
    const a=target.root.position;
    if(t<113.8)view(.25,5.95,-7.14,-3.25,3.17,-1.5,62);
    else if(t<115.5)view(-2.7,5.66,-5.21-p,1.7,3.29,-1.45,59);
    else if(t<117)view(-3.84,2.25,2.89,a.x,3.06,a.z-.61,66);
    else view(.27,10.32,-8,1.83,2.62,-2.83,61);
    for(const a of [111.35,112,113.9,115.6,117.1])burst(a,wp(target.handR),1)
  }else if(t<126){
    if(t<121.2)follow(e.headMesh,-.64,0,-5.5,55,-.56);
    else view(-.6,6.92,-12+p*1.5,0,3,3,61)
  }else if(t>=126&&t<144){
    const leap=cl((t-131.7)/1.65);
    j.root.position.y+=3*sin(PI*leap);j.root.position.z-=6*(1-leap);
    const weapon=P.shatter_blade,hold=wp(m.handL),start=wp(j.handR);
    if(t<134){
      const target=hold.clone().add(V(0,.13,0));
      weapon.position.copy(start);
      const toward=target.sub(start);
      weapon.quaternion.setFromUnitVectors(V(0,1,0),V(0,1,0).lerp(toward.clone().normalize(),q(133.07,.28)).normalize());
      weapon.scale.y=.97+(toward.length()/2.9-.97)*q(133.07,.28);
    }
    if(t<131.7)follow(j.headMesh,-4,-3.4,10-2*p,63,-1.55);
    else if(t<133.35)view(-3.24,2.35,3.63,0,5.08,-2,74);
    else if(t<134.85)view(4.78,4.86,-1.41,.67,4.29,1.4,52);
    else if(t<136.1)follow(j.headMesh,-1.4,0,5.54,48);
    else if(t<139)view(4.24,4.56,-2,.43,3.33,.15,68);
    else view(1,16,14-p*7,0,0,-23,71);
    burst(134,hold);burst(136.1,V(0,3.4,.1),1.6)
  }else if(t<159){
    R.sc15DawnRays.visible=false;
    if(id==='15A')view(-.62,6,8.36-p,0,3.43,0,61);
    if(id==='15B')view(-.25,3.65,10.61,.21,3.7,.8,54);
    if(id==='15C'){
      m.root.position.set(1.85,0,.95);m.root.rotation.y=-1.16;
      m.torso.rotation.x=.77*(q(149,.62)-q(151.27,.73));m.head.rotation.x=m.torso.rotation.x*.3;
      tom.root.position.set(-1.92,0,.85);tom.root.rotation.y=1.1;
      R.sc15Portal.visible=R.sc15SysPanel.visible=false;
      view(.16,3.31,13.4-p,0,3.12,.85,54)
    }
    if(id==='16A'){
      const dive=q(154.83,3.4);
      m.root.position.set(.6,2.77*dive,1.2-5*dive);m.root.scale.setScalar(1-.96*dive);
      m.armR.rotation.x=-1.45*(1-dive);m.root.rotation.y=PI;
      R.sc15SysPanel.visible=t<154.97;R.sc15SysPanel.position.set(-.86,3.81,-.82);
      view(.6,3.89,12.5-7*p,.6,3.65,-4.5,62)
    }
  }else if(t>=159){
    R.sc16SysPanel.visible=false;
    at(D.clock,-.36,5.3,-4.21);
    if(t<161.2){h.root.visible=false;view(-.36,5.31,1.62,-.36,5.3,-4.2,52)}
    if(t>=161.2){face(h,'hero_glow_eyes');view(1.11,4.39,8.57,.05,3.85,.86,58)}
    if(t>=165){
      h.head.rotation.y=.76*q(165.42,.36);follow(h.headMesh,2.96,0,4.42-1.3*p,47,-.4);
      S.accentPoint.color.setHex(0xff1324);S.accentPoint.position.set(4.21,4.51,1);S.accentPoint.intensity=12*(.5+.5*sin(t*8))
    }
  }
 }else combat(S,t,id,p,q,hit,view,follow,burst);
 fight(S,duel,t*30,burst);
}
// Keep the cleaver's grip and cutting edge on the two actors.
function cleave(weapon,hand,edge){
 const line=edge.clone().sub(hand),length=line.length();
 const y=line.normalize(),z=V(0,-1,0).cross(y).normalize(),x=y.clone().cross(z);
 weapon.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,z));
 weapon.rotateZ(Math.atan2(1.10,4.8));
 weapon.scale.setScalar(length/Math.hypot(1.10,4.8));
 weapon.position.copy(hand).sub(V(0,-.8,0).multiplyScalar(weapon.scale.y).applyQuaternion(weapon.quaternion))
}
function combat(S,t,id,p,q,hit,view,follow,burst){
 const {CHARS:A,PROPS:P,REFS:R,GK:g}=S,{design:D}=R;
 const {hero_hunter:h,hunter_leader:b,hunter_tank:tank,hunter_archer:archer}=A;
 const clv=P.goblin_cleaver,blade=P.hunter_sword,crown=P.goblin_crown_loose;
 const phase=+id.slice(0,2);
 const pulse=(c,width)=>hit(c,width);
 D.rifts.visible=t>=53&&t<120||t>=137;
 D.rifts.position.set(-1.2,0,2.2);D.rifts.scale.setScalar(.02+.98*q(53,.22));
 if((phase>=2&&phase<=10)||phase>=13){
   S.hemiLight.color.setHex(0x82a6ef);S.hemiLight.intensity=.84;
   S.rimLight.color.setHex(0x90cfff);S.rimLight.intensity=2.05;
   S.rimLight.position.set(-8,11,-10);
   S.scene.background.setHex(phase===16?0xe89b61:0x16132b);
 }
 if(id==='01A')view(-4.2,5.6,18-p*3,0,3.9,-1,64);
 if(id==='02B'){
   const panel=R.redGatePanel;
   panel.position.set(1.46,4.21,8.33);panel.rotation.y=PI;
   view(1.46,4,0+p*.5,1.46,4.21,8.33,47);
 }
 if(id==='03A')view(10-8*p,27-10*p,31-9*p,0,7,-4.7,67);
 if(id==='03B')follow(g.head,4,-5,16-p*4,56,-1.52);
 if(id==='04A')view(-9,7,19-p*3,0,4.3,4,65);
 if(id==='04B')follow(archer.headMesh,5,.85,-6.7,59,-1.12);
 if(id==='04C')view(12,5.6,12,0,5.2,-.5,69);
 if(id==='04D')view(-8,4.36,10,0,5.12,1,66);
 if(phase===5){
   b.root.visible=t<51||t>57;
   const wind=q(51,.83),fall=q(52.68,.32),release=q(53.06,.47);
   g.armR.rotation.x=-2.4-.4*wind+1.69*fall+.72*release;
   const pos=V(-1.2,15.1-11.93*fall-2.22*release,2.2);
   const grip=wp(g.handR);clv.visible=true;cleave(clv,grip,pos);
   if(id==='05A')view(-11,4,17-3*p,0,7,-1,63);
   if(id==='05B')view(6.8,3.16,-.8,-1.3,3.7,2.18,54);
   if(id==='05C')view(-9.6,2.22,8.2,-1,3.16,4.54,64);
   if(id==='05D')view(-.86,5.91,20,-3.64,3.86,9.77,68);
   if(id==='05E')view(3.45,3.82,13-p*3,0,5.71,-.5,68);
   burst(53,V(-1.2,2.64,2.2),1.32)
 }
 if(phase===6||phase===8&&t<91){
   // Plant, compress, swing through, then recover. Alternate leading side.
   const solo=phase===8,rate=solo?.7:.56,cycle=(t-(solo?84:60))/rate;
   const i=Math.floor(cycle),u=cycle-i,sign=i%2?-1:1;
   const slash=ease((u-.18)/.24),recoil=ease((u-.48)/.5),jump=sin(PI*u);
   const lunge=.88*slash-.82*recoil;
   b.root.position.set(sign*(2.67-lunge),jump*(i%3===0?2.26:.74),.74-1.2*lunge);
   b.root.rotation.y=PI+.6*sign;
   b.torso.rotation.y=sign*(.63-1.54*slash+.64*recoil);
   b.legL.rotation.x=-jump*.72;b.legR.rotation.x=jump*.88;
   b.armR.rotation.x=-2.33+1.56*slash-.66*recoil;
   b.armL.rotation.z=.24+slash*.46;
   const a=wp(b.handR),impact=V(.84*sign,a.y+.44,-2.79);
   blade.position.copy(a);
   blade.quaternion.setFromUnitVectors(V(0,1,0),impact.clone().sub(a).normalize());
   blade.rotateX(-.76+1.53*slash);
   g.torso.rotation.y=sign*.09*sin(PI*slash);
   R.briggsAura.group.position.copy(b.root.position);
   R.briggsArc.position.copy(impact);R.briggsArc.rotation.set(1.13,sign*.4,slash*2.13);
   R.briggsArcMat.uniforms.uOpacity.value=.47*hit(u-.36,.15);
   R.sparkHalo.visible=false;
   const shake=.16*hit(u-.36,.088)*cos(t*84);
   const v=(i%4<2?1:-1);
   view(v*(10.8+shake),4.58+2.52*sin(i*1.76),5.9+2*sin(i),b.root.position.x*.54,4.68,-1.08,65);
   burst(t-(u-.32)*rate,impact,.63);
 }
 if(phase===7&&t<79){
   view(-11+p*3.8,4.8,13.4,0,5.12,1,65);
   burst(73.87,V(.22,4,1),1.16)
 }
 if(phase===9){
   if(t<103){
     view(11-p*2.3,5.1,11,-.61,5.04,.55,60);
     if(t>=101)view(-9.61,4.36,6.2,-1,3.9,2.9,57);
     cleave(clv,wp(g.handR),V(-1.32+6*(1-q(102.7,.3)),4.24,3.24))
   }else{
     b.root.position.x+=1.87*q(103,.57);b.root.rotation.z=.22*q(103,.56)-.19*q(104.24,1.2);b.root.rotation.x=-.17*q(103,.56)+.42*q(104.24,2.1);
     const at=wp(b.headMesh);
     view(at.x+4.32,at.y-.32,at.z+5.82,at.x,at.y-1,at.z,59);
     if(id==='09E')follow(b.headMesh,2,0,4.37-p,54,-.36)
   }
   burst(103,V(-1.13,4.09,3.31),1.4);
   burst(103.64,V(-9.2,3.2,9.6),1.24)
 }
 if(id==='10A'){b.root.rotation.y=.72;follow(b.headMesh,4.63,.34,3.3-p,52,-.61)}
 if(id==='10B')follow(g.head,5.6,-5.4,11.3,66,-1.6);
 if(phase===11||phase===12){
   D.clock.visible=true;D.clock.position.set(-.6,5.42,-2.61);
   if(id==='11A')view(3.85,6.3,7.1,-.71,3,-.86,57);
   if(id==='12A')follow(h.headMesh,1,.21,4.6-p,47,-.5);
   if(id==='12B')view(-2.96,3.67,8.23,.89,3.15,.1,60)
 }
 if(phase===13){
   const drop=q(139.98,.4),inrush=q(140.38,.19);
   g.armR.rotation.x=-2.72+1.66*drop;
   const hand=wp(g.handR);
   const pos=V(0,13.65-7.62*drop,3.65);
   if(t>=140.38){
     b.root.visible=false;
     h.root.position.x=1.39+4.8*(1-inrush);
     h.armR.rotation.set(-2.62+.15*hit(141.08,.1),0,-.13);
     h.torso.rotation.x=-.06+.065*hit(141.08,.1);
     const palm=wp(h.handR);palm.x-=4.8*(1-inrush);
     pos.lerp(palm.add(V(0,.24+.54*(1-q(140.83,.17)),0)),q(140.38,.22));
     R.garyAura.group.position.copy(h.root.position)
   }
   cleave(clv,hand,pos);R.sparkHalo.visible=false;
   if(id==='13A')view(-9.14+p,4.2,12,0,5.95,3,68);
   else if(id==='13B')view(-6.04,5.63,-.86,.74,5.07,3.81,53);
   else if(id==='13C')view(-4.83+.19*hit(141.06,.13)*sin(t*81),3.39,-.82,1.13,4.38,3.82,56);
   else view(-7.23,2,13.8-1.65*p,1.01,6.19,1,66);
   burst(141,pos,.89);
 }
 if(phase===14){
   const kick=q(150.79,.32),land=q(151.15,2.49),pass=q(149.86,1.26);
   if(t<147.34){
     const climb=q(145,2.34);
     h.root.position.set(1.39+2*climb,9.56*climb+2.7*sin(PI*climb),4.45-5.65*climb);
     h.root.rotation.z=-PI*2*climb;
     h.armL.rotation.x=-1.5*climb;
     view(12.4,4.5+8*climb,10,1.8,2.51+h.root.position.y,1.6-3*climb,60)
   }else if(t<149.86){
     view(7,13.23,7,1.68,11.04,-1.72,57)
   }else{
     const start=V(2.22,9.4,-2);
     h.root.rotation.set(.14,PI+.61*(1-pass)+land*PI*2, -.52*kick*(1-land));
     h.legR.rotation.x=-1.72*kick*(1-land);
     h.legL.rotation.x=.59*pass*(1-land);
     h.root.position.copy(start);
     const target=V(.72,12.44,-.84);
     const foot=h.legR.localToWorld(V(0,-1.92,0));
     h.root.position.addScaledVector(target.clone().sub(foot),pass);
     h.root.position.lerp(V(0,0,7.8),land);
     h.root.position.y+=1.32*sin(PI*pass)+2.38*sin(PI*land);
     burst(151.12,target,1.5);
     if(t>=151.12){
       const v=q(151.12,2.52);
       crown.position.set(.19+v*6.52,12.3*(1-v)+sin(v*PI)*5+.41,-2.33+v*1.86);
       crown.rotation.set(v*10.8,v*15.6,v*6.25);
     }
     if(t<152.3)view(-4.65,13.74,10.79,.14,12.21,-1.3,59);
     else view(10,7.31,14,2.26,8-4*p,.61,68);
   }
   R.garyAura.group.position.copy(h.root.position);
   R.garyArcMat.uniforms.uOpacity.value*=.29;
   R.garyArc.visible=t>=150.89&&t<=151.48;R.garyAura.group.visible=false;
   clv.visible=t<147.34;
 }
 if(phase===15){
   R.sparkHalo.visible=false;
   if(t<157.4)view(11.4,3.87,15-p*3,0,5.97,.57,66);
   else if(t<158)follow(h.headMesh,-1.21,0,-4.8+p,45,-.54);
   if(t>=157.4&&t<159.32){
     if(t<158)g.root.rotation.x=.16*(1-q(157.82,.18));
     g.chestCore.visible=t<=158;
     const punch=q(157.82,.18),release=q(158.07,1.21);
     h.armR.rotation.x=-.44-1.55*punch;
     h.torso.rotation.y=-.66+.96*punch;
     h.root.position.set(0,0,7.8);
     const target=wp(g.chestCore).add(V(0,0,.42));
     h.root.position.addScaledVector(target.clone().sub(wp(h.handR)),punch*(1-release));
     h.root.position.z-=4*release;
     h.root.position.y+=1.7*sin(PI*release);
     // Cut to profile before the launch so the upward move stays in frame.
     if(t>=157.82&&t<158)view(-10.1,6.82,7.04,0,5.88,4.63-4.27*punch,66);
     if(t>=158){
       R.shockMat.opacity*=.16;
       view(-10.1+.29*sin(71*t)*hit(158.05,.11),7.24,6.25,0,6.7,.36,65);
       S.palmFlame1.position.copy(wp(h.handR));
       burst(158,V(0,8.15,.74),1.67)
     }
     R.garyAura.group.position.copy(h.root.position)
   }
   if(t>=159.32&&t<162.2)view(-10,5.64,15,0,4.79,-.92,68);
   if(t>=162.2)follow(P.monster_core,1.3,1.33,5-p,51,.52)
 }
 if(phase===16){
   R.dawnRays.visible=false;
   S.keyLight.color.setHex(0xffcf82);S.keyLight.intensity=2.24;S.rimLight.color.setHex(0xffb354);S.hemiLight.color.setHex(0xffe2bc);
   P.heavy_pack.position.set(-.13,1,6.7);
   P.monster_core.position.set(1.04,.49,5.83);
   if(t<169)view(6,6.5,19-2*p,-.51,3,3,60);
   else if(t<172)follow(b.headMesh,1.22,.09,5.8-p,50,-.38);
   else{
     h.head.rotation.set(.19,-.21,.08*hit(173.18,.3));h.armL.rotation.x=-.36-.87*q(172.5,.42);
     follow(h.headMesh,-1.3,-.41,5.65-p,49,-.56)
   }
 }
}
