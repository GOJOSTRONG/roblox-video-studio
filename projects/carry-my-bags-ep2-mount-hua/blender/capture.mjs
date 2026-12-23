import fs from 'node:fs';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {score,legacy,source,out,hua,ep} from './score.mjs';
import {prepare} from './duel.mjs';
import {dress,direct} from './direct.mjs';
// Compile only the local asset loader and performance functions from the series masters.
const read=name=>fs.readFileSync(source+'/webgl/'+name+'.js','utf8').replaceAll('\r','');
const src=read('scene'),span=(a,b)=>{const i=src.indexOf(a),j=src.indexOf(b,i+1);if(i<0||j<0)throw Error(a+' to '+b);return src.slice(i,j)};
const moduleName='cache/e'+ep;
const modules=(s)=>s.replaceAll('./shaders.js','./e'+ep+'-shaders.mjs').replaceAll('./sets.js','./e'+ep+'-sets.mjs').replace('/assets/vfx/anime_power_vfx.js','../vfx.mjs');
for(const k of ['sets','shaders'])fs.writeFileSync(moduleName+'-'+k+'.mjs',modules(read(k)));
const program=[
 span("import * as THREE","import { EffectComposer"),
 span("import {\n  CinematicGradeAOShader","const W ="),
 "const W=1080,H=1920,window={},composer={render(){}},gradePass=CinematicGradeAOShader,bloomPass={},mirrorRT={texture:null}; let needMirrorPass=false;",
 "const loadGLB=globalThis.readModel, loadFaceImg=async n=>n; const makeSkinFaceTexture=n=>texLoader.load('textures/faces/'+n+'.png');const fetch=async()=>({ok:true,json:async()=>globalThis.score});",
 hua?span('const scene =','const composer =')+span('const hemiLight','function loadGLB')+
 "const faceCache=new Map();const addContactShadow=()=>({visible:false});"+span('function getRigParts','function addContactShadow')+
 span('let AUDIO_META','function updateLiveMirrorReflection'):
 span('const PROJ_URL','const GL_W')+span('const scene =','const composer =')+span('const texLoader =','function makeContactShadow')+
 "function makeContactShadow(){return new THREE.Group()}"+span('const FACE_TEX','function makeSkinFaceTexture')+span('async function preloadFaces','function loadGLB')+
 span('function enhanceGLB','function drawKaraokeCaptions')+span('async function init()','init();'),
 'export {init,window,scene,camera,CHARS,PROPS,SETS,REFS,palmFlame1,palmFlame2,applyTimeline,activeFocalTarget,keyLight,rimLight,hemiLight,warmPoint,coldPoint,accentPoint,gradePass,windUniforms'+(hua?'':',GK')+'};'
].join('\n');
fs.writeFileSync(moduleName+'.mjs',modules(program));
globalThis.self=globalThis;
globalThis.score=legacy;
T.TextureLoader.prototype.load=function(url,done){
  const tex=new T.Texture();tex.name=url.split('/assets/').at(-1);
  if(done)queueMicrotask(()=>done(tex));return tex;
};
globalThis.readModel=async name=>{
 const b=fs.readFileSync(source+'/assets/models/'+name.replace('.glb','')+'.glb');
 return (await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.length),'')).scene;
};
const S=await import('./'+moduleName+'.mjs');await S.init();if(!S.window.SCENE_READY)throw Error(S.window.SCENE_ERROR);
const {scene,camera,CHARS,PROPS,SETS,REFS}=S;
if(!hua)CHARS.goblin_king=S.GK;
dress(S);
const duel=prepare(S);
const data={objects:[],geometry:{},materials:{},shots:score.shots.map(s=>[s.frame,s.id]),grade:[],lights:[],frames:score.duration*30};
const refs=new Map();
for(const [k,v] of Object.entries(REFS))for(const x of [v].flat())if(x?.isObject3D)refs.set(x,k);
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
  if(o.isInstancedMesh||o.isLight)return;
  const id=items.length, d={name:name||refs.get(o)||o.name||o.geometry?.type||'Pivot',group,parent,
    tr:[],on:[],look:[],mat:null};
  if(o.userData.typeLine)d.line=o.userData.typeLine;
  if(o.isPoints) {
    d.particles={area:o.userData.area,count:o.userData.count,color:rgb(o.material.color),size:o.material.size};
  }else if(o.isMesh){
    const g=o.geometry,p=g.attributes.position;
    d.geo=g.id;
    if(!data.geometry[g.id]){
      const attr=a=>a?rounded(Array.from(a.array)):[];
      data.geometry[g.id]={v:attr(p),uv:attr(g.attributes.uv),n:attr(g.attributes.normal),i:g.index?Array.from(g.index.array):[]};
    }
    const m=o.material,u=m.uniforms||{}, map=m.map||u.uTex?.value||u.uMap?.value;
    const kind=m.userData.shader|| (o.name.endsWith('_HeadMesh')&&o!==S.GK?.headMesh&&o.name.indexOf('Goblin')===-1?'face':o.name==='MirrorLiveSurface'?'mirror':
      u.uInner?'flame':u.uMain?'arc':u.uProgress?'ink':u.uGlitch?'panel':u.uBaseColor?'water':u.uColor?'rays':m.isMeshBasicMaterial?'flat':'surface');
    d.mat=kind==='face'?'face'+id:m.id;
    data.materials[d.mat]={kind,name:m.name||kind,col:rgb(m.color||u.uMain?.value||u.uInner?.value||u.uCoreColor?.value||u.uBaseColor?.value||u.uColor?.value),
      emit:rgb(m.emissive),metal:m.metalness??0,rough:m.roughness??.55,map:map?.name?.startsWith('textures/')?map.name:'',
      repeat:map?.repeat.toArray()||[1,1],flip:map?.flipY===false,normal:m.normalMap?.name,roughMap:m.roughnessMap?.name,keys:[]};
  }
  items.push(o);data.objects.push(d);
  for(const ch of o.children)register(ch,group,null,id);
}
const names=hua?['','','','Apartment','Rewind','Silk chamber','Courtyard','Cliff pond','Shrine','Grand gate']:['','Gate plaza','Obsidian arena','Apartment'];
for(const [k,o] of Object.entries(SETS))if(names[k])register(o,'Set '+k.padStart(2,'0')+' '+names[k],names[k]);
for(const [k,p] of Object.entries(CHARS)) register(p.root,'Cast '+k,k);
for(const [k,o] of Object.entries(PROPS))register(o,'Prop '+k,k);
register(S.palmFlame1,'FX','Fire palm');register(S.palmFlame2,'FX','Fire tip');
register(duel.r.root,'Fight Gary','Gary.Root');
register(duel.fx.root,'Fight Effects','Duel trails');
if(duel.blade)register(duel.blade,'Fight Props','Vanguard sabre');
register(camera,'Camera','Carry My Bags');
const heads=new Map(Object.entries(CHARS).map(([k,p])=>[p.headMesh,p]));
heads.set(duel.r.headMesh,duel.r);
const visible=[];
const q=new T.Quaternion(),pos=new T.Vector3(),scale=new T.Vector3();
for(let f=0;f<data.frames;f++){
  const t=f/30;
  S.applyTimeline(t);
  direct(S,t,f,duel);
  scene.updateMatrixWorld(true);

  if(score.shots.some(shot=>shot.sample===f)){
    const ray=new T.Raycaster(camera.position,camera.getWorldDirection(new T.Vector3()),0.05,80);
    const visibleMesh=o=>o.isMesh&&!o.isInstancedMesh&&o.material.opacity>.15&&isOn(o);
    function isOn(o){return !o||o.visible&&isOn(o.parent)}
    const hit=ray.intersectObjects(items.filter(visibleMesh),false)[0];
    if(hit)console.log(f,hit.distance.toFixed(2),hit.object.name,hit.object.parent.name);
  }
  const u=S.gradePass.uniforms;
  push(data.grade,f,[u.uBlackFade.value,u.uImpactFlash.value,camera.fov,S.windUniforms.uWindStrength.value]);
  push(data.lights,f,[...rgb(scene.background),...rgb(S.hemiLight.color),S.hemiLight.intensity,
    ...[S.keyLight,S.rimLight,S.warmPoint,S.coldPoint,S.accentPoint].flatMap(l=>[...rgb(l.color),l.intensity,...vec(l.position)])]);
  for(let i=0;i<items.length;i++){
    const o=items[i],d=data.objects[i];
    const on=visible[i]=o.visible&&(d.parent<0||visible[d.parent]);
    if(!f||on!==d.on.at(-1)[1])d.on.push([f,on]);
    if(!on&&d.tr.length)continue;
    const reparent=d.parent<0&&o.parent&&o.parent!==scene;
    if(reparent)o.matrixWorld.decompose(pos,q,scale);
    push(d.tr,f,reparent?[...vec(pos),...vec(q),...vec(scale)]:[...vec(o.position),...vec(o.quaternion),...vec(o.scale)]);
    if(!o.isMesh)continue;
    const m=o.material,U=m.uniforms||{}, mat=data.materials[d.mat];
    if(mat.kind==='face'){
      const face=heads.get(o)?._curFace||(hua?'hero_tired':'hero_calm');
      if(face!==d.look.at(-1)?.[1])d.look.push([f,face]);
    }else if(mat.keys.at(-1)?.[0]!==f){
      push(mat.keys,f,[U.uOpacity?.value??m.opacity,m.emissiveIntensity??1,
        U.uFlash?.value??U.uProgress?.value??U.uRedGlow?.value??0,...rgb(m.color),...rgb(m.emissive)]);
    }
  }
}
console.log(data.frames,items.length,'nodes',Object.keys(data.materials).length,'materials');
fs.writeFileSync(out+'/cache/cut.json',JSON.stringify(data));
