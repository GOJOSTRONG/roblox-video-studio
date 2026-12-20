param([string]$Name="Take3",[int[]]$Cuts)
$ErrorActionPreference="Stop"
Set-Location (Split-Path $PSScriptRoot)
$ff=(Get-ChildItem Tools\.packages\imageio_ffmpeg\binaries\ffmpeg-*.exe | Select-Object -First 1).FullName
if (!$ff) {$ff="ffmpeg"}
function Invoke-FilmEncoder {
 & $ff -loglevel error -nostdin -y -threads 2 @args
 if ($LASTEXITCODE -ne 0) {throw "FFmpeg failed $LASTEXITCODE"}
}
if ($Cuts.Count -ne 11) {throw "Specify 11 cut frames in the source file at 30 fps."}
$files=@()
foreach ($i in (0..9)){
 $seek=($Cuts[$i]+1)/30
 $len=$Cuts[$i+1]-$Cuts[$i]-2
 $file="shot$($i+1).mp4"
 $f=90/$len
 Invoke-FilmEncoder -ss $seek -i "RawFootage/$Name.mp4" -filter_threads 2 -vf "trim=end_frame=$len,setpts=(PTS-STARTPTS)*$f,fps=60,tpad=stop_mode=clone:stop_duration=0.2,trim=end_frame=180,setsar=1,format=yuv420p" -an "-c:v" libx264 -crf 12 -preset ultrafast -threads 2 "RawFootage/$file"
 $files+="file '$file'"
}
$files | Set-Content RawFootage/shots.txt -Encoding ascii
Invoke-FilmEncoder -f concat -safe 0 -i RawFootage/shots.txt -filter_threads 2 -vf "crop=468:832:8:0,scale=1080:1920:flags=lanczos,setsar=1,format=yuv420p" -an "-c:v" libx264 -crf 18 -preset ultrafast -threads 3 -tune zerolatency -movflags +faststart Video/PurrfectHarvest_Clean_30s.mp4
Write-Output "Clean master encoded"
$filter="[1:v]format=rgba[grain];[2:v]format=rgba[recipe];[3:v]format=rgba[paw];[4:v]format=rgba[title];[0:v][grain]overlay=x=420:y='880-505*(t-9.7)':enable='between(t,9.7,10.8)'[a];[a][recipe]overlay=x=130:y='1390+max(0,1-(t-12.45)*6)*390':enable='between(t,12.45,14.94)'[b];[b][paw]overlay=x=635:y='730-300*mod(t-18.38,1)':enable='between(t,18.38,20.94)*lt(mod(t-18.38,1),0.62)'[c];[c][title]overlay=x=0:y='max(0,1-(t-27.05)*4)*(-1920)':enable='gte(t,27.05)',fade=t=out:st=29.77:d=0.23,format=yuv420p[final]"
Invoke-FilmEncoder -i Video/PurrfectHarvest_Clean_30s.mp4 -i Assets/Branding/Harvest.png -i Assets/Branding/Bakery.png -i Assets/Branding/Paw.png -i Assets/Branding/EndCard.png -i Assets/Audio/TrailerMix.wav -filter_complex_threads 2 -filter_complex $filter -map '[final]' -map '5:a' "-c:v" libx264 -crf 19 -threads 3 -preset ultrafast -tune zerolatency "-c:a" aac "-b:a" 192k -ar 48000 -t 30 -movflags +faststart Video/PurrfectHarvest_Shorts_30s.mp4
Invoke-FilmEncoder -ss 29.35 -i Video/PurrfectHarvest_Shorts_30s.mp4 "-frames:v" 1 Video/Trailer_Cover.png
Write-Output "Trailer encoded"


