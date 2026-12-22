// Create the labeled board or five-beat motion review after review.py.
import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
process.chdir(fileURLToPath(new URL('.',import.meta.url)));
const run=(app,args)=>execFileSync(app,args,{encoding:'utf8',maxBuffer:8e6,windowsHide:true});
const ff=(...args)=>run('ffmpeg',['-nostdin','-y','-hide_banner','-loglevel','error',...args]);
const probe=file=>JSON.parse(run('ffprobe',['-v','error','-show_entries','stream=codec_name,width,height,pix_fmt,sample_rate,nb_frames,r_frame_rate,duration','-of','json',file])).streams;
const cuts=JSON.parse(fs.readFileSync('cache/cut.json')).shots;
const clips=[[66,114],[1180,1216],[2734,2788],[3478,3538],[3834,3870]];
const frameList=clips.flatMap(([a,b])=>Array.from({length:b-a},(_,i)=>a+i));
const file=(dir,n)=>'cache/'+dir+'/'+String(n).padStart(4,'0')+'.png';
function concat(dir,frames){
  const filenames=frames.map(n=>file(dir,n));
  for(const f of filenames)if(!fs.existsSync(f))throw Error('Missing '+f);
  const list='cache/'+dir+'.txt';
  fs.writeFileSync(list,filenames.map(path=>"file '"+path.slice(6)+"'").join('\n'));
  return ['-f','concat','-safe','0','-i',list];
}
function board(){
  const frames=cuts.map(([f],i)=>i===0?48:i===18?1293:Math.floor((f+(cuts[i+1]?.[0]??4152))/2));
  const dims=probe(file('boards',frames[0]))[0];
  if(dims.width!==216||dims.height!==384)throw Error('Use 20% review frames');
  const font=process.platform==='win32'?"fontfile='C\\:/Windows/Fonts/consolab.ttf'":"font=monospace";
  const labels=cuts.map(([f,label],i)=>"drawtext="+font+":text='"+String(i+1).padStart(2,'0')+"   "+label.replace('Insert','INS ')+ "   F"+String(f).padStart(4,'0')+"':fontsize=15:fontcolor=0xf5dca8:x=11:y=391:enable='eq(n,"+i+")'");
  const filter=['pad=216:412:0:0:color=0x101724',...labels,'tile=8x7:padding=5:margin=6:color=0x070d18'].join(',');
  ff(...concat('boards',frames),'-vf',filter,'-frames:v','1','-q:v','2','Shot board.jpg');
  fs.writeFileSync('Shots.csv','Sequence,Shot,In,Out inclusive,Board sample\n'+cuts.map(([f,l],i)=>[i+1,l,f,(cuts[i+1]?.[0]??4152)-1,frames[i]].join(',')).join('\n'));
}
function sound(){
  // Cut around the effects themselves so the original narration never starts mid-word.
  const cues=[
    ['../assets/bgm/soft_synth.mp3',0,8,7.8,.22],
    ['whoosh-short',.35,.105,.47,.58],['bag_thud',25/30,.01,.80,.92],
    ['electric_spark',1.65,0,.42,.30],['lid_slam',67/30,.095,.46,.85],
    ['whoosh-short',2.86,.105,.33,.49],['metal_shatter',118/30,.105,.52,.94],
    ['impact-bass-1',118/30,.045,1.18,.72],
    ['impact-bass-2',150/30,.02,1.78,.91],['rubble_crash',168/30,3.68,.84,.65],
    ['ping',213/30,.31,.69,.46]];
  const files=cues.map(([n])=>n.startsWith('..')?n:'../assets/sfx/'+n+'.mp3');
  const inputs=files.flatMap(p=>['-i',p]);
  const lines=cues.map(([,start,offset,len,gain],i)=>{
    const dur=Math.min(+probe(files[i])[0].duration-offset,len);
    if(dur<.01)throw Error(files[i]+' is too short');
    const fade=Math.min(.15,dur*.25);
    return '['+i+':a]atrim=start='+offset+':duration='+dur+',asetpts=PTS-STARTPTS,aresample=48000,volume='+gain+',afade=t=in:d=.006,afade=t=out:st='+(dur-fade)+':d='+fade+',adelay='+Math.round(start*1000)+':all=1[a'+i+']';
  });
  const mix=cues.map((_,i)=>'[a'+i+']').join('')+'amix=inputs='+cues.length+':normalize=0,apad,atrim=duration=7.8,loudnorm=I=-14:TP=-1.5:LRA=11,volume=-0.6dB,aresample=48000[out]';
  ff(...inputs,'-filter_complex',[...lines,mix].join(';').replaceAll('d=.006','d=0.006'),'-map','[out]','-ac','2','cache/review.wav');
}
function reel(){
  const first=probe(file('reel',frameList[0]))[0];
  if(first.width!==270||first.height!==480)throw Error('Use 25% preview frames');
  const out='Motion preview.mp4';
  ff(...concat('reel',frameList),'-i','cache/review.wav','-map','0:v','-map','1:a','-vf','settb=1/30,setpts=N','-r','30','-c:v','libx264','-pix_fmt','yuv420p','-crf','15','-c:a','aac','-b:a','192k','-ar','48000','-movflags','+faststart','-metadata','title=Carry My Bags | Motion study',out);
  const [v,a]=probe(out);
  if(+v.nb_frames!==frameList.length||Math.abs(+v.duration-7.8)>.01||a.sample_rate!=='48000')throw Error(JSON.stringify([v,a]));
  run('ffmpeg',['-nostdin','-v','error','-xerror','-i',out,'-f','null','-']);
  console.log(v,a);
}
for(const arg of process.argv.slice(2)){
  if(arg==='frames')console.log(frameList.join(','));
  if(arg==='sound')sound();
  if(arg==='reel')reel();
  if(arg==='board')board();
}
