const fs=require("fs"),sharp=require("sharp"),z=require("zlib");
const out="Assets/Individual_PNGs/";
(async()=>{
for(const key in require("../Manifests/AssetIds.json")){
 const [w,h,str]=fs.readFileSync("Tools/icons/"+key+".z64","utf8").trim().split(/\s+/);
 const cat=({food:"CatFoods",seed:"Seeds",crop:"Crops",tool:"Tools",cook:"Ingredients",gp:"Currencies",golden:"Currencies"})[key.split("_")[0]];
 fs.mkdirSync(out+cat,{recursive:true});
 const buf=z.zstdDecompressSync(Buffer.from(str,"base64"));
 await sharp(buf,{raw:{width:+w,height:+h,channels:4}}).png().toFile(out+cat+"/"+key+".png");
}
for(const f of fs.readdirSync("../build_assets/loading_screen_assets/sliced").filter(f=>f.includes("fx_"))){
 fs.mkdirSync(out+"Effects",{recursive:true});fs.copyFileSync("../build_assets/loading_screen_assets/sliced/"+f,out+"Effects/"+f.slice(3))
}
})()
