// Articulate a copy of Gary's costume. Keep the original rig for dialogue and prop continuity.
import * as T from 'three';
export const V=(...xyz)=>new T.Vector3(...xyz),world=o=>o.getWorldPosition(V());
const Y=V(0,1,0),down=V(0,-1,0);
export const yaw=(a,v)=>v.applyAxisAngle(Y,a);
export function fighter(source){
 const root=source.root.clone(true),rig={root};
 root.name='Gary.Root';
 const find=name=>{
   let found;
   root.traverse(o=>{if(o.name.endsWith('_'+name))found=o});
   if(!found)throw Error(name);
   return found;
 };
 const joint=(o,name)=>{o.name='Gary.'+name;return o};
 const pivot=(parent,name,y)=>{
   const o=joint(new T.Group(),name);o.position.y=y;parent.add(o);return o;
 };
 const split=(mesh,hinge,hi,lo,edge)=>{
   const lower=mesh.clone();lower.name+=' distal';hinge.add(lower);
   const size=hi-lo;
   mesh.scale.y=(hi-edge+.065)/size;mesh.position.y=(hi+edge-.065)/2;
   lower.scale.y=(edge-lo+.065)/size;lower.position.y=(edge+lo+.065)/2-edge;
 };
 const move=(o,p,y)=>{p.add(o);o.position.y-=y};
 rig.torso=joint(find('Torso'),'Waist');
 rig.torso.parent.scale.setScalar(1);
 rig.torso.position.y=0;
 rig.head=joint(find('Head'),'Neck');
 rig.headMesh=find('HeadMesh');
 rig._curFace='hero_glow_eyes';
 for(const side of ['L','R']){
   const label=side==='R'?'Right':'Left',part=n=>find(n+'_'+side);
   const arm=rig['arm'+side]=joint(part('Arm'),label+'Shoulder');
   const elbow=rig['elbow'+side]=pivot(arm,label+'Elbow',-.63);
   const wrist=rig['wrist'+side]=pivot(elbow,label+'Wrist',-.61);
   const leg=rig['leg'+side]=joint(part('Leg'),label+'Hip');
   leg.position.y=0;
   const knee=rig['knee'+side]=pivot(leg,label+'Knee',-.79);
   const ankle=rig['ankle'+side]=pivot(knee,label+'Ankle',-.79);
   split(part('Pants'),knee,0,-1.58,-.79);
   split(part('Sleeve'),elbow,.28,-1.26,-.63);
   rig['hand'+side]=part('HandSocket');
   for(const o of [...arm.children]){
     if(o===elbow)continue;
     if(o.name.includes('_Hand'))move(o,wrist,-1.24);
     else if(o.position.y<-.6)move(o,elbow,-.63);
   }
   for(const n of ['Shoe','Sole'])move(part(n),ankle,-1.58);
   if(source.sashPivot){
     for(const n of ['ClothSkirt','ClothHem']){
       const o=part(n);leg.add(o);o.position.x-=leg.position.x;
       o.position.y*=.83;o.scale.y*=.83;
     }
   }
 }
 if(source.sashPivot)rig.ribbon=find('SashPivot');
 root.traverse(o=>{if(!o.name.startsWith('Gary.'))o.name='Fight '+o.name});
 root.visible=false;
 return rig;
}

// Two equal length links. Aim the shin and thigh in a single sagittal plane,
// then cancel the entire chain at the ankle so the sole remains level in world space.
export function plant(r,s,anchor,heading){
 const hip=r['leg'+s],knee=r['knee'+s],ankle=r['ankle'+s];
 const facing=new T.Quaternion().setFromAxisAngle(Y,heading);
 const foot=anchor.clone().add(yaw(heading,V(0,.42,-.05)));
 const delta=hip.parent.worldToLocal(foot).sub(hip.position);
 if(delta.length()>1.58001)throw Error('Unreachable '+s+' '+delta.length());
 const bend=Math.acos(delta.length()/1.58);
 hip.quaternion.setFromUnitVectors(down,delta.normalize());
 hip.rotateX(-bend);knee.rotation.set(2*bend,0,0);
 ankle.quaternion.copy(knee.getWorldQuaternion(new T.Quaternion()).invert().multiply(facing));
}
export function tuck(r,s,lift,bend,tilt=0){
 const sign=s==='L'?-1:1;
 r['leg'+s].rotation.set(-lift,sign*.13,sign*.16);
 r['knee'+s].rotation.set(bend,0,0);
 r['ankle'+s].rotation.set(tilt,0,sign*.05);
}
// Shoulder pitch, inward turn, spread, flexion, wrist curl, pronation.
export function arms(r,s,[raise,inside,open,flex,curl,roll]){
 const k=s==='L'?-1:1;
 r['arm'+s].rotation.set(-raise,-k*inside,k*open,'YXZ');
 r['elbow'+s].rotation.set(-flex,0,0);
 r['wrist'+s].rotation.set(curl,k*roll,k*.12*Math.sin(raise));
}

