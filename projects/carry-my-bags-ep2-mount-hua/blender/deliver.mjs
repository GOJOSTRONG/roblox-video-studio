// Create the labeled board or short motion review after review.py.
import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
process.chdir(fileURLToPath(new URL('.',import.meta.url)));
const ep=Number(process.argv[2]);
if(ep===3)process.chdir('../../carry-my-bags-ep3-red-gate/blender');
if(![2,3].includes(ep))throw Error('Choose 2 or 3');
const run=(app,args)=>execFileSync(app,args,{encoding:'utf8',maxBuffer:8e6,windowsHide:true});
const ff=(...args)=>run('ffmpeg',['-nostdin','-y','-hide_banner','-loglevel','error',...args]);
const probe=file=>JSON.parse(run('ffprobe',['-v','error','-show_entries','stream=codec_name,width,height,pix_fmt,sample_rate,nb_frames,r_frame_rate,duration','-of','json',file])).streams;
const {shots,duration}=JSON.parse(fs.readFileSync('Timing.json'));
const cuts=shots.map(s=>[s.frame,s.id]);
const clips=({"2":[[1429,1455],[2144,2170],[2405,2425],[4011,4038],[4076,4098]],"3":[[1581,1607],[3082,3106],[4221,4248],[4523,4549],[4732,4759]]})[ep];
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
  const frames=shots.map(s=>s.sample);
  const dims=probe(file('board',frames[0]))[0];
  if(dims.width!==162||dims.height!==288)throw Error('Use 15% review frames');
  const font=process.platform==='win32'?"fontfile='C\\:/Windows/Fonts/consolab.ttf'":"font=monospace";
  const labels=cuts.map(([f,label],i)=>"drawtext="+font+":text='"+String(i+1).padStart(2,'0')+"   "+label.replace('Insert','INS ')+ "   F"+String(f).padStart(4,'0')+"':fontsize=13:fontcolor=0xf5dca8:x=10:y=295:enable='eq(n,"+i+")'");
  const filter=['pad=162:316:0:0:color=0x101724',...labels,'tile='+(ep===2?'9x7':'11x5')+':padding=5:margin=6:color=0x070d18'].join(',');
  ff(...concat('board',frames),'-vf',filter,'-frames:v','1','-q:v','2','Shot board.jpg');
  fs.writeFileSync('Shots.csv','Sequence,Shot,In,Out inclusive,Board sample\n'+cuts.map(([f,l],i)=>[i+1,l,f,(cuts[i+1]?.[0]??duration*30)-1,frames[i]].join(',')).join('\n'));
}
function reel(){
  const out='Motion preview.mp4';
  const parts=clips.map(([a,b],i)=>'[1:a]atrim=start_sample='+a*1600+':end_sample='+b*1600+',asetpts=PTS-STARTPTS,afade=t=in:d=0.012,afade=t=out:st='+((b-a)/30-.022)+':d=0.022[a'+i+']');
  parts.push(clips.map((_,i)=>'[a'+i+']').join('')+'concat=n='+clips.length+':v=0:a=1[out]');
  ff(...concat('reel',frameList),'-i','Review.flac','-filter_complex',parts.join(';'),'-map','0:v','-map','[out]','-vf','settb=1/30,setpts=N','-r','30','-c:v','libx264','-pix_fmt','yuv420p','-crf','15','-c:a','aac','-b:a','192k','-ar','48000','-movflags','+faststart','-metadata','title=Carry My Bags | Episode '+ep+' combat',out);
  const [v,a]=probe(out);
  if(+v.nb_frames!==frameList.length||v.r_frame_rate!=='30/1'||Math.abs(v.duration-a.duration)>.034) throw Error(JSON.stringify([v,a]));
  console.log(v,a);
}
if(process.argv[3]==='board')board();
else if(process.argv[3]==='reel')reel();
else console.log(frameList.join(','));
