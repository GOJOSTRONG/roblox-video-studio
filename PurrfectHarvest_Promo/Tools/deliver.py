from pathlib import Path
import json, zipfile
items=json.loads(Path('Manifests/Sprites.json').read_text(encoding='utf-8'))
for item in items:
 assert Path(item['source']).stat().st_size>200, item
 assert (Path('Assets/SpriteSheets')/item['sheet']).is_file()
assert len(items)==241
with zipfile.ZipFile('PurrfectHarvest_Studio_and_Assets.zip','w',compression=zipfile.ZIP_DEFLATED,compresslevel=1) as package:
 for folder in ['Studio','Assets','Manifests']:
  for p in sorted(Path(folder).rglob('*')):
   if p.is_file() and p.suffix!='.lock': package.write(p)
 for p in ['README.md','Video/Trailer_Cover.png','Tools/score.py','Tools/graphics.cjs','Tools/AtlasCapture.luau','Tools/finish.ps1','Tools/verify.ps1']:
  package.write(p)
with zipfile.ZipFile('PurrfectHarvest_Studio_and_Assets.zip') as package:
 assert package.testzip()==None
 print('Zip verified',len(package.namelist()))
