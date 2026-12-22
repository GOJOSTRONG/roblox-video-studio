import * as T from 'three';
export function createGlowSprite(color,size){
 const g=new T.Mesh(new T.IcosahedronGeometry(.078),new T.MeshBasicMaterial({color,transparent:true,opacity:0}));
 g.name='Hit flare';return g;
}
export function createPowerAuraVFX({preset,radius=1.55}){
 const group=new T.Group();
 const col=preset==='gold'?0xffb43c:preset==='cyan'?0x43e8ff:0xff363c;
 for(let i=0;i<4;i++){
   const ring=new T.Mesh(new T.TorusGeometry(radius*(1+i*.19),.018,6,64,i===0?6.284:4.8),new T.MeshStandardMaterial({color:col,emissive:col,emissiveIntensity:2.1}));
   ring.rotation.x=-Math.PI/2; ring.position.y=.09+i*.036;group.add(ring);
 }
 return {group,update(t){group.children.forEach((r,i)=>{r.rotation.z=(i%2?1:-1)*t*1.46+i*2;r.scale.setScalar(.97+.08*Math.sin(t*3+i))})}}
}
export function createDimensionalPortalVFX({preset,radius=5}){
 const group=new T.Group(),color=['red','crimson'].includes(preset)?0xff2314:0x39ceff;
 const disc=new T.Mesh(new T.CircleGeometry(radius,80),new T.MeshStandardMaterial({color}));
 disc.material.userData.shader='gate';group.add(disc);
 for(let i=0;i<4;i++){
  const m=new T.Mesh(new T.TorusGeometry(radius*(1+i*.055),.042,6,64,i?4.7:6.284),new T.MeshStandardMaterial({color,emissive:color,emissiveIntensity:2.8}));
  group.add(m)
 }
 return {group,update(t){group.children.forEach((r,i)=>r.rotation.z=i*2+t*(i+1)*.46)}}
}
