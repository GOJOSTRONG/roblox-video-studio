const sharp=require("sharp"),fs=require("fs");
sharp.cache(false);sharp.concurrency(1);
const base='Assets/Individual_PNGs/';
const tile=(file,w)=>sharp(base+file+'.png').resize(w,w,{fit:"contain",background:"#00000000"}).png().toBuffer();
const logo=w=>sharp("Assets/Branding/PurrfectHarvest.png").resize(w).toBuffer();
const svg=(w,h,s)=>Buffer.from('<svg width="'+w+'" height="'+h+'" xmlns="http://www.w3.org/2000/svg"><g font-family="Segoe UI" font-weight="900" text-anchor="middle">'+s+'</g></svg>');
const label=(x,y,size,str,color='#fff8d2')=>'<text x="'+x+'" y="'+(y+5)+'" font-size="'+size+'" stroke="#52254a" stroke-width="15" stroke-linejoin="round">'+str+'</text><text x="'+x+'" y="'+y+'" font-size="'+size+'" fill="'+color+'">'+str+'</text>';
const clear=(w,h)=>sharp({create:{width:w,height:h,channels:4,background:"#00000000"}});
(async()=>{
const end=svg(1080,1920,'<defs><linearGradient id="shade" x2="0" y2="1"><stop stop-color="#30173b" stop-opacity=".58"/><stop offset=".54" stop-color="#30173b" stop-opacity="0"/></linearGradient></defs><rect width="1080" height="1050" fill="url(#shade)"/>'+label(512,687,45,'Grow your garden. Raise your cats.')+'<rect x="223" y="1502" rx="62" width="580" height="122" fill="#452643"/><rect x="223" y="1490" rx="62" width="580" height="122" stroke="#fff5d6" stroke-width="8" fill="#9ee089"/><text x="513" y="1569" font-size="56" fill="#234837">Play now on Roblox</text>');
await clear(1080,1920).composite([{input:end},{input:await logo(806),left:110,top:151}]).png().toFile('Assets/Branding/EndCard.png');
const wheat=await tile("Crops/crop_wheat",158),gold=await tile("Currencies/gp_icon_gold_coins",110),food=await tile("CatFoods/food_meadow_kibble",165);
const panel='<rect x="8" y="15" width="744" height="180" rx="75" fill="#402042" opacity=".7"/><rect x="8" y="7" width="744" height="180" rx="75" stroke="#fffce4" stroke-width="9" fill="#fff0cd"/>';
await clear(760,210).composite([{input:svg(760,210,panel+'<g font-size="48" fill="#573347"><text x="177" y="117">×2</text><text x="246" y="117">+</text><text x="452" y="116">1,000</text><text x="553" y="115">›</text></g>')},{input:wheat,left:0,top:12},{input:gold,left:269,top:43},{input:food,left:580,top:12}]).png().toFile('Assets/Branding/Bakery.png');
for(const [name,path,str] of [['Harvest','Crops/crop_wheat','+1'],['Paw','Currencies/golden_paw','']]){
await clear(265,180).composite([{input:svg(265,180,str?label(204,116,62,str):'' )},{input:await tile(path,159),left:str?0:48,top:6}]).png().toFile('Assets/Branding/'+name+'.png')
}
})()

