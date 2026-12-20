const fs=require('fs'),b=fs.readFileSync("QA/"+process.argv[2]+".rgb"),n=24*42*3;
let cuts=[];for(let x=n;x<b.length;x+=n){
 let del=0;for(let i=0;i<n;i++)del+=Math.abs(b[x+i]-b[x+i-n]);
 if(del/n>5)cuts.push([x/n,Math.round(del/n*10)/10])
}
console.log("frames",b.length/n);
console.log(JSON.stringify(cuts.sort((a,b)=>b[1]-a[1]).slice(0,29).sort((a,b)=>a[0]-b[0])))
