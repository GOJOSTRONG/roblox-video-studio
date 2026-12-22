// Evaluate the project's actual score without a browser, renderer or network.
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { dress,wind } from './dressing.mjs';
import { direct } from './performance.mjs';
process.chdir(fileURLToPath(new URL('.',import.meta.url)));
fs.mkdirSync('cache',{recursive:true});
const read = name => fs.readFileSync('../webgl/'+name+'.js','utf8');
for(const mod of ['sets','shaders']) fs.writeFileSync('cache/'+mod+'.js',read(mod));
const src=read('scene').replaceAll('\r','');
const span=(a,b)=>src.slice(src.indexOf(a),src.indexOf(b,src.indexOf(a)));
const program=[
  "import * as THREE from 'three'; import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';",
  span('import {\n  CinematicGradeAOShader','const W ='),
  'const W=1080,H=1920;',span('const scene =','const composer ='),
  'const gradePass=CinematicGradeAOShader, bloomPass={}, window={}, mirrorRT={texture:null};',
  'let mirrorSurfaceMesh=null, needMirrorPass=false;',
  span('const hemiLight','function loadGLB'),
  `const loadGLB=name=>globalThis.readModel(name);
  const faceCache=new Map(), loadFaceImg=async name=>name;
  function makeSkinFaceTexture(name){return texLoader.load(FACES_BASE+'/'+name+'.png')}
  function addContactShadow(){return {visible:true}}
  const fetch=async()=>({json:async()=>globalThis.score});`,
  span('function getRigParts','function addContactShadow'),
  span('let AUDIO_META','function updateLiveMirrorReflection'),
  'export {init,window,scene,camera,CHARS,PROPS,SETS,REFS,palmFlame1,palmFlame2,applyTimeline,activeShotLabel,activeFocalTarget,keyLight,rimLight,hemiLight,warmPoint,coldPoint,accentPoint,gradePass,windUniforms};',
].join('\n');
if(!program.includes('buildAllSets,')||!program.includes('function applyTimeline')) throw Error('Score layout changed');
fs.writeFileSync('cache/score.mjs',program);
globalThis.self=globalThis;
globalThis.score=JSON.parse(fs.readFileSync('../assets/audio/vo-words.json'));
// Embedded GLB face cards are replaced by the project's animated skin decals.
T.TextureLoader.prototype.load=function(url,done){
  const tex=new T.Texture(); tex.name=url.split('/assets/')[1]||'';
  if(done)queueMicrotask(()=>done(tex)); return tex;
};
globalThis.readModel=async name=>{
  const b=fs.readFileSync('../assets/models/'+name+'.glb');
  const {scene}=await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.length),'');
  return scene;
};
const S=await import('./cache/score.mjs');
await S.init(); if(!S.window.SCENE_READY)throw Error(S.window.SCENE_ERROR);
const {scene,camera,CHARS,PROPS,SETS,REFS}=S;
dress(S);
const data={objects:[],geometry:{},materials:{},shots:[],grade:[],lights:[],frames:Math.ceil(score.duration*30)};
const refs=new Map();
for(const [k,v] of Object.entries(REFS))for(const x of [v].flat())if(x?.isObject3D)refs.set(x,k);
// Lift the fringe just clear of the expression cards and expose recessed monster details.
for(const p of [CHARS.hero_hunter,CHARS.hero_martial])p.root.traverse(o=>{
  if(o.name.endsWith('_Hair'))o.position.y+=.068;
});
CHARS.towering_monster.root.traverse(o=>{
  if(o.name.includes('_EyeHi_'))o.position.z=1.405;
  if(o.name.includes('_Tooth_')){o.position.z=1.64;o.scale.multiplyScalar(1.42)}
  if(o.name.endsWith('MouthCavity'))o.position.z=.73;
});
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
  const id=items.length, d={name:name||refs.get(o)||o.name||o.geometry?.type||'Pivot',group,parent,
    tr:[],on:[],look:[],mat:null};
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
    const kind=o.name.endsWith('_HeadMesh')?'face':o.name==='MirrorLiveSurface'?'mirror':
      u.uInner?'flame':u.uCoreColor?'gate':u.uProgress?'ink':u.uGlitch?'panel':u.uBaseColor?'water':u.uColor?'rays':m.isMeshBasicMaterial?'flat':'surface';
    d.mat=kind==='face'?'face'+id:m.id;
    data.materials[d.mat]={kind,name:m.name||kind,col:rgb(m.color||u.uInner?.value||u.uCoreColor?.value||u.uBaseColor?.value||u.uColor?.value),
      emit:rgb(m.emissive),metal:m.metalness??0,rough:m.roughness??.55,map:map?.name||'',
      repeat:map?.repeat.toArray()||[1,1],flip:map?.flipY===false,normal:m.normalMap?.name,roughMap:m.roughnessMap?.name,keys:[]};
  }
  items.push(o);data.objects.push(d);
  for(const ch of o.children)register(ch,group,null,id);
}
const names=['','Dungeon threshold','Hearth cave','Rank office','Alley and apartment','Ink passage','Silk canopy','Red courtyard','Moon pond','Training grounds','War gates','','','Breach avenue'];
for(const [k,o] of Object.entries(SETS))if(names[k])register(o,'Set '+k.padStart(2,'0')+' '+names[k],names[k]);
for(const [k,p] of Object.entries(CHARS)) register(p.root,'Cast '+k,k);
for(const [k,o] of Object.entries(PROPS))register(o,'Prop '+k,k);
register(S.palmFlame1,'FX','Fire palm');register(S.palmFlame2,'FX','Fire tip');
register(camera,'Camera','Carry My Bags');
const heads=new Map(Object.entries(CHARS).map(([k,p])=>[p.headMesh,p]));
// Keep the captain's weapon fully editable in hand space.
const blade=data.objects[items.indexOf(PROPS.shatter_blade)];
blade.parent=items.indexOf(CHARS.enemy_captain.handR);
const visible=[];
const q=new T.Quaternion(),pos=new T.Vector3(),scale=new T.Vector3();
for(let f=0;f<data.frames;f++){
  const t=f/30;
  S.applyTimeline(t);
  direct(S,t,f);wind(S,t);
  scene.updateMatrixWorld(true);
  if(S.activeShotLabel!==data.shots.at(-1)?.[1])data.shots.push([f,S.activeShotLabel]);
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
    if(d===blade){
      items[blade.parent].matrixWorld.clone().invert().multiply(o.matrixWorld).decompose(pos,q,scale);
    }else if(reparent)o.matrixWorld.decompose(pos,q,scale);
    push(d.tr,f,(reparent||d===blade)?[...vec(pos),...vec(q),...vec(scale)]:[...vec(o.position),...vec(o.quaternion),...vec(o.scale)]);
    if(!o.isMesh)continue;
    const m=o.material,U=m.uniforms||{}, mat=data.materials[d.mat];
    if(mat.kind==='face'){
      const face=heads.get(o)?._curFace||'hero_tired';
      if(face!==d.look.at(-1)?.[1])d.look.push([f,face]);
    }else if(mat.keys.at(-1)?.[0]!==f){
      push(mat.keys,f,[U.uOpacity?.value??m.opacity,m.emissiveIntensity??1,
        U.uFlash?.value??U.uProgress?.value??U.uRedGlow?.value??0,...rgb(m.color),...rgb(m.emissive)]);
    }
  }
}
for(const d of data.objects)if(!d.on.some(x=>x[1]))console.log('Offstage',d.group,d.name);
console.log(data.shots,items.length,'nodes',Object.keys(data.materials).length,'materials');
fs.writeFileSync('cache/cut.json',JSON.stringify(data));
