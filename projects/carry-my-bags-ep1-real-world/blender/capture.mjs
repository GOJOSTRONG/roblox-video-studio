// Bake local pivot transforms and material states in shot order.
import fs from 'node:fs';
import * as T from 'three';
import {scene,camera,sets,props,cast} from './stage.mjs';
import {duration,shots} from './score.mjs';
import {direct} from './timeline.mjs';
fs.mkdirSync('cache',{recursive:true});
const data={objects:[],geometry:{},materials:{},shots:shots.map(s=>[s.frame,s.id]),grade:[],lights:[],frames:Math.round(duration*30)};
const items=[], vec=v=>v.toArray(), rgb=c=>c?.toArray()||[0,0,0];
const rounded=a=>a.map(x=>Math.round(x*1e6)/1e6);
function push(a,f,v){
  if(v.some(x=>!Number.isFinite(x)))throw Error('Invalid sample at '+f);
  const last=a.at(-1);
  if(!last||v.some((x,i)=>Math.abs(x-last[i+1])>1e-6)){
    if(last&&last[0]<f-1)a.push([f-1,...last.slice(1)]);
    a.push([f,...rounded(v)]);
  }
}
function register(o,group,name,parent=-1){
  const id=items.length, d={name:name||o.name||o.geometry?.type||'Pivot',group,parent,
    tr:[],on:[],look:[],mat:null};
  if(o.userData.typeLine)d.line=o.userData.typeLine;
  if(o.userData.dust)d.particles=o.userData.dust;
  if(o.isPoints) {
    d.particles={area:o.userData.area,count:o.userData.count,color:rgb(o.material.color),size:o.material.size};
  }else if(o.isMesh){
    const g=o.geometry,p=g.attributes.position;
    d.geo=g.id;
    if(!data.geometry[g.id]){
      const attr=a=>a?rounded(Array.from(a.array)):[];
      data.geometry[g.id]={v:attr(p),uv:attr(g.attributes.uv),n:attr(g.attributes.normal),i:g.index?Array.from(g.index.array):[]};
    }
    const m=o.material,u=m.uniforms||{}, map=m.map||u.uMap?.value;
    const kind=m.userData.shader|| (o.name.endsWith('_HeadMesh')?'face':o.name==='MirrorLiveSurface'?'mirror':
      u.uInner?'flame':u.uCoreColor?'gate':u.uProgress?'ink':u.uGlitch?'panel':u.uBaseColor?'water':u.uColor?'rays':m.isMeshBasicMaterial?'flat':'surface');
    d.mat=kind==='face'?'face'+id:m.id;
    data.materials[d.mat]={kind,name:m.name||kind,col:rgb(m.color||u.uInner?.value||u.uCoreColor?.value||u.uBaseColor?.value||u.uColor?.value),
      emit:rgb(m.emissive),metal:m.metalness??0,rough:m.roughness??.55,map:map?.name||'',
      repeat:map?.repeat.toArray()||[1,1],flip:map?.flipY===false,normal:m.normalMap?.name,roughMap:m.roughnessMap?.name,keys:[]};
  }
  items.push(o);data.objects.push(d);
  for(const ch of o.children)register(ch,group,null,id);
}

for(const [name,o] of Object.entries(sets))register(o,'Set '+name,name);
for(const [name,c] of Object.entries(cast))register(c.root,'Cast '+name,name);
for(const [name,o] of Object.entries(props))register(o,'Prop '+name,name);
register(camera,'Camera','Real world | lens');
const heads=new Map(Object.values(cast).map(c=>[c.faceMesh,c]));
const visible=[];
let peak=0;
for(let f=0;f<data.frames;f++){
  const {id,lights,grade}=direct(f);
  if(Object.values(sets).filter(s=>s.visible).length!==1)throw Error('Set count at '+f);
  scene.updateMatrixWorld(true);
  push(data.lights,f,lights);push(data.grade,f,grade);
  for(let i=0;i<items.length;i++){
    const o=items[i],d=data.objects[i];
    const on=visible[i]=o.visible&&(d.parent<0||visible[d.parent]);
    if(!f||on!==d.on.at(-1)[1])d.on.push([f,on]);
    if(!on&&d.tr.length)continue;
    push(d.tr,f,[...vec(o.position),...vec(o.quaternion),...vec(o.scale)]);
    if(!o.isMesh)continue;
    const m=o.material,U=m.uniforms||{}, mat=data.materials[d.mat];
    if(mat.kind==='face'){
      const face=heads.get(o)?.face||'hero_tired';
      if(face!==d.look.at(-1)?.[1])d.look.push([f,face]);
    }else if(mat.keys.at(-1)?.[0]!==f){
      push(mat.keys,f,[U.uOpacity?.value??m.opacity,m.emissiveIntensity??1,
        U.uFlash?.value??U.uProgress?.value??U.uRedGlow?.value??0,...rgb(m.color),...rgb(m.emissive)]);
    }
  }
}

console.log('Offstage',data.objects.filter(o=>!o.on.some(r=>r[1])).map(o=>o.name));
console.log(data.frames,items.length,'nodes',Object.keys(data.materials).length,'materials');
fs.writeFileSync('cache/cut.json',JSON.stringify(data));
