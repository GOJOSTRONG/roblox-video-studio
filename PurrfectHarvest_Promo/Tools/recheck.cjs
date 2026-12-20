// Extract paired Studio mattes, pack sprites, and index. Run from the promo root.
const fs=require('node:fs'),sharp=require('sharp');
sharp.cache(false);sharp.concurrency(2);
const rows=require('../Manifests/RenderList.json'),ids=require('../Manifests/AssetIds.json');
const pngs="Assets/Individual_PNGs/",sheets="Assets/SpriteSheets/";
function saveIndex(stem,arr){
 const keys=Object.keys(arr[0]),csv=[keys.join(','),...arr.map(r=>keys.map(k=>'"'+String(r[k]??'').replaceAll('"','""')+'"').join(','))].join('\r\n');
 fs.writeFileSync('Manifests/'+stem+'.csv',csv+'\r\n');
 fs.writeFileSync('Manifests/'+stem+'.json',JSON.stringify(arr,null,2)+'\n')
}
function img(id){return sharp(Buffer.from(fs.readFileSync("Tools/caps/"+id+".jpg64","utf8"),"base64")).removeAlpha().raw().toBuffer({resolveWithObject:true})}
async function unpack(page){
 const a=await img("Tile"+page+"_0"),b=await img("Tile"+page+"_1");
 if(a.info.width!==1080||a.info.height!==1080||a.info.channels!==3)throw Error(JSON.stringify(a.info));
 for(let n=0;n<4;n++){
  const r=rows[(page-1)*4+n]; if(!r) break;
  const out=Buffer.alloc(540*540*4);
  let pixels=0,min=540,max=0;
  for(let y=0;y<540;y++) for(let x=0;x<540;x++){
   const i=(y*540+x)*4,j=((y+(n>>1)*540)*1080+x+(n%2)*540)*3;
   const d=[0,1,2].map(k=>b.data[j+k]-a.data[j+k]).sort((x,y)=>x-y);
   let alpha=255-d[1];
   if(alpha<22)continue;
   if(alpha>227)alpha=255;
   if(alpha>120){pixels++;min=Math.min(min,x,y,539-x,539-y)}
   for(let k=0;k<3;k++) out[i+k]=Math.max(0,Math.min(255,Math.round((a.data[j+k]+b.data[j+k]-255+alpha)*127.5/alpha)));
   out[i+3]=alpha
  }
  if(pixels<700||pixels>270000||min<1) console.log("REVIEW",page,r.name,pixels,min);
  const name=r.name.replaceAll(" ","_");
  fs.mkdirSync(pngs+r.folder,{recursive:true});
  await sharp(out,{raw:{width:540,height:540,channels:4}}).png().toFile(pngs+r.folder+'/'+name+'.png')
 }
}
async function pack(){
 const index=[],thumbs=[];
 for(let dir of fs.readdirSync(pngs)){
  const all=fs.readdirSync(pngs+dir).filter(f=>f.endsWith('.png')).sort();
  for(let page=0;page*64<all.length;page++){
   const files=all.slice(page*64,page*64+64),cols=Math.min(8,Math.ceil(Math.sqrt(files.length))),layers=[];
   const sheet=dir+'_'+(page+1)+'.png';
   for(let i=0;i<files.length;i++){
    const file=files[i],path=pngs+dir+'/'+file,name=file.slice(0,-4),im=sharp(path),m=await im.metadata();
    let x=i%cols*512,y=Math.floor(i/cols)*512;
    index.push({category:dir,name,assetId:ids[name]||'',source:path,sourceWidth:m.width,sourceHeight:m.height,sheet,x,y,width:512,height:512});
    if(dir==='Growth')layers.push({input:await im.resize(512,512,{fit:'contain',background:'#00000000'}).png().toBuffer(),left:x,top:y});
   }
   if(dir!=='Growth')continue;const w=cols*512,h=Math.ceil(files.length/cols)*512;
   await sharp({create:{width:w,height:h,channels:4,background:'#00000000'}}).composite(layers).png().toFile(sheets+sheet);
   await sharp(sheets+sheet).resize(cols*88).flatten({background:'#d0e8df'}).toFile('QA/'+sheet)
  }
 }
 saveIndex("Sprites",index);
 saveIndex("AssetManifest",require("../Manifests/AssetManifest.json"));
 console.log(index.length,"sprites");
}
(async()=>{for(let i=20;i<=Math.ceil(rows.length/4);i++){
 if(!fs.existsSync("Tools/caps/Tile"+i+"_1.jpg64")){console.log("Missing page",i);break}
 await unpack(i)
}
await pack()})().catch(e=>{console.error(e);process.exitCode=1})

