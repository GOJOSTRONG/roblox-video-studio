# Episode 3 · The Red Gate and the Goblin King

[Red Gate.blend](Red%20Gate.blend) runs for 177 seconds at 30 fps. The edit contains 5,310 frames and 55 shot markers across 16 scenes. This follows the siren at the end of [Episode 2](../../carry-my-bags-ep2-mount-hua/blender/README.md). The [earlier script](../../carry-my-bags-ep2/script-master.md) still has its original episode number. Its scene and dialogue IDs remain intact for compatibility.

Gary fights in his Earth body with blonde hair. The cut returns briefly to the capsule after Briggs hits the pillar. The red warning lights carry over from the end of Mount Hua. The black and gold pack and the dropped core share the foreground in the final exchange.

## Fight choreography

| Frame | Beat | What to look for |
| ---: | --- | --- |
| 360 | The exit seals | Cold blue gives way to a red vortex |
| 630–1079 | King reveal | Aerial approach, iron crown, yellow eyes and glowing chest core |
| 1080–1439 | First charge | Separate archer, tank and Briggs coverage establishes the attack lanes |
| 1590 | Shield break | Twin shield pivots separate, the tank is thrown back and eight molten cracks spread from the contact |
| 1800–2189 | Briggs’s flurry | Alternating approach sides, a compressed plant, steel sparks, hip recovery |
| 2190–2909 | Retreat and solo barrage | The squad flees to the locked exit. Briggs returns alone |
| 3090–3299 | Sword break | Broken tip flies off, dented pauldron stays on, pillar catches Briggs |
| 3300–3599 | The King closes in | Low reaction angle and overhead windup |
| 3600–4109 | Capsule intercut | Palm flame, red siren light and Gary’s exit |
| 4212–4229 | Arrival | Gary slides under the falling cleaver during the 620 ms silence |
| 4230–4231 | Catch | Two monochrome frames mark the stop. The cleaver runs from the King’s grip to Gary’s raised hand |
| 4350–4495 | Vault | Gary turns over the shaft and crosses the King’s shoulder |
| 4534 | Crown release | The right foot reaches the crown. The separate crown prop takes over its flight |
| 4620–4667 | Evasion | Forward, left, right and back dashes. Each takes 0.400 seconds |
| 4668–4721 | M1 combination | Left jab, right cross, left hook and heavy right hit the core |
| 4722–4739 | The coil | 600 ms silence before the palm strike |
| 4740–4741 | Final hit | Two monochrome frames, core ejection, stagger and fall |
| 4980–5309 | Payback | Core, pack, bruised Briggs and Gary’s reaction |

The strike controls are the hand sockets, the two pieces of the tower shield, the intact and broken swords, the King’s crown pivot, the loose crown and the chest core. The cleaver uses a two-point alignment between its grip and its cutting edge during the catch. The effect controls appear under Strike burst and Cleaver fault lines.

## Gary’s four-hit combination

| Move | Start (s) | Contact (s) | Recovery (s) | Duration (s) |
| --- | ---: | ---: | ---: | ---: |
| Jab | 155.6000 | 155.8333 | 156.0333 | 0.4333 |
| Cross | 156.0333 | 156.2667 | 156.4667 | 0.4333 |
| Hook | 156.4667 | 156.7000 | 156.9000 | 0.4333 |
| Heavy right | 156.9000 | 157.1667 | 157.3667 | 0.4667 |

The [fight review](Fight%20review.mp4) plays the continuous exchange at 30 fps. [Fight keys](Fight%20keys.csv) lists every authored pose, absolute and move-local seconds, outgoing easing and sound cue. [Fight samples](Fight%20samples.csv) lists the per-frame bake. Both tables are also in Blender’s Text Editor. Adjacent moves share their guard frame.

In the Outliner, expand COL_Fight Gary. Gary.Root drives the pelvis. Waist, Neck and the paired Shoulder, Elbow, Wrist, Hip, Knee and Ankle objects use local rotations. The original costume meshes are split at the limb hinges on this action rig. Shot boundaries switch between it and the dialogue rig. These are Blender object pivots following the R15 joint layout. Roblox animation import would require retargeting.

The master curves use cubic smoothstep (smooth), quadratic acceleration (inQuad), cubic deceleration (outCubic), constant speed (linear) and frozen contact (hold). Waist and arm rotations start later than the pelvis and converge at contact. The solver counters leg rotation at the ankle during plants. Blender stores the resulting transforms at 30 Hz with auto-clamped Bézier interpolation between samples. A hold freezes the fighter while sparks and trails continue moving.

## Editing in Blender

Open the .blend in Blender 5.3 and jump to frame 0 to start. The timeline markers identify the shots. Press Space to play. F12 shows the final lighting, facial expressions, transparency and impact effects. Solid mode uses simplified materials. Enable overlays to see the local controls.

The cast uses articulated object hierarchies. Move a character with its floor root. Its shoulders, hips, wrists, head, hair and costume pieces use the source model’s local axes. The parent stage converts Y-up to Blender’s Z-up. Weapon paths are baked from hand positions. Retime the weapon and the matching arm together. Major props have their own NLA tracks.

[Shots.csv](Shots.csv) gives each shot’s first and last frames and the frame used in the [shot board](Shot%20board.jpg). [Timing.json](Timing.json) lists script intervals, silence cues and shot boundaries. The packed 48 kHz stereo mix contains music and effects. The optional SRT uses estimated reading times. There is no recorded narration in these files.

[The catch](The%20catch.png) shows Gary stopping the King’s cleaver at frame 4314.

The [motion preview](Motion%20preview.mp4) samples 130 frames of the action at 30 fps (4.33 seconds). It contains brief black-and-white flashes. For the full edit, use the Blender timeline or render to MP4 locally. The renderer caches PNG frames for resuming a render. It requires FFmpeg on PATH.

```powershell
$blender = 'C:\Program Files\Blender Foundation\Blender 5.3\blender.exe'
& $blender -b 'Red Gate.blend' --python-exit-code 1 -P ../../carry-my-bags-ep2-mount-hua/blender/verify.py
& $blender -b 'Red Gate.blend' --python-exit-code 1 -P render_movie.py
```

[Rebuild instructions](../../carry-my-bags-ep2-mount-hua/blender/README.md) and [audio credits](../../carry-my-bags-ep2/assets/sfx/CREDITS.md).
