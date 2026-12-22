# Carry My Bags · Episode 1 · The Real World

Open **The Real World.blend** in Blender 5.3. The file opens at Gary’s awakening. Jump to **frame 0** and press **Space** to play from the rain outside the gate. Use **F12** for the rendered face, glass, lighting and compositor. The lightweight solid viewport omits the expression textures and glow. Turn on Viewport Overlays to see the pivots.

The edit runs **2 minutes 53.5 seconds** at 30 fps. Its 5,205 frames cover all 15 scenes in the [expanded direction sheet](../director-cut.md). The sheet names 43 shots. I split the pack catch to give the planted boots their own shot, **06B2**, bringing the marker count to 44.

- [Motion preview](Motion%20preview.mp4) shows seven short Cycles excerpts at 216 × 384 and 30 fps. It includes the scanner, catch, canteen, lid slam, Mount Hua, eye flash and HUD fracture. The last two excerpts contain flashing images.
- [Unmeasurable](Unmeasurable.png) is the 1080 × 1920 render from frame 4880.
- [Shot board](Shot%20board.jpg) shows one rendered sample per shot. The label gives the first frame. [Shots.csv](Shots.csv) also lists the sample frame. The black frame at 13D marks the silent return to Earth.
- [Timing.json](Timing.json) maps the [script](../script-timed.json) to this edit. [Episode 1.srt](Episode%201.srt) is a separate reading guide with estimated phrase timings. The expanded story has no recorded voice track here. Retiming to a final voice performance may shift these marks.
- The packed 48 kHz stereo FLAC contains music and effects. The three silent intervals are 133.35–134.00, 149.45–150.00 and 156.28–157.00 seconds. Check the FLAC for sample-accurate silence. AAC encoding can introduce a short filter tail.

## Animation controls

Gary wears golden blonde hair on Earth, including after he wakes. In Murim he has black hair and a gold clasp. The two rigs use separate materials. Compare the gate at frame 92, Mount Hua at frame 4244 and the return to Earth at frame 4699. Edit the Earth palette in `stage.mjs` under `name==='Gary'`. The source models keep their original materials.

Character roots move the actors through the sets. Head, torso, shoulder and hip pivots are keyed in local space. The stage parent converts the source Y-up axes into Blender’s Z-up coordinates. The hand sockets guide the baked prop paths. If you retime a hand in Blender, retime its held prop with it. The NLA Editor contains 12 prop actions. Display lettering is editable Blender text.

| Frames | Action | Find in the Outliner |
| ---: | --- | --- |
| 629–631 | Three-frame gold vein | Hidden vein |
| 882–962 | Gary swings the bag onto his shoulder | Pack, Pack_LooseStrap |
| 963–1202 | Leak, rice bowl, bootlaces and stand | Leak, Cold breakfast, Lace tension |
| 1556–1690 | Throw, catch, flinch and planted feet | HeroHunter_Torso, HeroHunter_Sole_L, HeroHunter_Sole_R |
| 1998–2105 | Cloth passes along the blade | Blade, Cleaning rag, Stain1 |
| 2322–2548 | Matched payout windows | Display Pay, Display Wage |
| 2670–2762 | Strap break and canteen stop | Frayed strap pivot, Case tipping hinge, Steel canteen |
| 2850–3226 | Coins, dismissal and watching crowd | Pay scatter, Display Fired |
| 3360–3587 | Five-petal mark and stair climb | Plum crest, Capsule, COL_Set 07 Stairwell |
| 3588–4000 | Clock, closing lid and vortex | Clock housing, Capsule_LidPivot, Capsule_LatchPivot |
| 4020–4483 | Sleeping Gary, breathing rings and Tom | COL_Set 08 Mount Hua, Hua, Tom, Meridian |
| 4500–4688 | Clock advance, latch release and mist | Clock housing, Vapor |
| 4710–4711 | Two-frame impact | CMB compositor node group |
| 4871–4892 | Rank display splits | Window left, Window right, Display Error |
| 5148–5204 | Locked gaze, then black on 5204 | Camera, HeroHunter_HeadMesh |

The stair climb is condensed into three steps. The five-petal emblem uses geometry. The ending uses a gold and cyan shader on the existing glow-eye texture. The rigs use rigid block hands for the grips and gestures.

## Render locally

The saved project uses Cycles at 1080 × 1920 with denoising. The full episode is in the Blender timeline. The included movie is an excerpt reel. Use PowerShell in this folder with FFmpeg available on PATH.

```powershell
$blender = 'C:\Program Files\Blender Foundation\Blender 5.3\blender.exe'
& $blender -b 'The Real World.blend' --python-exit-code 1 -P verify.py
& $blender -b 'The Real World.blend' --python-exit-code 1 -P render_movie.py -- --start 1556 --end 1585 --percent 25 --samples 4 --output 'Catch.mp4'
& $blender -b 'The Real World.blend' --python-exit-code 1 -P render_movie.py
```

The last command exports the complete edit with packed audio to **The Real World.mp4**. Allow disk space for a PNG sequence under cache. The renderer resumes finished frames with the same settings and file timestamp. Select a new output name for another export.

## Rebuild from source

A rebuild replaces the generated Blender file. Save hand edits to a separate file first. The scripts use Node.js, Three.js 0.175.0, Python with NumPy, FFmpeg, FFprobe and Blender 5.3. The source meshes, faces and audio come from the sibling projects **carry-my-bags** and **carry-my-bags-ep1**. The font comes from the studio assets directory. See the [audio credits](../../carry-my-bags-ep1/assets/sfx/CREDITS.md).

```powershell
npm install --no-save --package-lock=false three@0.175.0
node capture.mjs
python mix.py
& $blender -b --factory-startup --python-exit-code 1 -P build.py
& $blender -b 'The Real World.blend' --python-exit-code 1 -P review.py -- 20 4 cache/board score
node deliver.mjs board
$frames = node deliver.mjs
& $blender -b 'The Real World.blend' --python-exit-code 1 -P review.py -- 20 3 cache/reel $frames
node deliver.mjs reel
```

Change timing in **score.mjs**, geometry in **stage.mjs** and motion in **timeline.mjs**. Run capture from this folder so its cache and timing files stay together. Blender creates native geometry, materials, keyed transforms, lighting and effects from that cache. The saved scene opens without the generator or sibling projects.
