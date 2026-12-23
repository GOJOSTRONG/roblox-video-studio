# Episode 2 · Mount Hua and the War of One Thousand Blades

[Mount Hua.blend](Mount%20Hua.blend) runs for 171 seconds at 30 fps, with 5,130 frames and 61 shot markers across 16 scenes. The [director’s score](../director-cut.md) called for 58 cuts. This edit breaks the training, parry, pivot, crescent and charge into separate camera beats.

The opening rewinds the five minutes Gary spent in the capsule. His Earth rig has honey-blonde hair. Prince Liu has black hair, a gold clasp, wine-red silk for the chamber, an earth-toned robe for training and navy for the war. The plum emblem repeats on the shrine floor and under the cultivation rings.

| Frames | Action and controls |
| ---: | --- |
| 0–149 | Gary’s eyes and the capsule rewind into the tunnel |
| 150–449 | Celadon jug, bronze reflection and the prince’s first reaction |
| 450–989 | Guards at the basin, elders’ gallery and the locked panel by the pond |
| 990–1649 | Lantern stair climb, Tom’s sweep, wooden blade test and catch at 1440 |
| 1650–2219 | Meridian rings, sword practice, rain on the posts, split boulder at 2154 |
| 2220–2489 | Two petal halves separate as the elders stop laughing |
| 2490–3329 | Three terraces, gate hinges, archers and the two sword draws |
| 3330–3779 | Tom takes the flank, Gary pivots, defenders charge |
| 3780–4319 | The General leaps, the blade stops, 18 fragments break away at 4020 |
| 4320–4769 | Golden unlock, farewell bow and portal |
| 4770–5129 | Earth at 11:47, palm flame and red siren |

The army uses 25 rows of 40 Blade Sect warriors and eight rows of 25 defenders. Distant fighters share geometry within each row. Use the row pivots for the march and retreat. Foreground fighters have individual controls. The thousand steps are represented by a shorter staircase and a moving camera.

## Gary’s counterattack

| Frames | Action |
| --- | --- |
| 3414–3464 | Steel parry at 3425. Orbit outside the attacker, plant behind him and cut at 3451 |
| 3465–3486 | Rotate on the left sole and land the right heel at 3478 |
| 3487–3509 | Dash in, vanish for 3494–3496, reappear facing the back, pivot and strike at 3503 |
| 3510–3569 | Launch at 3520, overtake, cut down at 3546 and slam at 3554 |

The [fight review](Fight%20review.mp4) plays the continuous exchange at 30 fps. [Fight keys](Fight%20keys.csv) lists every authored pose, absolute and move-local seconds, outgoing easing and sound cue. [Fight samples](Fight%20samples.csv) lists the per-frame bake. Both tables are also in Blender’s Text Editor. Adjacent moves share their guard frame.

In the Outliner, expand COL_Fight Gary. Gary.Root drives the pelvis. Waist, Neck and the paired Shoulder, Elbow, Wrist, Hip, Knee and Ankle objects use local rotations. The original costume meshes are split at the limb hinges on this action rig. Shot boundaries switch between it and the dialogue rig. These are Blender object pivots following the R15 joint layout. Roblox animation import would require retargeting.

The master curves use cubic smoothstep (smooth), quadratic acceleration (inQuad), cubic deceleration (outCubic), constant speed (linear) and frozen contact (hold). Waist and arm rotations start later than the pelvis and converge at contact. The solver counters leg rotation at the ankle during plants. Blender stores the resulting transforms at 30 Hz with auto-clamped Bézier interpolation between samples. A hold freezes the fighter while sparks and trails continue moving.

## Editing in Blender

Open the .blend in Blender 5.3 and jump to frame 0 to start. The timeline markers identify the shots. Press Space to play. F12 shows the final lighting, facial expressions, transparency and impact effects. Solid mode uses simplified materials. Enable overlays to see the local controls.

The cast uses articulated object hierarchies. Move a character with its floor root. Its shoulders, hips, wrists, head, hair and costume pieces use the source model’s local axes. The parent stage converts Y-up to Blender’s Z-up. Weapon paths are baked from hand positions. Retime the weapon and the matching arm together. Major props have their own NLA tracks.

[Shots.csv](Shots.csv) gives each shot’s first and last frames and the frame used in the [shot board](Shot%20board.jpg). [Timing.json](Timing.json) lists script intervals, silence cues and shot boundaries. The packed 48 kHz stereo mix contains music and effects. The optional SRT uses estimated reading times. There is no recorded narration in these files.

[The gate opens](The%20gate%20opens.png) shows Tom and Gary at frame 3285.

The [motion preview](Motion%20preview.mp4) samples 121 frames of the action at 30 fps (4.03 seconds). It contains brief black-and-white flashes. For the full edit, use the Blender timeline or render to MP4 locally. The renderer caches PNG frames for resuming a render. It requires FFmpeg on PATH.

```powershell
$blender = 'C:\Program Files\Blender Foundation\Blender 5.3\blender.exe'
& $blender -b 'Mount Hua.blend' --python-exit-code 1 -P verify.py
& $blender -b 'Mount Hua.blend' --python-exit-code 1 -P render_movie.py
```

## Rebuilding either episode

This directory contains the shared generator. It reads the local Three.js sets, rig loaders, poses and models from the older projects. Episode 2 uses the expanded Mount Hua script and the original Mount Hua library under [carry-my-bags-ep1](../../carry-my-bags-ep1/). Episode 3 uses the [Red Gate library](../../carry-my-bags-ep2/). Both saved Blender files have their own packed resources. See the [music and effects credits](../../carry-my-bags-ep1/assets/sfx/CREDITS.md).

Use Node.js, Three.js 0.175.0, Python with NumPy, FFmpeg, FFprobe and Blender 5.3. Save manual changes under another filename before a rebuild. The generator overwrites its original outputs. The following commands run in this directory. Set $ep to 3 to generate Red Gate.

```powershell
$ep = 2
$movie = if ($ep -eq 2) { 'Mount Hua.blend' } else { '../../carry-my-bags-ep3-red-gate/blender/Red Gate.blend' }
npm install --no-save --package-lock=false three@0.175.0
node capture.mjs $ep
python mix.py $ep
& $blender -b --factory-startup --python-exit-code 1 -P build.py -- $ep
& $blender -b $movie --python-exit-code 1 -P verify.py
& $blender -b $movie --python-exit-code 1 -P review.py -- 15 3 cache/board score
node deliver.mjs $ep board
$frames = node deliver.mjs $ep
& $blender -b $movie --python-exit-code 1 -P review.py -- 20 3 cache/reel $frames
node deliver.mjs $ep reel
$range = node fight-reel.mjs $ep range
& $blender -b $movie --python-exit-code 1 -P review.py -- 20 3 cache/action $range
node fight-reel.mjs $ep
```

Edit the combat score in fight-score.mjs, joint geometry and IK in duel-rig.mjs and stage direction in duel.mjs. The fight-check.py tests run from verify.py.

Change shot and narration timings in score.mjs. The set additions live in design.mjs, the performance and contact adjustments in direct.mjs, and the packed scene construction in build.py. The score adapter expects the current local scene.js structure. A future rewrite of either legacy project may require changes to capture.mjs.
