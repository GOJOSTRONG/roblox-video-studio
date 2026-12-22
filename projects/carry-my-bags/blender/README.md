# Carry My Bags · Blender edition

Open **Carry My Bags.blend** in Blender 5.3. The file opens at Gary’s catch. Press Space to play, or jump to frame 0 for the opening boot splash. The 56 timeline markers follow the expanded [Part 1 direction sheet](../direction.md) and [scene clock](../assets/audio/scene_windows.json). The numbered contact sheet and [shot index](Shots.csv) use the same order.

**Motion preview.mp4** shows five excerpts at 30 fps with a separate music and foley mix. The full narration and review mix are packed inside Blender. **Shot board.jpg** shows one Cycles frame per shot. Each label gives the shot’s starting frame. The sample frame is listed in the CSV.

## Editing

Solid view keeps playback light. Press F12 for the camera image with expressions, glass, shadows, the bronze mirror and the compositor. Use the Viewport Overlays button to reveal the controls. The scene uses rigid object hierarchies. Each controller’s local axes follow the original block rig. The top-level stage rotates Y-up into Blender’s Z-up world. The characters travel through the sets via their roots.

| Frame | Action | Control or collection |
| ---: | --- | --- |
| 9 | Boot lands in the puddle | `COL_Cast hunter_leader` |
| 80–91 | Release, flight, catch | `heavy_pack`, `Pack_LooseStrap`, Gary’s two arm pivots |
| 530–623 | Cleaning strokes | `stained_blade`, `Meal_Cloth` |
| 1066–1199 | Capsule opens and snaps shut | `Capsule_LidPivot`, `Capsule_LatchPivot` |
| 1525–1605 | Reflected reaction | `bronze_mirror`, `MirrorLiveSurface` |
| 2058 | Lock panel breaks | `COL_Set 08 Moon pond` |
| 2374–2409 | Fist, fracture, rock separation | `Boulder_Left`, `Boulder_Right`, `Boulder_CrackGlow` |
| 2748–2769 | Blade catch and break | `EnemyCaptain_HandSocket_R`, `shatter_blade`, `Shard_0` through `Shard_17` |
| 2945–3058 | Rise and palm fire | `Capsule_LidPivot`, `Fire palm`, `Fire tip` |
| 3490–3537 | Impact, fall and ejection | `towering_monster`, `ToweringMonster_Jaw`, `monster_core` |
| 3844–4077 | Pickup and smile | `HeroHunter_Arm_R`, `monster_core` |
| 4078–4151 | Unanswered light | `game_capsule`, `COL_Lighting` |

Select a character pivot and use the Graph Editor for its keyed transforms. The bag, loose strap, lid, two boulder halves, sword and core use individual NLA strips. Select a strip and press Tab to edit its action. The sword inherits the captain’s right socket. The pack and core have baked placement through their changes of ownership. Retiming those interactions requires moving their keys together with the character keys. The facial changes live in each head material. Scene visibility is keyed for both viewport and render. Select the corresponding timeline section before inspecting a hidden location.

## Render a movie locally

The saved camera is set to 1080 × 1920, 30 fps and 32 Cycles samples. The video spans 4,152 frames or 138.4 seconds. The sound strip starts at frame 0. A few milliseconds of silence pad the end of the project review mix.

From this folder in PowerShell, the following command renders PNG frames to a cache and muxes the packed mix with FFmpeg. It preserves completed frames when you rerun it with the same saved scene and quality settings. It leaves existing MP4s untouched.

```powershell
$blender = 'C:\Program Files\Blender Foundation\Blender 5.3\blender.exe'
& $blender -b 'Carry My Bags.blend' --python-exit-code 1 -P render_movie.py
```

For a short proof, append `-- --start 80 --end 113 --percent 25 --samples 4 --output catch.mp4` to the second line. The full render can take hours on the local CPU. The script uses the packed audio starting at the original frame-zero time, independent of later edits to the Sequencer.

## Rebuild from the project

The .blend opens independently of Node and the project files. Regeneration uses the original WebGL score, GLBs, textures and timing data. Keep a copy of any hand edits first. The build writes a fresh **Carry My Bags.blend**.

```powershell
npm.cmd install --no-save --no-package-lock three@0.175.0
node capture.mjs
& $blender -b --factory-startup --python-exit-code 1 -P build.py
& $blender -b 'Carry My Bags.blend' --python-exit-code 1 -P verify.py
& $blender -b 'Carry My Bags.blend' --python-exit-code 1 -P review.py -- 20 4 cache/boards score
$frames = node deliver.mjs frames
& $blender -b 'Carry My Bags.blend' --python-exit-code 1 -P review.py -- 25 4 cache/reel $frames
node deliver.mjs board sound reel
```

The score evaluator reads the existing project’s JavaScript without a browser. `performance.mjs` refines movement and contacts. `dressing.mjs` extends reverse angles. `build.py` and `effects.py` create native geometry, materials, articulated controls, atmospheric layers and compositing. The effects are Blender interpretations of the WebGL shaders. The camera render leaves space for editorial captions. The supplied [subtitle file](../../../export/subtitles/carry-my-bags.srt) remains separate.

## Review record

The reopened scene passed the 280-frame check in `verify.py`. That includes every cut, both impact windows, the sword grip and catching palm, the pack and core positions, and the supporting sole during the approach. The build has 229,208 mesh triangles, 67 packed textures and one packed audio clip. Spot checks sample the performance. The entire 4,152-frame cut has not been rendered or watched end to end.

See the project’s [audio credits](../assets/sfx/CREDITS.md) and [asset manifest](../assets/sfx/audio_manifest.json). The motion preview uses a short excerpt of *Dark Highway* by John Bartmann and the project’s existing foley.


### Inspection notes

All 4,152 source frames evaluated to a single active set. The 14 chapters reuse 11 set collections with separate interiors and exteriors. The cast uses 12 instances across the nine supplied character designs. The 15 prop instances include repeated banners, cars and phones.

The 280 reopened Blender samples matched the source camera transforms within 0.00001. At blade contact the hilt center stayed within 0.014 scene units of the captain’s socket and the blade centerline stayed within 0.060 of Gary’s palm. The captain’s authored height scale is nonuniform, so hand-space baking leaves that small offset. The approach’s lower sole stayed within 0.001 of the street plane in the sampled steps.

**Palm flame.png** is a 1080 × 1920 Cycles still from frame 3048. The review reel uses frames 66–113, 1180–1215, 2734–2787, 3478–3537 and 3834–3869. It includes a positive and negative impact pair on each of the two battle hits.

