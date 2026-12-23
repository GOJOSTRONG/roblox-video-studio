// Assemble the continuous Blender review with its exact 48 kHz score interval.
import fs from 'node:fs';
import {execFileSync as run} from 'node:child_process';
import {fileURLToPath} from 'node:url';
process.chdir(fileURLToPath(new URL('.',import.meta.url)));
const ep=Number(process.argv[2]);
if(ep===3)process.chdir('../../carry-my-bags-ep3-red-gate/blender');
if(![2,3].includes(ep))throw Error('Choose 2 or 3');
const frames=fs.readFileSync('Fight samples.csv','utf8').trim().split(/\r?\n/).slice(1).map(r=>+r.split(',')[1]);
const count=frames.length,start=frames[0],end=start+count;
if(process.argv[3]==='range'){console.log(start+'-'+end);process.exit(0)}
const filename='Fight review.mp4';
for(const f of frames)if(!fs.existsSync('cache/action/'+f+'.png'))throw Error('Missing '+f);
const opts={encoding:'utf8',windowsHide:true};
run('ffmpeg',['-v','error','-y','-framerate','30','-start_number',String(start),'-i','cache/action/%04d.png',
 '-i','Review.flac','-af','atrim=start_sample='+start*1600+':end_sample='+end*1600+',asetpts=PTS-STARTPTS,afade=in:d=0.008,afade=out:st='+(count/30-.041)+':d=0.04',
 '-vf','trim=end_frame='+count+',setpts=PTS-STARTPTS','-c:v','libx264','-crf','14','-pix_fmt','yuv420p',
 '-c:a','aac','-b:a','192k','-movflags','+faststart',filename],opts);
const {streams:[v,a]}=JSON.parse(run('ffprobe',['-v','error','-show_streams','-of','json',filename],opts));
const times=JSON.parse(run('ffprobe',['-v','error','-select_streams','v','-show_frames','-show_entries','frame=pts_time','-of','json',filename],opts)).frames;
if(+v.nb_frames!==count||times.some(({pts_time},i)=>Math.abs(+pts_time-i/30)>.00001)||Math.abs(v.duration-a.duration)>.002)throw Error('Review timing mismatch');
console.log(ep,v.r_frame_rate,count,v.duration,a.duration);

