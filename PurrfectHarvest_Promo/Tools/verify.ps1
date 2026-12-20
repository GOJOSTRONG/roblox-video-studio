$ErrorActionPreference="Continue"
Set-Location (Split-Path $PSScriptRoot)
$ff=(Get-ChildItem Tools\.packages\imageio_ffmpeg\binaries\ffmpeg-*.exe | Select-Object -First 1).FullName
if(!$ff){$ff="ffmpeg"}
foreach ($file in Get-ChildItem Video\*.mp4) {
 $key=$file.BaseName
 $log="QA/$key.log"
 & $ff -y -hide_banner -threads 2 -i $file.FullName -map 0 -c copy -f null - 2> $log
 Get-Content $log | Select-String 'Duration:|Video:|Audio:|frame=' | ForEach-Object { $_.Line } | Select-Object -First 7
}
& $ff -y -loglevel error -threads 2 -i Video/PurrfectHarvest_Shorts_30s.mp4 -filter_threads 2 -vf "fps=1,scale=142:252,tile=6x5" -frames:v 1 -q:v 2 QA/Final.jpg
& $ff -y -loglevel error -i Video/Trailer_Cover.png -vf scale=324:576 -frames:v 1 QA/Cover.png
