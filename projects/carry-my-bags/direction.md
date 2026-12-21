# Carry My Bags · Part 1
## Picture and sound direction

[Jump to shots](#shot-score) · [Camera notation](#how-to-use-the-camera-notes) · [Picture and sound corrections](#edit-notes) · [Export review](#review-before-export)

[Reaction timing](#reaction-timing) · [Capsule dimensions](#capsule-dimensions-and-construction) · [Monster design](#monster-design-and-performance) · [Six additional scenes](#six-additional-scenes) · [Character and prop finish](#character-and-prop-finish)

**The first thing Gary catches is someone else’s burden. The last thing he lifts is his own reward.** Keep both objects in the same patch of screen. On the first catch his whole body gives way. On the last lift his shoulders barely move. That change should tell the story with the sound off.

[Screenplay](script-master.md) · [Scene clock](assets/audio/scene_windows.json) · [Word and phrase timings](assets/audio/vo-words.json) · [Camera and poses](webgl/scene.js) · [Mix](build_audio.py) · [Sets](webgl/sets.js)

This is a proposed directing pass for the checked-in **138.373 s** timeline. The shot boundaries follow the camera branches in `applyTimeline`. The acting, staging, retimes and mix notes inside each shot are targets for the next edit. They do not change the running renderer. The older walkthrough describes a different 156.03 s export. Recalculate every key from the new voice track if that version returns.

### Reading the score

- Read times as absolute seconds to the nearest millisecond. **3.030** means 3 seconds and 30 milliseconds. Each key names the pose or event at that instant. Play through the keys in order. Hold the final intention until the next cut, with only the specified secondary motion.
- Frames are zero-based and inclusive. Sample frame *n* at *n / 30* seconds. Cut on the first frame at or after a boundary, using the unrounded time. A millisecond can position an audio transient or an animation curve. A visible frame lasts 33⅓ ms. Render 0–4151, then trim the audio to its own clock. The last video frame ends at 138.400 s.
- For any time between two keys, set `u = clamp((t − start) / (end − start), 0, 1)`. Use `3u² − 2u³` for deliberate moves, `u³` for acceleration into contact, and `1 − (1 − u)³` for a fast recovery. Free objects travel horizontally at constant speed with a gravity arc. Hold attached props in hand space. Never ease a projectile to a stop before impact.
- Evaluate every pose, cloth offset, light and particle from absolute time. A frame rendered by itself must match the same frame inside a sequence. Seed debris once per event. Reinitialize camera shake and exposure on cuts.

### How to use the camera notes

Camera samples come from evaluating [the scene timeline](webgl/scene.js) at 30 fps on revision `23f712f`. They describe the lens and its orientation. Confirm framing and visibility with a preview after applying any change.

Each row pairs **a performance cue** with **a camera decision**. The last column records the **current** Three.js view at that frame. Use it as a starting point when applying the proposed move. For example, 01A calls for a downward look into a puddle before tilting up. The existing view already looks upward. That opening needs a new camera key.

- **Time and frame.** The first frame of a shot uses its exact cut. Other cues use the first sample at or after the written time. The final cue is the last available frame rounded to milliseconds. Each direction lasts until the next cue unless it specifies a shorter hold.
- **Camera and aim.** Each shot lists the existing position and aim point in world units (x, y, z) on its first and last frames. An arrow joins different marks. A single mark means the endpoints coincide at the displayed precision. A mid-shot shake can still move the camera. Y is up. The current vertical field of view stays at 54°.
- **Heading / tilt.** Heading is measured from world −Z toward +X. Positive tilt looks up, negative tilt looks down. In the overhead shot 05B, heading is undefined, so the last column gives downward tilt and the scripted roll. The moving values include any shake on that frame. The proposed camera directions use screen left and right as seen by the viewer.
- **Performance limits.** The current block rigs use face textures and rigid limbs. Use head angle and a face swap for a change of expression. Use shoulder rotation and a change of grip attachment for a wrist or finger cue. A mirror reflection, new props such as the bowl, moving silhouettes outside the window and any additional facial poses need an asset or staging check before animation.
- **Camera rehearsal.** First play each shot with a fixed lens and no shake. Mark the intended eye line, prop contact and destination of the next cut. Adjust position for perspective, then aim for composition. Add the small reactions last. A move that competes with the only important gesture should be shortened or held.

### Visual structure

| Passage | Set and depth | Performance and framing |
|---|---|---|
| 01–03 · Burden | Wet blue stone, a narrow amber fire, then hard white office tile. Put foreground clutter below the hands. Keep the exit visible behind the people blocking it. | Briggs occupies the upper third. Gary folds into the lower half. Move closer after each public humiliation. |
| 04–06 · Crossing | Follow a cyan seam through brick, glass and darkness. Replace it with a stripe of sun on silk. Repeat the capsule’s lid angle in the bed canopy. | Start outside the capsule, pass through Gary’s point of view, then pull back on his first breath. |
| 07–09 · Refusal | Use red pillars as bars, a red warning as the last bar and the glowing crack in granite as the first opening. | Begin high in the courtyard. Drop to knee height for the collapse. When his chin rises, hold the horizon and let him rise through it. |
| 10–11 · Proof | Build three lanes between the burning gates. Keep the middle empty behind the blade. Fire belongs at the edges. | Everyone retreats except Gary. Show the catch in profile, then let the captain’s face finish the action. |
| 12–14 · Return | Repeat the apartment window, break the street skyline with the monster, then return to that window in cold blue. | Reuse the opening triangle with Gary and Briggs at opposite heights. End the push on Briggs’s name. Give the warning a still camera and a small smile. |

### Movement and finish

**Block rigs.** Turn the head 2 frames before the torso on a look. Lead a strike with the planted foot and hips, shoulder 1 frame later, fist last. Keep rigid limbs rigid. Use whole-arm pivots, torso tilt and root height for compression. On a plant, pin the sole until heel release. If the root travels farther than the leg can reach, shorten the step. Let the coat follow a turn by 2–3 frames and settle over 6–9. Keep Tom nearly motionless so Gary’s effort reads against him.

**Vertical composition.** Start with the 54° vertical lens. Stage eyes near y=620–760 and the main hand contact near (540, 1020) on the 1080 × 1920 canvas. Keep primary action above y=1370 and away from the rightmost 150 px. Shift actor or camera if a pillar grows out of a head. Check the bright portal behind Gary and the white office flash against the [first reference sheet](qc/gate2-carry-my-bags-1.png). Both can swallow hair or eye detail.

**Cuts and effects.** Cut on a change in what the viewer needs to see. Carry a direction, screen position or sound across the cut. No dissolve between a cause and its result. Let shadows establish contact before adding dust. Keep bloom off eyes and the caption layer. Limit shake to the contact and recovery, decay to less than 1 px within 300 ms and keep the caption canvas stable. Reserve full monochrome impact art for 11C and 13D.

## Shot score

44 base shots · 252 timed action keys · 4,152 frames · [56 shots in the expanded cut](#six-additional-scenes)

| Scene | Jump to a camera setup |
|---|---|
| [01 · The pack](#scene-01) | [A Boot to sneer](#shot-01a) · [B Throw and catch](#shot-01b) · [C The cost](#shot-01c) |
| [02 · Left out](#scene-02) | [A Two temperatures](#shot-02a) · [B Blade across the lap](#shot-02b) |
| [03 · Dismissal](#scene-03) | [A The throw](#shot-03a) · [B On display](#shot-03b) · [C No witness](#shot-03c) |
| [04 · The find](#scene-04) | [A Alley](#shot-04a) · [B Apartment](#shot-04b) · [C A place to rest](#shot-04c) |
| [05 · The pull](#scene-05) | [A Lid](#shot-05a) · [B Through the glass](#shot-05b) |
| [06 · A borrowed body](#scene-06) | [A First breath](#shot-06a) · [B Whose hands](#shot-06b) · [C A chance](#shot-06c) |
| [07 · Another rank](#scene-07) | [A The lane](#shot-07a) · [B Shoulder check](#shot-07b) · [C The insult lands](#shot-07c) |
| [08 · Locked in](#scene-08) | [A The warning](#shot-08a) · [B Two more tries](#shot-08b) · [C Gravity](#shot-08c) |
| [09 · The decision](#scene-09) | [A Look up](#shot-09a) · [B Tom watches](#shot-09b) · [C In the cavern](#shot-09c) · [D Stone gives](#shot-09d) |
| [10 · At the gates](#scene-10) | [A Opposing traffic](#shot-10a) · [B The step](#shot-10b) · [C Forward](#shot-10c) |
| [11 · The catch](#scene-11) | [A Both opponents](#shot-11a) · [B Held steel](#shot-11b) · [C Break](#shot-11c) · [D The laugh ends](#shot-11d) |
| [12 · Home again](#scene-12) | [A Same machine](#shot-12a) · [B The proof](#shot-12b) · [C Outside](#shot-12c) |
| [13 · One strike](#scene-13) | [A Under the shadow](#shot-13a) · [B Approach](#shot-13b) · [C Coil](#shot-13c) · [D Contact and fall](#shot-13d) |
| [14 · The reversal](#scene-14) | [A Briggs looks up](#shot-14a) · [B The choice](#shot-14b) · [C His words now](#shot-14c) · [D The unanswered light](#shot-14d) |

<a id="scene-01"></a>

### 01 · The pack

**s01_line** · Stay in the back, trash. Carry the bags and try not to die.<br>
**s01_nar** · Briggs and the others laughed as Gary bent to lift their packs. Gary was a hunter, the same as them, but of the lowest rank.

<a id="shot-01a"></a>

#### 01A · Boot to sneer

**Low wide to medium · Briggs owns the frame** · 0.000–2.650 s · f0–79

Current rig · Camera (-1.20, 2.25, 11.40) → (0.40, 2.25, 11.40) · Aim (1.20, 3.10, -0.40)

| Time · frame | Performance | Camera direction | Current heading / tilt |
|---|---|---|---|
| **0.000**<br>f0 | **Start low on a muddy reflection.** Show the boot upside down before the real sole enters. | Start just above the puddle. Aim down 12° with the reflection centered and the real boot entering from upper right. | +11.5° / +4.0° |
| **0.300**<br>f9 | **Boot lands, water fans away from the lens.** Compress the leg through a small root dip, heel following toe by one frame. | Hold through the splash. Start tilting up two frames later, using the rising droplets to lead the eye. | +11.2° / +4.0° |
| **0.650**<br>f20 | **Tilt to Briggs on “trash.”** Let the sneer reach only one side of his face. Gary stays a beat behind. | End the tilt at Briggs’s chin by 0.950. Keep Gary visible beyond his near arm as the slide continues. | +10.3° / +4.1° |
| **2.200**<br>f66 | **Pull his right shoulder back.** Turn the rib cage away from Gary before raising the arm. Pin the back foot. | Ease the slide to a stop. Leave a palm-width of sky around the top corner of the pack. | +4.5° / +4.1° |
| **2.600**<br>f78 | **Hold the pack high for release.** Make the strap taut. Freeze the elbow line while the loose end catches up. | Hold the release corner screen right for the cut. Keep the throwing lane open to center. | +3.9° / +4.1° |

**Reaction · 300 ms** · Heel compresses into mud. **+34 ms** Water beads leave the boot edge. **+100 ms** Gary tilts away from the spray. **+284 ms** Briggs straightens, leaving the ripple moving.

*Continuity and sound* · Slide right across the gate. Let the cyan rim outline the strap. Keep the splash quieter than the first word.

<a id="shot-01b"></a>

#### 01B · Throw and catch

**Front medium two-shot · follow the load** · 2.650–5.080 s · f80–152

Current rig · Camera (0.00, 3.60, 9.60) · Aim (0.00, 3.30, 2.00)

| Time · frame | Performance | Camera direction | Current heading / tilt |
|---|---|---|---|
| **2.650**<br>f80 | **Release across the cut.** Unwind hips first. The hand parts from the handle only as the strap straightens. | Cut on the moving shoulder. Preserve the strap’s screen height from 01A and widen enough for both hands. | +0.0° / -2.3° |
| **2.840**<br>f86 | **Bag rolls through midflight.** Gary pulls his chin back and raises both arms to meet the bottom corners. | Keep the camera still. Read the rotating buckle against plain stone instead of the bright gate. | +0.0° / -2.3° |
| **3.030**<br>f91 | **Both hands meet it.** Stop the bag against both palms. Let the soft center compress after the edges stop. | Center the catch at (540, 1020). Hold the contact frame sharp for the later match in 14B. | +0.3° / -0.7° |
| **3.130**<br>f94 | **Chest gives back, feet stay.** Hinge through the waist about 10°. Let the upper back move farther than the hips. | Dip with the chest by at most 12 px, then recover over five frames. Keep the buckle in view. | +0.3° / -1.7° |
| **3.480**<br>f105 | **Flinch resolves.** Unclench the mouth first. The shoulder under the heavier corner stays low. | Return to level and let the eyes reappear over the bag. No residual vibration. | 0.0° / -2.2° |
| **4.030**<br>f121 | **Briggs laughs while Gary regrips.** Briggs throws his head back. Gary slides one forearm farther under the load. | Read the laugh over Gary’s shoulder. End with his brow at the same height as the incoming close shot. | +0.0° / -2.3° |

**Reaction · 3,030 ms** · Pack arrests against both hands. **+34 ms** Forearms sink together. **+100 ms** Sternum gives while boots stay fixed. **+234 ms** Strap snaps past its resting line. **+450 ms** Eyes open on the new load.

*Continuity and sound* · Keep both ends of the arc visible. Land the thud at 3.050. Let the strap overshoot once. No white flash.

<a id="shot-01c"></a>

#### 01C · The cost

**Frontal close-up · Gary checks for help** · 5.080–11.599 s · f153–347

Current rig · Camera (0.00, 3.90, 8.40) → (0.00, 4.15, 6.80) · Aim (0.00, 3.75, 2.40)

| Time · frame | Performance | Camera direction | Current heading / tilt |
|---|---|---|---|
| **5.080**<br>f153 | **Cut tight below Gary’s brow.** Set the jaw while the strap finishes moving against his coat. | Cut to eyes and pack rim. Leave space above his hair for the rise. | +0.0° / -1.4° |
| **5.650**<br>f170 | **Bend under the load.** Move the hips back before tipping the shoulders. Keep the pack pressed to his chest. | Follow only half the drop. Let the face sink within the composition. | +0.0° / -1.5° |
| **6.940**<br>f209 | **Drive up through both feet.** Extend the legs before straightening the spine. The pack rises last. | Raise the camera as the body lifts. Begin the slow inward move after the sole takes weight. | +0.0° / -2.0° |
| **8.220**<br>f247 | **Glance toward the others.** Turn only the head 8° toward Briggs. Wait for a response that never comes. | Hold Gary sharp and keep the blurred laughing mouth outside his hairline. | +0.0° / -2.9° |
| **10.440**<br>f314 | **Lower his eyes, then hold on “rank.”** Return to center before lowering the chin. Relax the grip by a fraction. | End on the diagonal of the strap. Match it to the angle of the torso in the cave. | +0.0° / -4.8° |

**Reaction · 8,220 ms** · Gary turns toward the laugh. **+67 ms** Chin follows the eyes. **+200 ms** A hunter looks through him. **+534 ms** Gary searches the second face. **+900 ms** He tightens his supporting arm.

[Insert A · expanded cut](#insert-a)

*Continuity and sound* · Push in slowly. Let the laughing shapes fall out of focus. Keep a pack edge in shot to motivate the lean.

[Back to shots](#shot-score)

<a id="scene-02"></a>

### 02 · Left out

**s02_nar1** · For years he had swallowed every insult because he needed the money. They ate first while Gary waited.<br>
**s02_nar2** · They claimed the monster cores while he scrubbed blood from their weapons.

<a id="shot-02a"></a>

#### 02A · Two temperatures

**Wide lateral move · two islands of light** · 11.599–17.666 s · f348–529

Current rig · Camera (-0.80, 4.10, 14.80) → (0.40, 4.10, 14.80) · Aim (-0.40, 2.40, 0.00) → (0.60, 2.40, 0.00)

| Time · frame | Performance | Camera direction | Current heading / tilt |
|---|---|---|---|
| **11.599**<br>f348 | **Match the hunched back to Gary on a rock.** Seat Gary with uneven shoulders and the blade balanced across both legs. | Start on the same diagonal as the strap. Reveal the fire group on the left without cutting away. | +1.5° / -6.6° |
| **12.300**<br>f369 | **Fire group leans inward.** Briggs leans first. The second hunter answers with a delayed rocking laugh. | Keep a dark vertical gap between the three silhouettes. Track slowly toward Gary. | +1.5° / -6.6° |
| **14.310**<br>f430 | **Gary looks up.** Pause the wiping hand half a stroke before lifting the head. | Let the camera keep moving while the hand stops. Leave open space to his left for the look. | +1.2° / -6.6° |
| **15.550**<br>f467 | **A bowl passes him by.** Pass the bowl between the two hunters only. Gary half raises his free arm. | Keep the passing object within the amber area. Its failure to cross the gap is the point. | +1.0° / -6.6° |
| **16.040**<br>f482 | **He returns to work.** Drop his arm to the lap. Let the wipe resume at half speed. | Finish the lateral move on the blade hand. Cut on its next change of direction. | +0.9° / -6.6° |

**Reaction · 15,550 ms** · Bowl passes Gary. **+100 ms** He lifts the empty arm a little. **+267 ms** The next hunter takes the bowl. **+490 ms** Gary retracts the hand before anyone can see it.

[Insert B · expanded cut](#insert-b)

*Continuity and sound* · Wide, warm group left and blue isolation right. Let a drip break the gap between fire and steel.

<a id="shot-02b"></a>

#### 02B · Blade across the lap

**High three-quarter insert · hand and blade** · 17.666–20.770 s · f530–623

Current rig · Camera (3.20, 3.10, 8.60) → (2.80, 3.10, 7.20) · Aim (3.20, 2.35, 1.00)

| Time · frame | Performance | Camera direction | Current heading / tilt |
|---|---|---|---|
| **17.666**<br>f530 | **Cut along the blade.** Lock the left hand to the hilt and brace that arm against the thigh. | Put the tip toward lower left and the wiping hand upper right. Leave a strip of face above the blade. | +0.0° / -5.6° |
| **18.266**<br>f548 | **First hard cloth stroke.** Drive from the shoulder. Flatten the cloth as it reaches the middle of the blade. | Start a shallow push parallel to the edge. Keep the contact patch below screen center. | +0.3° / -5.7° |
| **18.750**<br>f563 | **Reverse with less pressure.** Lift the cloth edge slightly before drawing it back. The blade stays heavy. | Let the returning hand cross the frame without panning back. Hold focus at steel height. | +0.9° / -5.9° |
| **19.230**<br>f577 | **Press down again.** Lean closer by one head tilt. Shorten the stroke at the stain. | End the push as cloth passes through the narrow reflected light. | +1.7° / -6.2° |
| **20.200**<br>f606 | **Cloth stops against a stubborn stain.** Stop the hand but let the cloth corner slide a little farther. | Hold the stubborn spot for the final half second. Cut from its hard glint to the office floor. | +3.3° / -6.8° |

**Reaction · 18,266 ms** · Cloth sticks to the dark patch. **+67 ms** Shoulder pushes past resistance. **+167 ms** The blade rocks once on the thigh. **+334 ms** Left hand stills the hilt. **+484 ms** Cloth starts back.

*Continuity and sound* · Anchor the hilt against the thigh. Run a narrow highlight only over cleaned metal. Fade the scrape before the office cut.

[Back to shots](#shot-score)

<a id="scene-03"></a>

### 03 · Dismissal

**s03_nar1** · One day, his employer threw Gary out in front of everyone.<br>
**s03_line** · Even a dog would be more useful, the man said.<br>
**s03_nar2** · Nobody defended him.

<a id="shot-03a"></a>

#### 03A · The throw

**Elevated wide · a public dismissal** · 20.770–25.348 s · f624–760

Current rig · Camera (1.20, 5.40, 10.60) · Aim (0.00, 2.80, -0.40)

| Time · frame | Performance | Camera direction | Current heading / tilt |
|---|---|---|---|
| **20.770**<br>f624 | **Establish employer above Gary.** Gary stands with feet close together while the employer occupies the desk width. | Place the desk edge across the upper third and preserve a clear landing area in the foreground. | -6.2° / -13.2° |
| **21.620**<br>f649 | **Pin the envelope under one hand.** Press the envelope flat with the outside of the hand. Draw the shoulder back. | Stay wide enough to connect the employer’s hand to Gary’s reaction in the same image. | -6.2° / -13.2° |
| **22.170**<br>f666 | **Flick it out.** Release low across the desk. Rotate the envelope about one corner. | Resist following the hand. Let the envelope cross the central tile seam. | -6.2° / -13.2° |
| **22.410**<br>f673 | **Paper tumbles.** The envelope folds on landing. Send coins past it at different speeds. | Keep the floor grid sharp. Place the first bounce below the envelope and above the caption band. | -6.2° / -13.2° |
| **22.920**<br>f688 | **Last coin skips.** One coin wobbles on edge. Gary starts to reach, then notices a witness. | Let the last coin roll out of the center. Transfer attention to the first raised phone through movement. | -6.2° / -13.2° |
| **24.090**<br>f723 | **Gary sees the phones.** Turn toward one phone and then hear another behind him. | Keep both phones peripheral. One screen catches light at a time so his face remains readable. | -6.2° / -13.2° |
| **25.198**<br>f756 | **Knees buckle.** Shift weight off the heels. Let the head lag behind the dropping hips. | Hold the fixed angle until his head crosses the desk line. Continue the fall through the cut. | -6.2° / -13.2° |

**Reaction · 22,170 ms** · Envelope clears the desk. **+100 ms** Gary draws his hands inward. **+240 ms** Paper hits the floor. **+334 ms** First coin jumps beyond it. **+750 ms** The last coin wobbles upright.

*Continuity and sound* · Use the tile grid to show distance. Start the clink at first floor contact, trail smaller ticks toward the frame edge.

<a id="shot-03b"></a>

#### 03B · On display

**Steep high angle · surrounded** · 25.348–28.448 s · f761–853

Current rig · Camera (0.00, 7.60, 9.80) · Aim (0.00, 2.00, 0.50)

| Time · frame | Performance | Camera direction | Current heading / tilt |
|---|---|---|---|
| **25.348**<br>f761 | **Cut down during the fall.** Keep the same leading knee and the same tilt of the head across the cut. | Look down about 31°. Frame the ring of shoes around Gary, with no shoe tangent to his face. | +0.0° / -31.1° |
| **25.578**<br>f768 | **Knees settle.** Lower the torso after the knees plant. Keep one hand hovering above a coin. | Keep the floor grid motionless. Displacement comes entirely from his body. | +0.0° / -31.1° |
| **25.698**<br>f771 | **A phone fires.** Flinch with the near shoulder. Let the eyelids follow the flash by a frame. | Catch the reflection in one tile only. Leave the opposite side of the face at its prior exposure. | +0.0° / -31.1° |
| **26.300**<br>f789 | **Gary starts to look up, stops.** Lift the chin a few degrees, then abort when the employer leans forward. | Use the empty wedge above Gary’s forehead to show how little space he has to rise. | +0.0° / -31.1° |
| **27.998**<br>f840 | **Second shutter catches the bowed head.** Turn the face away from the second phone. The reaching hand closes empty. | Keep the flash source on the opposite edge. Finish on the dark side of Gary’s face for the cut in. | +0.0° / -31.1° |

**Reaction · 25,698 ms** · First phone fires. **+67 ms** Near shoulder shields the jaw. **+134 ms** Eyelids close. **+234 ms** Eyes reopen under the brow. **+400 ms** Shoulder lowers without a look up.

*Continuity and sound* · Use a local reflection on tile and cheek for each phone. Keep the employer’s face readable and preserve “dog.”

<a id="shot-03c"></a>

#### 03C · No witness

**High close-up · no one moves** · 28.448–29.623 s · f854–888

Current rig · Camera (0.00, 3.40, 7.20) → (0.00, 3.10, 5.80) · Aim (0.00, 1.90, 1.40)

| Time · frame | Performance | Camera direction | Current heading / tilt |
|---|---|---|---|
| **28.448**<br>f854 | **Cut inside the crowd.** Gary swallows and lets his shoulders sag at different times. | Cut through the ring of spectators. A soft coat edge should frame one side only. | +0.0° / -14.5° |
| **28.750**<br>f863 | **Gary searches left.** The head makes a small turn toward a familiar pair of shoes. | Advance along his eyeline. Leave the shoes barely identifiable at the edge. | +0.0° / -14.6° |
| **29.150**<br>f875 | **An onlooker turns away.** The witness pivots one heel, then takes the other foot out of view. | Do not follow the exit. Keep the new empty space beside Gary’s head. | +0.0° / -15.0° |
| **29.450**<br>f884 | **His chin drops.** Finish the nod. Let a coin stop turning in the corner. | End the move before the cut. Match a tile highlight to the first wet brick. | +0.0° / -15.2° |

**Reaction · 29,150 ms** · Witness turns a heel. **+67 ms** Gary follows the departing foot. **+167 ms** Brows soften. **+300 ms** Chin folds toward the chest.

*Continuity and sound* · Close the distance without a zoom. Thin the whispers to one side, then cut to rain.

[Back to shots](#shot-score)

<a id="scene-04"></a>

### 04 · The find

**s04_find** · That evening, with empty pockets, Gary found a battered game capsule.<br>
**s04_sleep** · He meant to sell it, but first he climbed inside and lay down to rest.

<a id="shot-04a"></a>

#### 04A · Alley

**Moving three-quarter wide · find the light** · 29.623–34.881 s · f889–1046

Current rig · Camera (2.48, 3.85, 7.36) → (1.80, 3.85, 6.00) · Aim (-0.10, 1.90, -0.95)

| Time · frame | Performance | Camera direction | Current heading / tilt |
|---|---|---|---|
| **29.623**<br>f889 | **Match the tile glint to wet brick.** Gary enters at the pace of someone counting the pavement joints. | Align the wet highlight with 03C. Start behind a dark near wall so parallax reveals the alley. | -17.2° / -12.6° |
| **30.473**<br>f915 | **Rain rises.** Drop the head against the rain. Keep one arm tight to the ribs. | Move alongside his hip and let close rain cross faster than the distant wall. | -15.3° / -15.1° |
| **31.580**<br>f948 | **Check an empty pocket.** Pat once, turn out a pocket corner and leave the hand there. | Ease closer to the pocket. Keep the sleeve bright enough to read the gesture against his coat. | -15.3° / -15.1° |
| **32.860**<br>f986 | **Stop mid-step.** Plant hard and let the trailing boot slide half a sole before stopping. | Continue forward two frames beyond the stop so a cyan edge emerges past his body. | -15.3° / -15.1° |
| **33.720**<br>f1012 | **Follow his eyes to the seam.** Lift the head toward the seam. The searching hand falls away. | Pan from sleeve to shell over eight frames. Keep Gary in the left third for scale. | -15.3° / -15.1° |
| **34.331**<br>f1030 | **Hold the discovery.** Reach toward the light without touching it. Let a drop run off his cuff. | Settle with the seam angled across the lower middle. Reuse its slope in the apartment. | -15.3° / -15.1° |

**Reaction · 32,860 ms** · Boot stops beside the cyan reflection. **+67 ms** Trailing foot skids. **+167 ms** Coat catches up. **+367 ms** Hand comes out of the pocket. **+860 ms** Head follows the seam to its source.

[Insert C · expanded cut](#insert-c)

*Continuity and sound* · Track at hip height. Put a dark patch behind the capsule. Light Gary’s sleeve before revealing the source.

<a id="shot-04b"></a>

#### 04B · Apartment

**Static three-quarter medium · the latch** · 34.881–36.299 s · f1047–1088

Current rig · Camera (3.20, 4.10, 7.00) · Aim (0.10, 2.10, -0.50)

| Time · frame | Performance | Camera direction | Current heading / tilt |
|---|---|---|---|
| **34.881**<br>f1047 | **Match the seam across locations.** Brace one hand against the casing. Put his weight on the nearer foot. | Match the seam size and angle. Reveal the new room with the bulb and bill behind the hinge. | -22.5° / -13.8° |
| **35.180**<br>f1056 | **Wipe dust from the latch.** Wipe a short strip toward the hinge. Let the dust lift only at the end. | Hold on the clean strip as it catches the bulb. Keep the latch silhouette separate from his hand. | -22.5° / -13.8° |
| **35.531**<br>f1066 | **Lift the lid.** Pull with the arm, then let the hinge support the weight as it swings. | Reserve the upper third for the lid arc. Keep its pivot fixed in frame. | -22.5° / -13.8° |
| **35.881**<br>f1077 | **Reach the stop.** Release pressure as the lid meets the stop. The hand rebounds a few degrees. | Stay wide enough to see the gap above the seat. No camera bump on this softer stop. | -22.5° / -13.8° |
| **36.081**<br>f1083 | **A contact sparks.** Snatch the wrist away while keeping the torso close to the shell. | Let the spark reveal the seat padding for one beat. Cut when his hips begin to turn. | -22.5° / -13.8° |

**Reaction · 35,531 ms** · Hinge takes the load. **+100 ms** Gary shifts onto the rear foot. **+267 ms** His supporting hand loosens. **+350 ms** Lid reaches its stop. **+550 ms** Spark reflects on the cuff. **+617 ms** Wrist recoils.

*Continuity and sound* · Keep the hinge on the same screen side. Show an unpaid bill in soft foreground. End the scrape as the latch clears.

<a id="shot-04c"></a>

#### 04C · A place to rest

**High medium · surrender to sleep** · 36.299–38.426 s · f1089–1152

Current rig · Camera (-0.80, 4.60, 5.40) → (-0.30, 4.20, 4.50) · Aim (-0.40, 1.35, 0.30)

| Time · frame | Performance | Camera direction | Current heading / tilt |
|---|---|---|---|
| **36.299**<br>f1089 | **Seat hips first.** Turn sideways, sit on the near edge and support the torso with the far arm. | Cut above the open side. Keep the near rim below the hip joint so sitting reads clearly. | +4.5° / -32.4° |
| **36.520**<br>f1096 | **Feet clear the rim.** Lift the nearer leg first, then swing the other foot in past the latch. | Drift slightly toward the head end while retaining the near foot until it clears. | +4.3° / -32.5° |
| **36.849**<br>f1106 | **Shoulders touch the pad.** Release the supporting arm. Lower the back onto the pad before the head. | Tilt down with the shoulders and let the face come to rest just above center. | +3.6° / -32.7° |
| **37.380**<br>f1122 | **Exhale.** Lower the chest through one long breath. Head settles into the pad. | Ease out the drift over the breath. Keep a sliver of still air visible between lid and face. | +1.7° / -33.3° |
| **37.830**<br>f1135 | **Eyes close.** Ease the brow before the closed-eye face appears. Leave the lips neutral. | Hold the face clear of the blue stripe and let the glass reflection drift past the temple. | -0.1° / -33.8° |
| **38.200**<br>f1146 | **Hands go slack.** Let the nearer forearm roll out, palm away from his body. | Match hand, hinge and nose positions to the new angle. Keep the same side of the hinge visible. | -1.1° / -34.1° |

**Reaction · 36,849 ms** · Shoulders meet the pad. **+67 ms** Head settles independently. **+167 ms** Far arm releases the rim. **+531 ms** Chest sinks on the exhale. **+981 ms** Eyes close. **+1351 ms** Forearm rolls out.

*Continuity and sound* · Drift above the open side. Show the gap between lid and face. Carry the pose and hand positions through the next cut.

[Back to shots](#shot-score)

<a id="scene-05"></a>

### 05 · The pull

**s05_slam** · The lid slammed shut.<br>
**s05_pull** · A cold voice echoed in his ears, and the world went black.

<a id="shot-05a"></a>

#### 05A · Lid

**High oblique close-up · a trap** · 38.426–41.349 s · f1153–1240

Current rig · Camera (1.80, 5.20, 0.40) · Aim (0.00, 1.35, -1.00)

| Time · frame | Performance | Camera direction | Current heading / tilt |
|---|---|---|---|
| **38.426**<br>f1153 | **Hold the same sleeper from a higher angle.** Preserve the shoulder compression and relaxed jaw from the previous frame. | Move to about 59° down. Establish three separate layers of rim, glass and face before the mechanism moves. | -52.1° / -59.4° |
| **39.576**<br>f1188 | **Latch releases.** Twitch the latch alone. Gary remains asleep through the click. | Keep the latch in a corner and use a small glint to draw attention without reframing. | -52.1° / -59.4° |
| **39.756**<br>f1193 | **Lid accelerates.** Rotate about the hinge with a slow start and increasing angular speed. | Stay fixed on the face as the lid crosses it. Prevent a white reflection from wiping the frame. | -52.1° / -59.4° |
| **39.876**<br>f1197 | **Eyes open.** Switch from sleep to alarm while the body is still behind the reaction. | Keep both pupils visible through the last two frames before closure. | -52.1° / -59.4° |
| **39.936**<br>f1199 | **Seal hits.** Stop the hard shell. Compress the seal and lift the shoulders a fraction. | Apply a single short vertical kick after contact. No lateral jolt that could hide the hinge. | -54.4° / -56.9° |
| **40.100**<br>f1203 | **A single recoil dies.** Settle the shoulders back. Keep the arms pinned by surprise. | Return to the exact pre-impact view. Let the reflection finish its own vibration. | -51.7° / -59.7° |
| **40.599**<br>f1218 | **Gary stares through glass.** Turn the head just enough to follow a line of light across the lid. | Place the reflected line through frame center to motivate the overhead cut. | -52.1° / -59.4° |

**Reaction · 39,756 ms** · Canopy begins closing. **+120 ms** Eyelids open on the approaching shadow. **+180 ms** Seal compresses. **+234 ms** Shoulders flinch. **+344 ms** Shoulders settle while the stare remains.

*Continuity and sound* · Put the mechanical click before the heavy seal. Stop the hinge at its stop. Keep glare away from the pupils.

<a id="shot-05b"></a>

#### 05B · Through the glass

**Overhead plunge · one fixed center** · 41.349–45.711 s · f1241–1371

Current rig · Camera (0.00, 9.14, -0.80) → (0.00, 5.40, -0.80) · Aim (0.00, 1.35, -0.80)

| Time · frame | Performance | Camera direction | Current heading / tilt |
|---|---|---|---|
| **41.349**<br>f1241 | **Go overhead.** Spread the forearms against the interior as the center light expands. | Look straight down at the shell. Lock its center and start with zero roll. | ↓90° · roll 0.0° |
| **41.561**<br>f1247 | **Start the inward rush.** Pull the near rim out of view first. Ink ridges spread from the center. | Descend quickly at first. Let roll build slowly so the audience keeps its bearings. | ↓90° · roll 0.1° |
| **43.149**<br>f1295 | **Lose the shell behind ink ridges.** Let the far rim vanish first. Keep Gary’s outline briefly legible inside the whirl. | At halfway through the pull, use roughly 32° of roll. Keep the vanishing point on the same pixel. | ↓90° · roll 33.3° |
| **44.611**<br>f1339 | **Gary disappears.** Close the ink over the pale edges of his sleeves. Let the last ridge close behind him. | End readable rotation under the bright fade. Do not introduce a second horizon. | ↓90° · roll 196.3° |
| **44.921**<br>f1348 | **Reach black.** Remove the last cyan line completely. | Go to solid black without a camera move visible through it. | ↓90° · roll 255.1° |
| **44.961**<br>f1349 | **Hold absolute silence.** Hold the absence of motion through the silent interval. | Cut directly out of black on the first bedroom frame. Reset roll before the cut. | ↓90° · roll 261.0° |

**Reaction · 41,349 ms** · Gary sees the ring overhead. **+100 ms** Both arms spread against the shell. **+212 ms** Reflected seam begins to spiral. **+600 ms** His gaze loses the moving edge. **+1800 ms** The shell disappears.

*Continuity and sound* · Spin the tunnel around a fixed eye line. Narrow the cyan ring until it vanishes. No lettering, room tone or reverb in black.

[Back to shots](#shot-score)

<a id="scene-06"></a>

### 06 · A borrowed body

**s06_wake** · Gary woke in silk bedding, in the body of a noble family's third son.<br>
**s06_mirror** · For one brief moment, he thought his luck had changed.

<a id="shot-06a"></a>

#### 06A · First breath

**Bedside medium · frightened awake** · 45.711–48.088 s · f1372–1442

Current rig · Camera (0.20, 3.60, 5.40) → (1.60, 4.30, 8.80) · Aim (-0.40, 3.20, -0.80)

| Time · frame | Performance | Camera direction | Current heading / tilt |
|---|---|---|---|
| **45.711**<br>f1372 | **Cut from black onto cream silk.** Repeat the closed-eye pose from 04C, now with the robe collar against silk. | Return level. Place the face where the tunnel center was and let the gold canopy replace the lid. | -5.5° / -3.7° |
| **45.961**<br>f1379 | **Eyes snap open.** Open the eyes before the head moves. Delay the arms until the intake of breath. | Keep the pupils as the first sharp edges. Do not brighten the window during the switch. | -5.5° / -3.7° |
| **46.011**<br>f1381 | **Torso rises.** Drive the torso up from the waist. Both arms brace slightly behind the hips. | Pull back and slide right with the rise. Tilt just enough to protect the top of his hair. | -6.9° / -4.3° |
| **46.261**<br>f1388 | **Resolve focus.** Bring the shoulders forward past balance. The loose cuffs catch up. | Resolve the bed carving after the face. Keep the uprights off the outline of the head. | -11.5° / -6.3° |
| **46.431**<br>f1393 | **Sit upright.** Settle back a few degrees and take the weight off the supporting hands. | Brake the retreat. Let the head stop first and keep the body angle legible. | -11.8° / -6.4° |
| **47.150**<br>f1415 | **Take in the room.** Look from the canopy to the robe. Move the closer arm off the bed. | Leave a quiet patch below his chin for the hands that enter in 06B. | -11.8° / -6.4° |

**Reaction · 45,961 ms** · Eyes open in the new room. **+50 ms** Shoulders start rising. **+150 ms** Arms push into the bedding. **+300 ms** Eyes acquire focus. **+470 ms** Hips absorb the stop. **+670 ms** Hands relax.

*Continuity and sound* · Pull back as he rises so the head stays in frame. A gasp leads the birds. Move dust through the light behind him.

<a id="shot-06b"></a>

#### 06B · Whose hands

**Chest-level medium close-up · new sleeves** · 48.088–50.812 s · f1443–1524

Current rig · Camera (1.80, 3.80, 6.20) · Aim (-0.30, 3.30, -0.50)

| Time · frame | Performance | Camera direction | Current heading / tilt |
|---|---|---|---|
| **48.088**<br>f1443 | **Cut to both cuffs.** Separate the hands before lifting so they never read as a single block. | Look past the right cuff toward Gary’s eyes. Keep the far hand in clean silhouette. | -17.4° / -4.1° |
| **48.450**<br>f1454 | **Left arm rises first.** Lift the left arm more slowly than the preceding sit-up. Rotate the forearm as a unit. | Use a fixed lens. Allow the cuff to grow in frame as it approaches. | -17.4° / -4.1° |
| **48.700**<br>f1461 | **Right follows.** Raise the second arm a little lower. Look across from one sleeve to the other. | Keep a strip of robe between the wrists. Preserve both eyes above that opening. | -17.4° / -4.1° |
| **49.280**<br>f1479 | **Rotate the silver trim into light.** Roll one arm until the seam faces the window. Stop short of covering his mouth. | Let the narrow shine cross the cuff once. Hold the camera steady through the turn. | -17.4° / -4.1° |
| **50.032**<br>f1501 | **Look past it.** Let the hands drift apart and the chin lead toward the mirror. | Follow the look with negative space toward the bronze edge. Cut before the shoulders finish turning. | -17.4° / -4.1° |

**Reaction · 48,450 ms** · First sleeve rises. **+100 ms** Gary follows the silver edge. **+250 ms** Second arm rises slightly lower. **+434 ms** Gaze crosses the gap. **+830 ms** Cuff catches the sun.

*Continuity and sound* · Use the dark robe as a field behind the hands. Keep wrists apart and let sleeves settle after the arms stop.

<a id="shot-06c"></a>

#### 06C · A chance

**Oblique medium · reflection** · 50.812–53.505 s · f1525–1605

Current rig · Camera (-2.20, 3.90, 7.60) · Aim (1.20, 2.90, 0.75)

| Time · frame | Performance | Camera direction | Current heading / tilt |
|---|---|---|---|
| **50.812**<br>f1525 | **Follow his look to bronze.** Take one short step and put the nearer shoulder behind the mirror edge in depth. | Show the real face and its reflection at different horizontal positions. Keep the rim between them. | +26.4° / -7.4° |
| **51.012**<br>f1531 | **A chime.** Touch the robe collar while watching the reflected hand. | Keep the rim in focus as a spatial reference. Check that the reflected hand changes sides. | +26.4° / -7.4° |
| **51.550**<br>f1547 | **Lean toward the image.** Lean from the ankles, then angle the head slightly. The image must answer at once. | Keep the camera outside the reflected field. Let the lean close the gap without a zoom. | +26.4° / -7.4° |
| **52.130**<br>f1564 | **Shoulders ease.** Lower the shoulders and release the collar. The cuff drops into shadow. | Hold the bright window away from the reflected cheek so relaxation reads. | +26.4° / -7.4° |
| **52.740**<br>f1583 | **Almost smile.** Let the mouth begin to soften without moving the brows yet. | End on the vertical frame edge. Place the next courtyard post at the same x coordinate. | +26.4° / -7.4° |

**Reaction · 51,550 ms** · Gary leans toward the image. **+34 ms** Collar tightens under his hand. **+167 ms** Reflection matches the head tilt without delay. **+580 ms** Shoulders drop. **+1190 ms** Smile almost forms.

*Continuity and sound* · Keep the mirror rim visible. Match the reflected pose and eye height. Carry the gold vertical into a courtyard post.

[Back to shots](#shot-score)

<a id="scene-07"></a>

### 07 · Another rank

**s07_serv** · Then he saw how the servants looked at him. Guards sneered when he passed.<br>
**s07_shame** · Strangers called him a drunkard, a coward, the shame of his bloodline.

<a id="shot-07a"></a>

#### 07A · The lane

**Elevated wide · two paths** · 53.505–55.945 s · f1606–1678

Current rig · Camera (-1.80, 8.60, 13.50) · Aim (0.00, 2.80, -1.00)

| Time · frame | Performance | Camera direction | Current heading / tilt |
|---|---|---|---|
| **53.505**<br>f1606 | **Cut high over the courtyard.** Gary enters alone. Background guards stand with their feet pointing away from him. | Look down about 22°. Use parallel stone joints to show near and far routes at once. | +7.1° / -21.7° |
| **54.325**<br>f1630 | **Gary walks across the near flagstones.** Use measured steps. Keep the sleeves close so the gap to the guard reads clearly. | Stay high. Let his body pass in front of a light wall rather than a dark doorway. | +7.1° / -21.7° |
| **54.820**<br>f1645 | **Two heads turn in sequence.** The first witness turns with a short neck pivot. The second follows three frames later. | Hold the angle long enough to see who starts the whisper and who repeats it. | +7.1° / -21.7° |
| **55.540**<br>f1667 | **Guard enters the far lane.** The near guard changes his line only after Gary looks away. | Keep both approaching shoulders unobstructed. Cut before their silhouettes meet. | +7.1° / -21.7° |

**Reaction · 54,820 ms** · First witness turns. **+100 ms** Second witness follows. **+234 ms** Gary notices from the corner of his eye. **+434 ms** He corrects his posture without slowing.

*Continuity and sound* · Keep a clear stripe of paving between paths. Move the whispers behind Gary as he passes.

<a id="shot-07b"></a>

#### 07B · Shoulder check

**Medium two-shot · shoulder meets shoulder** · 55.945–58.570 s · f1679–1757

Current rig · Camera (0.40, 3.60, 9.60) · Aim (-0.40, 3.00, 0.30)

| Time · frame | Performance | Camera direction | Current heading / tilt |
|---|---|---|---|
| **55.945**<br>f1679 | **Cut side-on.** Gary continues the same foot phase. The guard squares his chest toward the crossing. | Cut closer and lower. Keep both torsos visible with a vertical strip of background between them. | -4.9° / -3.7° |
| **56.730**<br>f1702 | **Guard closes distance.** The guard plants his near foot, coils his shoulder and extends into the gap. | Place the intended contact near center. Never let the arm disappear behind Gary before the hit. | -4.9° / -3.7° |
| **57.290**<br>f1719 | **Shoulder contact.** Meet the outside of the shoulder. Gary’s coat compresses before his body moves. | Hold the exact touch unobscured. Apply the thud here and delay the camera reaction one frame. | -4.4° / -4.8° |
| **57.330**<br>f1720 | **Gary’s root moves.** Push the chest sideways. Let the hips follow with the head still trying to stay level. | Shift the frame a fraction with Gary, leaving the planted guard as a reference. | -4.4° / -3.7° |
| **57.510**<br>f1726 | **Arm reaches full extension.** Stop the arm at full reach. Gary’s arms swing out for balance. | Keep air visible between both chests. Open space toward the recovery foot. | -4.9° / -3.7° |
| **57.690**<br>f1731 | **Outside foot catches the fall.** Plant the outside foot and sink into it. Bring the trailing leg under the pelvis. | Settle the camera as the foot lands. Let the rest of the stumble play in a stable frame. | -4.9° / -3.7° |
| **58.020**<br>f1741 | **Breath catches.** Start an inhale with the shoulders, stopping halfway as the taunt begins. | Prepare the close-up by isolating the nearer eye against a plain post. | -4.9° / -3.7° |

**Reaction · 57,290 ms** · Guard makes first contact. **+40 ms** Gary’s chest shifts. **+107 ms** Hips follow. **+220 ms** Guard stops extending. **+300 ms** Arms open for balance. **+400 ms** Outside sole catches him. **+730 ms** Interrupted breath.

*Continuity and sound* · Keep the guard’s torso in the far lane. Only the arm bridges the gap. Match the dry thud to contact, then introduce heartbeat.

<a id="shot-07c"></a>

#### 07C · The insult lands

**Close three-quarter · restrained reply** · 58.570–61.726 s · f1758–1851

Current rig · Camera (-1.20, 3.70, 8.60) → (-1.50, 3.70, 7.00) · Aim (-1.70, 3.55, 2.00)

| Time · frame | Performance | Camera direction | Current heading / tilt |
|---|---|---|---|
| **58.570**<br>f1758 | **Tight on Gary.** Reset the weight over both feet. Keep the touched shoulder slightly higher. | Ease inward from the uninjured side. Leave the aggressor small and off the cheek line. | -4.3° / -1.3° |
| **58.870**<br>f1767 | **Flinch at the first name.** Make one short head recoil without moving the root again. | Keep the eye line stable. Read the insult through a slight change in the brow. | -4.3° / -1.3° |
| **59.650**<br>f1790 | **Start to answer.** Part the mouth, start a turn toward the speaker and arrest it halfway. | Let the empty space in front of the mouth remain open for the unspoken answer. | -3.9° / -1.4° |
| **60.490**<br>f1815 | **Shut his mouth instead.** Square the jaw and ease the raised shoulder back down. | Slow the push. Keep the guard behind him out of focus and away from the jaw contour. | -3.1° / -1.5° |
| **61.130**<br>f1834 | **Look down.** Look down past the post. Finish with a short breath through the nose. | Land the post on the same side as the warning panel in 08A. | -2.5° / -1.7° |

**Reaction · 59,870 ms** · Gary stalls halfway through turning. **+67 ms** Lower jaw tightens. **+200 ms** Eyes stay on the guard. **+620 ms** Mouth closes. **+1260 ms** Gaze falls.

*Continuity and sound* · Keep sneering guards behind his shoulder. Let one leaf pass in the background. Preserve the red pillar for the next match.

[Back to shots](#shot-score)

<a id="scene-08"></a>

### 08 · Locked in

**s08_trap** · Gary had escaped one world that despised him only to land in another.<br>
**s08_real** · Worse, he could not leave, and death here was real.

<a id="shot-08a"></a>

#### 08A · The warning

**Frontal medium · searching a screen** · 61.726–67.172 s · f1852–2015

Current rig · Camera (-2.40, 3.60, 8.80) · Aim (0.25, 3.30, 0.20)

| Time · frame | Performance | Camera direction | Current heading / tilt |
|---|---|---|---|
| **61.726**<br>f1852 | **Match red to moonlit pond reflection.** Shift weight toward the pond edge. Gary looks at the reflection before the source. | Use a quiet horizon. Put the moon off center so the red panel will have clean dark space. | +17.1° / -1.9° |
| **62.476**<br>f1875 | **Raise a hand.** Lift one arm toward the vacant patch. Keep the other hanging loose. | Frame the fingertip end of the block arm and the eyes together. Leave space on panel side. | +17.1° / -1.9° |
| **62.656**<br>f1880 | **Window expands.** Pull the hand back a little when the interface appears. | Expand the window from its center. Keep its near edge at least a hand-width off the face. | +17.1° / -1.9° |
| **62.836**<br>f1886 | **Lock its corners.** Stop the panel in world space while the reflection continues a small ripple. | Hold still so the lock icon reads at phone size before any frantic motion. | +17.1° / -1.9° |
| **64.910**<br>f1948 | **Search for an exit.** Search the top corners, then the lower edge. Let the chin follow the last look. | Do not track each glance. Use the fixed relationship between face and icon to show the search. | +17.1° / -1.9° |
| **66.372**<br>f1992 | **Tap once, withdraw.** Drive the hand straight out and release after two frames on the control. | Show a red response under the hand. Cut tighter during the withdrawal, keeping the icon on the same side. | +17.1° / -1.9° |

**Reaction · 66,372 ms** · First tap bottoms out. **+67 ms** Hand lifts clear. **+134 ms** Red rejection reaches the cuff. **+300 ms** Gary checks the unchanged icon. **+534 ms** Arm starts to reload.

*Continuity and sound* · Frame the warning beside his face. Ping at 62.676. Distort only the panel, leaving the horizon and subtitles stable.

<a id="shot-08b"></a>

#### 08B · Two more tries

**Oblique insert · rejected twice** · 67.172–68.336 s · f2016–2050

Current rig · Camera (1.80, 3.70, 7.60) → (1.77, 3.70, 7.60) · Aim (0.20, 3.40, 0.40)

| Time · frame | Performance | Camera direction | Current heading / tilt |
|---|---|---|---|
| **67.172**<br>f2016 | **Cut closer.** The hand returns to chest height while Gary leans farther toward the panel. | Take a slight angle across the glass. Maintain the panel’s reading direction and a clear view of its plane. | -12.5° / -2.3° |
| **67.622**<br>f2029 | **Second tap.** Shorten the second reach. Arrest it at the surface with no pass-through. | Hold the icon sharp. Limit the pulse to the panel corners and the reflected light on the sleeve. | -11.6° / -2.3° |
| **67.890**<br>f2037 | **Pull farther back.** Wind back farther and raise the shoulder. His free hand begins to close. | Keep the camera outside the arc. Reserve space for the longer return stroke. | -12.5° / -2.3° |
| **68.322**<br>f2050 | **Third tap, hold against the glass.** Flatten the last reach against the glass and leave it there across the cut. | Show this contact on f2050. Carry the same arm angle into the low view on f2051. | -12.3° / -2.3° |

**Reaction · 67,622 ms** · Second reach stops on glass. **+67 ms** Shoulder rebounds. **+168 ms** Rejection light fades. **+268 ms** Gary pulls farther back. **+500 ms** Torso commits. **+700 ms** Third contact holds across the cut.

*Continuity and sound* · First rejection gives a dry buzz. On the third show the lock sticking before the glitch. Keep each contact distinct.

<a id="shot-08c"></a>

#### 08C · Gravity

**Knee-height medium · support disappears** · 68.336–69.920 s · f2051–2097

Current rig · Camera (2.40, 2.80, 7.80) · Aim (-0.20, 2.10, 0.40)

| Time · frame | Performance | Camera direction | Current heading / tilt |
|---|---|---|---|
| **68.336**<br>f2051 | **Cut below waist level.** Let the shoulder remain high as the hand starts slipping down the panel. | Cut on the planted hand. Include the boot soles and clear floor under the knees. | -19.4° / -5.1° |
| **68.436**<br>f2054 | **Drop the hips.** Collapse at the hips. Leave the head high for two frames before it follows. | Stay low and fixed. Allow the fall to use the height of the portrait frame. | -19.4° / -5.1° |
| **68.572**<br>f2058 | **Panel breaks up.** Release the support as the icon breaks. The arm drops independently of the torso. | Keep fragments above the hands. The moon and stone joints must stay stationary. | -19.4° / -5.1° |
| **68.716**<br>f2062 | **Knees meet stone.** Set both knees on stone. Rock forward once before sitting back. | Give the landing a brief vertical compression. Recover before his breathing becomes prominent. | -19.4° / -5.6° |
| **69.320**<br>f2080 | **Shoulders hitch.** Use a shallow double lift of the shoulders. Let the nearer hand uncurl. | Hold the low horizon and let the fading red bounce reveal the cool side of his face. | -19.4° / -5.1° |
| **69.700**<br>f2091 | **Hold bowed.** End with chin down and the crown still. Preserve a small gap under the jaw. | Mark crown height and the angle of his back for the 09A match. | -19.4° / -5.1° |

**Reaction · 68,436 ms** · Hips lose support. **+67 ms** Head follows the fall. **+136 ms** Warning breaks into fragments. **+200 ms** Free arm drops. **+280 ms** Knees meet stone. **+447 ms** Balance returns over both knees.

*Continuity and sound* · Let the red reflection decay after the panel. Retain the moon as a cool edge. Carry the bowed head across the cut.

[Back to shots](#shot-score)

<a id="scene-09"></a>

### 09 · The decision

**s09_snap** · Something inside Gary finally snapped. He was done lowering his head.<br>
**s09_train** · Under Master Tom's gaze, he trained until his legs gave out and his hands bled, then got up and trained again.

<a id="shot-09a"></a>

#### 09A · Look up

**Frontal medium close-up · refusal** · 69.920–75.320 s · f2098–2259

Current rig · Camera (0.60, 3.60, 8.20) → (0.60, 3.60, 6.80) · Aim (0.00, 3.40, 1.20)

| Time · frame | Performance | Camera direction | Current heading / tilt |
|---|---|---|---|
| **69.920**<br>f2098 | **Match the bowed pose on the training ground.** Begin with the same head slope. Change the light and costume edge before the pose. | Put the crown at the outgoing screen height. Leave vertical room for the chin to come up. | -4.9° / -1.6° |
| **70.920**<br>f2128 | **Hands stop trembling.** Still the nearer hand first. Set the shoulders level and stop the breath. | Keep the lens stationary through the pause to establish a clear starting point. | -4.9° / -1.6° |
| **71.270**<br>f2139 | **Lift the chin.** Lead with the eyes. Unfold the neck through about 29°, lifting the fist only after the chin clears. | Push forward along the face axis for 280 ms. Keep the horizon level. | -5.2° / -1.7° |
| **71.550**<br>f2147 | **Eyes lock.** Stop the head without bounce. Relax the raised shoulder a fraction. | End the push precisely here. Give the eyes a plain warm background. | -6.1° / -2.0° |
| **72.250**<br>f2168 | **Fist tightens on “snapped.”** Draw the raised arm inward with a small rib-cage turn to suggest grip tension. | Keep the fist below the mouth. Resist adding another zoom on the spoken accent. | -6.1° / -2.0° |
| **74.200**<br>f2226 | **Stand square.** Finish rising with both feet planted. Set the lead shoulder toward the target. | Let the body fill the frame. Cut out to reveal the distance to the rock. | -6.1° / -2.0° |

**Reaction · 71,270 ms** · Eyes lead upward. **+67 ms** Chin clears the collar. **+167 ms** Fist begins to follow. **+280 ms** Head stops. **+480 ms** Shoulder settles. **+980 ms** Hand draws toward the ribs.

[Insert D · expanded cut](#insert-d)

*Continuity and sound* · Hold a level horizon. Push only during the head lift. Let the low pulse resolve into wind, then one breath.

<a id="shot-09b"></a>

#### 09B · Tom watches

**Rear three-quarter medium wide · practice** · 75.320–77.326 s · f2260–2319

Current rig · Camera (-5.20, 3.60, 7.60) · Aim (0.50, 2.70, -0.80)

| Time · frame | Performance | Camera direction | Current heading / tilt |
|---|---|---|---|
| **75.320**<br>f2260 | **Frame Tom beyond the target.** Place Tom beyond Gary’s far shoulder and keep his arms folded. Gary shifts into stance. | View the target from the left rear. Keep Tom’s red silhouette clear of the impact point. | +34.2° / -5.1° |
| **75.650**<br>f2270 | **Plant.** Load the rear leg and rotate the hips while the lead arm guards. | Use a still frame with a strip of light between arm and stone. | +34.2° / -5.1° |
| **75.820**<br>f2275 | **First hit.** The first fist stops flush at the surface. The opposite shoulder draws back. | Keep a dark rim around the fist. Let the first dust puff lag contact by two frames. | +34.2° / -5.1° |
| **76.020**<br>f2281 | **Retract.** Pull the fist back along its arrival path. Weight stays over the front foot. | Read the clear space reopening between fist and rock. Do not follow the retreat. | +34.2° / -5.1° |
| **76.480**<br>f2295 | **Switch shoulders.** Rotate the shoulders through center and send the other arm through. | Keep Tom still and both shoulders visible. Use the alternating diagonals to convey speed. | +34.2° / -5.1° |
| **77.120**<br>f2314 | **Last heavy blow.** Spend the last forward weight on this blow. Drop the guard on the rebound. | Keep the body and target together for the louder impact. No result flash yet. | +34.2° / -5.1° |
| **77.280**<br>f2319 | **One leg gives.** Sink on the lead side, trailing knee still off the floor. | Cut mid-drop and preserve the same direction of travel as the light changes. | +34.2° / -5.1° |

**Reaction · 75,820 ms** · First fist meets rock. **+67 ms** Dust lifts at the seam. **+134 ms** Weight begins to move back. **+200 ms** Fist withdraws. **+660 ms** Other shoulder takes over.

*Continuity and sound* · Keep Tom red and still against warm stone. Use two distinct recorded impacts. Let fine dust fall between them.

<a id="shot-09c"></a>

#### 09C · In the cavern

**Rear wide · find the footing** · 77.326–78.908 s · f2320–2367

Current rig · Camera (-5.80, 3.70, 8.80) · Aim (0.20, 2.70, -0.60)

| Time · frame | Performance | Camera direction | Current heading / tilt |
|---|---|---|---|
| **77.326**<br>f2320 | **Cut on the buckling leg.** Continue the fall for three frames before the supporting arm catches his weight. | Retain the left rear view. Keep the fist and its shadow separate against the stone. | +32.6° / -5.1° |
| **77.720**<br>f2332 | **Fire climbs behind stone.** Let Tom recede into shadow while the heat behind Gary rises. | Hold the boulder dark against the fire. Leave the ground under the supporting foot readable. | +32.6° / -5.1° |
| **78.260**<br>f2348 | **Glance at the scraped hand.** Raise the working hand into the light and rotate the outer face toward Gary. | Keep the hand in profile. Let the warm reflection show wear without filling the frame with flame. | +32.6° / -5.1° |
| **78.600**<br>f2358 | **Replant the rear foot.** Get the rear sole flat. Straighten the supporting leg while the torso stays low. | Hold the bottom of frame steady to prove he is pushing off the floor. | +32.6° / -5.1° |
| **78.850**<br>f2366 | **Load the shoulder.** Wind the right shoulder back. Align heel, hip and fist on the impending strike. | Center the rock seam before changing sides. Preserve its exact height for 09D. | +32.6° / -5.1° |

**Reaction · 78,260 ms** · Gary sees the worn hand. **+100 ms** The arm starts to drop. **+200 ms** Eyes find the seam again. **+340 ms** Rear sole flattens. **+590 ms** Shoulder winds back.

*Continuity and sound* · Match fist size to the cliff shot. Leave a sliver of dark stone between flame and hand. Let Tom remain outside the impact line.

<a id="shot-09d"></a>

#### 09D · Stone gives

**Opposite rear wide · split** · 78.908–80.891 s · f2368–2426

Current rig · Camera (4.80, 4.10, 9.80) · Aim (0.20, 2.50, -1.00)

| Time · frame | Performance | Camera direction | Current heading / tilt |
|---|---|---|---|
| **78.908**<br>f2368 | **Cut wide.** Hold the loaded silhouette just long enough to reestablish the new side. | Cut across the rock axis on the centered seam. Let the fist enter the gap from the new side before impact. | -23.1° / -7.8° |
| **78.948**<br>f2369 | **Drive the fist.** Drive the rear hip forward. Unwind the torso and accelerate the arm last. | Lock to the rock. Do not pan after the hand or add blur to the final approach. | -23.1° / -7.8° |
| **79.108**<br>f2374 | **Contact.** Stop the fist at the seam. Lock the shoulder while the torso finishes its turn. | Show one clean contact frame. Begin a short receding shake only after that frame. | -22.3° / -7.2° |
| **79.180**<br>f2376 | **Open a hairline crack.** Run the first bright hairline away from the knuckles. Keep both halves together briefly. | Keep a narrow line visible inside the brightest part of the flame. | -23.5° / -7.5° |
| **79.500**<br>f2385 | **Separate the halves.** Let the halves rotate out around their lower edges with staggered fragments. | Hold the entire opening in view. The new negative space should form a doorway. | -23.1° / -7.8° |
| **79.758**<br>f2393 | **Settle.** Bring the heavy halves to rest before the smallest rocks. Let dust pass behind Gary. | Settle the horizon. Leave both bottom contacts visible until the last bounce. | -23.1° / -7.8° |
| **80.200**<br>f2406 | **Gary brings his guard back up.** Recover the fist to the ribs and straighten. Tom gives one restrained nod. | Center the widening gap on the gate opening that starts scene 10. | -23.1° / -7.8° |

**Reaction · 79,108 ms** · Fist stops dead. **+34 ms** Shock reaches the shoulder. **+72 ms** First crack appears. **+167 ms** Hips stop turning. **+392 ms** Stone halves clear one another. **+650 ms** Heavy fragments settle.

*Continuity and sound* · Line up the crack and bass at contact. Delay gravel until pieces land. Match the widening gap to the gates. Save monochrome for steel.

[Back to shots](#shot-score)

<a id="scene-10"></a>

### 10 · At the gates

**s10_war** · When war reached his family's gates, the men who mocked him expected Gary to run.<br>
**s10_step** · Instead, he stepped forward.

<a id="shot-10a"></a>

#### 10A · Opposing traffic

**Elevated establishing wide · a clear center** · 80.891–86.686 s · f2427–2600

Current rig · Camera (3.40, 5.80, 13.60) · Aim (0.00, 3.00, -4.50)

| Time · frame | Performance | Camera direction | Current heading / tilt |
|---|---|---|---|
| **80.891**<br>f2427 | **Reveal the burning gate through the gap.** Gary stands facing the gate. A single banner bends before anyone starts running. | Match the split rock to the gateway. Keep both side lanes open from wall to foreground. | -10.6° / -8.6° |
| **82.291**<br>f2469 | **Horn sounds.** The closest guard turns his head first. Let the far guard react three frames later. | Hold long enough to see the delay. Keep the horn source beyond the gate. | -10.6° / -8.6° |
| **82.970**<br>f2490 | **Guards break ranks.** Both guards sprint toward camera on separate tracks with different stride lengths. | Use independent foreground exits. Never pan to keep a fleeing guard in shot. | -10.6° / -8.6° |
| **84.180**<br>f2526 | **Captain advances.** The captain advances beyond the smoke with his weapon held away from his body. | Let the smoke thin in the middle first. Keep the weapon against a cooler wall. | -10.6° / -8.6° |
| **84.870**<br>f2547 | **Gary holds the center.** Gary stays square as the last guard glances at him and runs past. | Separate the still shoulder line from the retreat by keeping Gary between the two posts. | -10.6° / -8.6° |
| **85.836**<br>f2576 | **An arrow crosses high.** An arrow travels across the background above the line of heads. | Keep the trajectory away from the eyes. Let the arrow leave the frame before changing scale. | -10.6° / -8.6° |

**Reaction · 82,291 ms** · Horn begins. **+67 ms** Nearest guard snaps his head around. **+167 ms** Far guard answers. **+367 ms** Both turn their shoulders. **+679 ms** First retreating stride.

*Continuity and sound* · Show all three lanes in one wide. Keep guards at x=±4.8 and Gary at x=0 in world units. Move smoke across distant masonry only.

<a id="shot-10b"></a>

#### 10B · The step

**Low rear tracking medium · commitment** · 86.686–87.492 s · f2601–2624

Current rig · Camera (2.20, 3.00, 8.54) → (2.20, 3.00, 7.83) · Aim (0.00, 3.00, -4.86) → (0.00, 3.00, -5.57)

| Time · frame | Performance | Camera direction | Current heading / tilt |
|---|---|---|---|
| **86.686**<br>f2601 | **Cut behind the robe.** Hold the belt line steady while the robe starts moving in the crosswind. | Cut behind Gary, slightly to his right. Keep the gateway visible over the other shoulder. | -9.3° / +0.0° |
| **86.740**<br>f2603 | **Shift weight.** Transfer weight onto the supporting sole. Let the free heel rise before the knee swings. | Start tracking at his speed. Preserve the gap between his shoulders and the gate lintel. | -9.3° / +0.0° |
| **86.986**<br>f2610 | **Arrow passes the shoulder.** Leave the head fixed as the arrow passes. The cloth alone reacts. | Let the shaft clear the shoulder on the open side of the lens. No pan or flinch. | -9.3° / +0.0° |
| **87.180**<br>f2616 | **Lead foot plants.** Bring the free heel down and roll to a full plant. Let the opposite arm come forward. | Finish the vertical drift as the sole settles. Keep the horizon straight. | -9.3° / +0.0° |
| **87.380**<br>f2622 | **Hem catches up.** Allow the loose hem to overshoot once while the hips move into the next step. | Hold the rear view until the fabric clears the planted leg. Match shoulder height into the reverse. | -9.3° / +0.0° |

**Reaction · 87,180 ms** · Heel lands beneath the belt. **+67 ms** Body passes over the plant. **+134 ms** Far arm reaches its forward limit. **+200 ms** Hem overtakes the heel. **+267 ms** Cloth starts to fall back.

*Continuity and sound* · Track low and straight. Let the step cut through the horn tail. Preserve the foot phase into the reverse.

<a id="shot-10c"></a>

#### 10C · Forward

**Frontal tracking medium · no hesitation** · 87.492–88.151 s · f2625–2644

Current rig · Camera (0.50, 3.50, -7.40) → (0.50, 3.50, -7.98) · Aim (0.00, 3.40, -0.60) → (0.00, 3.40, -1.18)

| Time · frame | Performance | Camera direction | Current heading / tilt |
|---|---|---|---|
| **87.492**<br>f2625 | **Cut to his face on the same walking beat.** Continue the planted side from 10B. The opposite arm is still forward. | Reverse almost straight down the lane. Track backward at Gary’s speed to stabilize face size. | -175.8° / -0.8° |
| **87.630**<br>f2629 | **A warm edge reaches his eyes.** Keep the eyes forward as warm light travels across the near brow. | Let the light come from the burning gate. Make it cross the face once without lens flare. | -175.8° / -0.8° |
| **87.980**<br>f2640 | **Gaze fixes beyond camera.** Settle the jaw and raise the chin only slightly to meet a taller opponent. | Leave a narrow look above the lens. Cut wide enough to show who occupies that space. | -175.8° / -0.8° |

**Reaction · 87,630 ms** · Warm light touches Gary’s brow. **+67 ms** Eyes stay forward. **+167 ms** Shoulders continue their walking rhythm. **+350 ms** Chin rises to meet the captain.

*Continuity and sound* · Center the face before the frontal reverse. Keep the glint on one edge. A clean silhouette leads into the duel.

[Back to shots](#shot-score)

<a id="scene-11"></a>

### 11 · The catch

**s11_raise** · An enemy warrior laughed and raised his blade.<br>
**s11_break** · A heartbeat later, that blade lay shattered on the ground, and the laughter stopped.

<a id="shot-11a"></a>

#### 11A · Both opponents

**Side wide · map the threat** · 88.151–91.599 s · f2645–2747

Current rig · Camera (7.20, 3.80, 2.20) · Aim (0.00, 3.20, -0.20)

| Time · frame | Performance | Camera direction | Current heading / tilt |
|---|---|---|---|
| **88.151**<br>f2645 | **Establish the gap in profile.** Gary settles into a quiet stance. The captain holds his sword outside the space between them. | Shoot across the duel axis. Include both feet, both faces and the full raised blade path. | -71.6° / -4.5° |
| **89.201**<br>f2677 | **Captain laughs.** The captain tips his head back with the laugh, exposing his throat. Gary stays planted. | Keep the two heads separated. Place the captain against stone and Gary against smoke. | -71.6° / -4.5° |
| **90.530**<br>f2716 | **Blade rises clear of his head.** Raise the weapon by rotating the shoulder with the grip attached. Pause at the apex. | Leave a margin above the tip. Hold the whole blade in silhouette against the sky. | -71.6° / -4.5° |
| **91.299**<br>f2739 | **Downstroke starts.** Start with the captain’s forward weight shift, then swing in a single plane. | Stay in profile. Keep the weapon sharp through the last third of travel. | -71.6° / -4.5° |
| **91.459**<br>f2744 | **Gary raises a palm.** Lift Gary’s open block hand into the path. Keep his head out of the swing plane. | Keep hand and hilt visible simultaneously. Let the blade cut the gap diagonally. | -71.6° / -4.5° |
| **91.530**<br>f2746 | **Brake the swing.** Arrest the descending edge just above the palm. The attacker’s shoulder continues toward its stop. | Hold the last sliver of background between skin and metal. Do not flash here. | -71.6° / -4.5° |
| **91.566**<br>f2747 | **Close the last gap.** Keep the palm rising the last fraction while the weapon remains poised. | Use the final wide frame to match the angle of the steel in the incoming close-up. | -71.6° / -4.5° |

**Reaction · 91,299 ms** · Captain commits to the swing. **+67 ms** Front leg takes the weight. **+160 ms** Gary raises the palm. **+231 ms** Captain brakes the blade. **+267 ms** Last visible sliver of air.

*Continuity and sound* · Keep the hilt attached to the attacker. The blade meets the palm flat. Show the last part of the swing against empty sky.

<a id="shot-11b"></a>

#### 11B · Held steel

**Tight side insert · stillness** · 91.599–92.249 s · f2748–2767

Current rig · Camera (5.40, 3.60, 1.50) · Aim (0.30, 3.15, 0.20)

| Time · frame | Performance | Camera direction | Current heading / tilt |
|---|---|---|---|
| **91.599**<br>f2748 | **Lock the catch in close-up.** Seat the blade flat against the hand. Keep Gary’s stance unchanged. | Cut closer on the same side. Lock the contact point just above screen center and show both edges of the blade. | -75.7° / -4.9° |
| **91.740**<br>f2753 | **Captain’s wrist yields.** Let only the attacker’s grip yield a few degrees. Keep the blade in place. | Keep a dark line behind the hand. No field-of-view change during the silence. | -75.7° / -4.9° |
| **91.950**<br>f2759 | **Gary’s eyes stay level.** Gary looks through the blade toward the captain without craning forward. | Preserve a thin strip of the eyes above the steel. Keep focus on the hand. | -75.7° / -4.9° |
| **92.180**<br>f2766 | **Hold the blade perfectly still.** Stop the last small wrist adjustment. No recoil yet. | Hold the same composition through the last silent frame, f2767. | -75.7° / -4.9° |

**Reaction · 91,599 ms** · Steel meets palm. **+67 ms** Attacker’s arm absorbs the stop. **+141 ms** Grip yields. **+351 ms** Gary’s stare holds steady. **+581 ms** All wrist motion stops.

*Continuity and sound* · Silence for 650 ms. Keep the steel edge legible against the palm. No moving glare or anticipation shake.

<a id="shot-11c"></a>

#### 11C · Break

**Side medium wide · release** · 92.249–92.899 s · f2768–2786

Current rig · Camera (7.39, 4.12, 2.60) → (7.40, 3.90, 2.60) · Aim (0.00, 3.00, -0.30)

| Time · frame | Performance | Camera direction | Current heading / tilt |
|---|---|---|---|
| **92.249**<br>f2768 | **Wrist twists, contact silhouette on black and white.** Turn Gary’s whole forearm against the grip. Start the break under his palm. | Cut wider on f2768. For two frames keep the palm and broken line as opposite-value shapes. | -68.6° / -8.0° |
| **92.333**<br>f2770 | **Return to color.** Separate the largest blade piece from the hand and start rotating it away. | Restore the fire colors on f2770. Retain a dark patch behind the largest piece. | -69.0° / -6.1° |
| **92.369**<br>f2772 | **Twist finishes.** End the forearm twist at its stop. Let the fragments keep moving independently. | Begin settling the camera before the large piece reaches the captain’s shoulder line. | -68.4° / -6.1° |
| **92.600**<br>f2778 | **Shards diverge.** Spread the nearest fragments faster across frame. Send the small distant ones downward. | Keep the largest piece moving toward the next eyeline. Keep the center free of bright particle clutter. | -68.6° / -6.5° |
| **92.820**<br>f2785 | **Clear the captain’s eyes.** The captain starts to follow a descending piece with his chin. | Use the clear face as the cut target. Keep the last two frames steady. | -68.6° / -6.4° |

**Reaction · 92,249 ms** · Gary twists the flat of the blade. **+34 ms** Crack silhouette replaces the solid edge. **+84 ms** Color returns. **+120 ms** Wrist locks. **+351 ms** Closest fragment turns broadside. **+571 ms** Captain tracks the falling piece.

*Continuity and sound* · Use frames 2768–2769 for the two impact drawings. Start metal and bass near 92.259. Fan 18 pieces away from faces. Let a single large piece lead the eye.

<a id="shot-11d"></a>

#### 11D · The laugh ends

**Reaction close-up · the captain** · 92.899–96.991 s · f2787–2909

Current rig · Camera (2.60, 3.90, 1.00) · Aim (0.00, 3.70, -2.20)

| Time · frame | Performance | Camera direction | Current heading / tilt |
|---|---|---|---|
| **92.899**<br>f2787 | **Cut to the captain tracking a fragment.** Start his eyes on the fragment before the head drops. Keep the hand gripping an empty hilt. | Cut inside the fragment path, on the captain’s side of the gap. Put his gaze into open space below. | -39.1° / -2.8° |
| **93.480**<br>f2805 | **His mouth hangs open.** Let the laugh die with the mouth still open. Lower the sword shoulder. | Hold the angle. Keep the broken hilt edge visible below the face if it reads at phone size. | -39.1° / -2.8° |
| **94.100**<br>f2823 | **Eyes drop.** Chin follows the descending gaze. His grip loosens only after the look lands. | Resist cutting to the floor. Let the eyes tell the audience where the metal went. | -39.1° / -2.8° |
| **95.050**<br>f2852 | **A last piece lands offscreen.** Add a small involuntary blink at the offscreen clink. Leave the jaw still. | Keep the nearest shard outside the face silhouette and the source of the clink out of frame. | -39.1° / -2.8° |
| **96.020**<br>f2881 | **Hold the empty expression.** Freeze the stare, then restart a shallow breath through the shoulders. | End on one cold edge of the hilt or armor. Use it to match the capsule rim. | -39.1° / -2.8° |

**Reaction · 93,480 ms** · Laugh catches in the throat. **+100 ms** Weapon shoulder slackens. **+300 ms** Mouth remains open. **+620 ms** Eyes fall to the street. **+1570 ms** A clink prompts a blink.

*Continuity and sound* · Lose the shake at the cut. Give the small last clink space. Carry a silver glint into the capsule rim.

[Back to shots](#shot-score)

<a id="scene-12"></a>

### 12 · Home again

**s12_rise** · At last, Gary rose from the capsule back in his own world.<br>
**s12_gate** · Soon after, a monster broke through a gate, and his old companions fled screaming.

<a id="shot-12a"></a>

#### 12A · Same machine

**High three-quarter medium · coming back** · 96.991–99.665 s · f2910–2989

Current rig · Camera (3.20, 4.40, 6.60) → (4.20, 3.90, 6.20) · Aim (0.00, 1.60, 0.10) → (0.00, 3.00, 0.10)

| Time · frame | Performance | Camera direction | Current heading / tilt |
|---|---|---|---|
| **96.991**<br>f2910 | **Repeat 05A’s hinge angle.** Repeat the original sleeper silhouette. The old jacket replaces the robe. | Use the same hinge side as 05A, wider to see the coming rise. Place the rim on the departing silver edge. | -26.2° / -21.1° |
| **98.041**<br>f2942 | **Light returns.** Open the eyes before the hinge releases. Keep the face calm this time. | Hold on a visible strip of eye beneath the rim. Maintain sharp focus from the start. | -26.2° / -21.1° |
| **98.161**<br>f2945 | **Lid opens.** Move the lid away from his face. One hand presses into the lower frame. | Keep the full hinge arc on the open side. Do not let glass cover the eyes during the lift. | -26.2° / -21.1° |
| **98.421**<br>f2953 | **Begin sitting up.** Push through the braced arm and raise the chest. Head follows without the earlier snap. | Slide right and raise the aim point from the pad to his sternum over 550 ms. | -26.8° / -20.3° |
| **98.481**<br>f2955 | **Lid stops.** Bring the lid to rest while his body keeps moving past it. | Maintain travel with Gary rather than the lid. Leave daylight between their outlines. | -29.4° / -16.0° |
| **98.971**<br>f2970 | **Gary is upright.** Let the arm stop bearing weight. Settle with shoulders back and feet still inside. | Brake the move on the upright torso. Keep the window visible beyond him. | -34.5° / -6.9° |
| **99.420**<br>f2983 | **He recognizes the room.** Look at the bill, then down at the hand that braced him. | Tilt attention toward the near palm by letting it enter the center before the cut. | -34.5° / -6.9° |

**Reaction · 98,161 ms** · Lid rises away from Gary. **+67 ms** Support arm loads. **+260 ms** Chest starts rising. **+320 ms** Lid stops independently. **+810 ms** Gary reaches upright. **+1259 ms** Gaze settles on the familiar room.

*Continuity and sound* · Place the hiss near 98.191. Match 06A’s rise but hold focus throughout. Preserve the worn hunter jacket and the apartment bill.

<a id="shot-12b"></a>

#### 12B · The proof

**Tight three-quarter · heat survives** · 99.665–101.943 s · f2990–3058

Current rig · Camera (3.50, 3.60, 5.20) · Aim (1.20, 3.15, -0.10)

| Time · frame | Performance | Camera direction | Current heading / tilt |
|---|---|---|---|
| **99.665**<br>f2990 | **Cut to an open palm.** Hold the palm just below the eyes, thumb side up. Relax the far arm. | Cut on the hand position. Use dark jacket fabric as the background for the first speck of light. | -23.5° / -4.5° |
| **100.030**<br>f3001 | **Rotate it upward.** Rotate the forearm slowly until the flat end faces upward. Keep the wrist rigid. | Frame a pocket of air between the face and palm. Keep the fingers implied by the block silhouette. | -23.5° / -4.5° |
| **100.493**<br>f3015 | **A spark catches.** Start a pinpoint of light just above the hand. Let Gary react a beat later. | Hold focus at the hand. Introduce a small warm reflection on the cheek before raising bloom. | -23.5° / -4.5° |
| **100.800**<br>f3024 | **Fire curls around the hand.** Wrap one flame tongue behind the palm and a smaller one around the near edge. | Keep the brightest line away from the eye. Maintain a black separation between flame and cuff. | -23.5° / -4.5° |
| **101.350**<br>f3041 | **Gary studies the light.** Angle the face toward the glow. He starts to smile, then catches the distant siren. | End with a strip of window at the edge. Preserve the eye position in 12C. | -23.5° / -4.5° |

**Reaction · 100,493 ms** · Palm sparks. **+67 ms** Gary’s eyes widen. **+167 ms** Near cheek catches the light. **+307 ms** Flame curls behind the hand. **+534 ms** Shoulder releases. **+857 ms** Gary begins to smile.

*Continuity and sound* · Keep a dark outline around the hand. Bounce orange onto only the near cheek and sleeve. Let the fire sound taper under the siren.

<a id="shot-12c"></a>

#### 12C · Outside

**Over-shoulder turn · danger returns** · 101.943–106.587 s · f3059–3197

Current rig · Camera (3.26, 3.96, 4.80) → (3.14, 3.84, 4.80) · Aim (1.10, 3.20, -0.20) → (2.20, 4.35, -5.20)

| Time · frame | Performance | Camera direction | Current heading / tilt |
|---|---|---|---|
| **101.943**<br>f3059 | **Siren enters.** Kill the smile. Hold the hand in place while the light on the wall changes. | Start near the previous face angle. Allow a blue wash across the rear wall alone. | -23.4° / -7.9° |
| **102.293**<br>f3069 | **Eyes lead a head turn.** Lead with the head. Shoulders follow two frames later and the palm drops. | Begin the pan on the head turn. Aim across the shoulder and tilt up toward the pane. | -20.8° / -6.4° |
| **102.533**<br>f3076 | **Lock on the window.** Finish facing the window. Settle the shoulders a beat after the head. | End the pan with the shoulder at the near edge. Keep the view through the glass open. | -5.7° / +2.5° |
| **102.943**<br>f3089 | **Roar rattles glass.** Give the window a brief rattle while Gary remains braced. | Confine vibration to this sound. Return to a stable view before revealing the shadow. | -5.7° / +2.5° |
| **103.380**<br>f3102 | **A shadow covers the pane.** Move a large, slow shadow over the window from above. | Hold exposure on the interior wall. Preserve a sliver of outside light for scale. | -5.7° / +2.5° |
| **104.700**<br>f3141 | **Hunters flee below.** Keep their paths moving in the window view. In insert E, show the second hunter hesitating on the street. | Keep the figures below the shadow. Use the window as a frame and the sill as a ground line. | -5.7° / +2.5° |
| **105.700**<br>f3171 | **Hold his resolve.** Straighten the neck and turn the near shoulder toward the exit. | Cut along Gary’s look to the exterior. Place the approaching mass where the shadow ended. | -5.4° / +2.9° |

**Reaction · 102,293 ms** · Gary turns toward the siren. **+67 ms** Shoulders follow. **+134 ms** Palm drops. **+240 ms** Head locks on the window. **+650 ms** Roar rattles the pane. **+1087 ms** Monster shadow covers it.

[Insert E · expanded cut](#insert-e)

*Continuity and sound* · Lead with sound before showing scale. Use alternating light on the wall, keeping exposure on the face steady. Cut along his gaze to the street.

[Back to shots](#shot-score)

<a id="scene-13"></a>

### 13 · One strike

**s13_trap** · Briggs, the leader who had called him trash, lay trapped beneath its shadow.<br>
**s13_calm** · Gary walked forward, calm, as heat gathered around his fist.<br>
**s13_hit** · One strike shook the street. The beast fell and did not rise.

<a id="shot-13a"></a>

#### 13A · Under the shadow

**Low wide · the imbalance** · 106.587–111.694 s · f3198–3350

Current rig · Camera (4.80, 2.80, 5.40) · Aim (0.60, 4.20, -5.20)

| Time · frame | Performance | Camera direction | Current heading / tilt |
|---|---|---|---|
| **106.587**<br>f3198 | **Start near the overturned car.** Let the last hunter flee past a wheel as the monster fills the space he leaves. | Start below the overturned axle line. Keep the gate visible between the wreck and the monster. | -21.6° / +7.0° |
| **107.287**<br>f3219 | **Reveal Briggs.** Briggs braces on one arm, trying to pull his legs under him. The arm gives. | Reveal him to the side of the beast. Leave the center of the road clear for Gary. | -21.6° / +7.0° |
| **107.487**<br>f3225 | **Jaw opens above him.** Tilt the monster’s head down before the jaw opens. Let one arm hang over Briggs. | Tilt from the trapped man to the jaw, keeping the car wheel low in shot as a size reference. | -21.6° / +7.0° |
| **108.860**<br>f3266 | **He recoils on “trash.”** Briggs retracts his chin and shields himself with the free arm. | Hold both figures in the same wide. His silhouette should contract under the larger one. | -21.6° / +7.0° |
| **110.200**<br>f3306 | **Shadow reaches his face.** Move the shadow down across his eyes. Let him peek around the arm. | Protect a thin rim on the cheek. Preserve enough floor between the monster and Briggs to show the distance. | -21.6° / +7.0° |
| **111.274**<br>f3339 | **He looks past camera.** His stare passes the lens. Lower his arm slightly as he recognizes someone. | End with the gaze aimed into the next shot’s empty road. Match the gate position on the cut. | -21.6° / +7.0° |

**Reaction · 107,487 ms** · Jaw opens over Briggs. **+67 ms** Near claws stop moving. **+167 ms** Briggs ducks. **+300 ms** Roar peaks. **+567 ms** The supporting hand slips. **+1373 ms** Briggs shields his face.

*Continuity and sound* · Put Briggs to the side of the monster’s silhouette. Delay the full height reveal until the roar. Give the next shot a clear center lane.

<a id="shot-13b"></a>

#### 13B · Approach

**Rear moving wide · a deliberate approach** · 111.694–115.705 s · f3351–3471

Current rig · Camera (3.20, 2.50, 16.26) → (3.20, 2.50, 7.00) · Aim (0.00, 4.20, -5.80)

| Time · frame | Performance | Camera direction | Current heading / tilt |
|---|---|---|---|
| **111.694**<br>f3351 | **Cut behind Gary.** Enter with the same centered posture as at the war gate. Keep the arms loose. | Cut behind Gary’s right side. Begin at belt height, with the monster high above his shoulder. | -8.3° / +4.4° |
| **111.740**<br>f3353 | **First measured footfall.** Land heel first and keep at least one sole grounded through the walk. | Let the low camera travel a little faster than Gary. Use a close crack in the asphalt for parallax. | -8.4° / +4.5° |
| **112.950**<br>f3389 | **Maintain a level head.** Keep the head nearly level while the shoulders counter-rotate. Relax the jaw. | Steady the vertical axis. The passing road should speed up without a change of lens. | -11.5° / +6.0° |
| **113.550**<br>f3407 | **Lengthen stride.** Lengthen the next two steps without introducing a running flight phase. | Close some of the trailing distance. Keep the monster’s sternum above the intended punch line. | -12.7° / +6.7° |
| **114.650**<br>f3440 | **Draw heat inward.** Bring the right arm close to the ribs. Fold loose flame trails into a tight bright center. | Drift just enough to separate the hot fist from the coat. Retain the target in the background. | -13.9° / +7.3° |
| **115.350**<br>f3461 | **Plant, shoulder back.** Brake on the lead sole, let the rear heel catch up, draw the right shoulder back. | Decelerate before the final plant. Keep the planted foot visible until weight transfer is complete. | -14.0° / +7.3° |
| **115.600**<br>f3468 | **Finish the breath.** Finish the inhale. Let the coat hem take the last motion. | Stop the camera before cutting. Match the fist’s height to the front view. | -14.0° / +7.3° |

**Reaction · 115,350 ms** · Gary plants the lead foot. **+67 ms** Torso takes the last forward weight. **+134 ms** Fist retracts to the ribs. **+250 ms** Breath ends. **+317 ms** Coat comes to rest.

*Continuity and sound* · Keep the narrated walk calm. Let a low camera move and passing asphalt create speed. Shrink the flame toward the fist as color concentrates.

<a id="shot-13c"></a>

#### 13C · Coil

**Front three-quarter close-up · coil** · 115.705–116.305 s · f3472–3489

Current rig · Camera (-4.20, 3.60, -0.40) · Aim (0.20, 3.30, -3.40)

| Time · frame | Performance | Camera direction | Current heading / tilt |
|---|---|---|---|
| **115.705**<br>f3472 | **Cut to front three-quarter.** Set the right fist behind the rib line and the left shoulder forward. Keep the eyes still. | Cut across to the front on the stationary pose. Put the fist below and to one side of the near eye. | +55.7° / -3.2° |
| **115.850**<br>f3476 | **Set the rear heel.** Lower the rear heel into the road. Let a small drop in the shoulder reveal the plant. | Hold close. Keep the shoulder joint visible at the bottom so the motion has a source. | +55.7° / -3.2° |
| **116.020**<br>f3481 | **Hip turns.** Turn the pelvis toward the target. Delay the chest and hold the hand back. | Lock the head against a clear patch of wall. No camera recoil during the load. | +55.7° / -3.2° |
| **116.144**<br>f3485 | **Start the 160 ms extension.** Unwind the torso through the shoulder and drive the arm forward. Leave the hips behind the fist. | Hold the lens off the strike path so the extending arm gains length in profile. | +55.7° / -3.2° |
| **116.270**<br>f3489 | **Show the last gap before contact.** Leave a narrow visible gap. Advance through the final silent frame without hitting early. | On f3489 keep the leading contour sharp. Match its height in the wide, then let the angle change expose the target. | +55.7° / -3.2° |

**Reaction · 116,144 ms** · Shoulder releases into the punch. **+34 ms** Fist accelerates past the ribs. **+67 ms** Rear heel releases. **+120 ms** Narrow the visible gap. **+156 ms** Fist nearly fills the gap.

*Continuity and sound* · Silence for 600 ms. Keep the fist clear of the jawline and the eye sharp. Use a narrow rim on the knuckles. No audible wind-up.

<a id="shot-13d"></a>

#### 13D · Contact and fall

**Impact wide · cause and consequence** · 116.305–119.656 s · f3490–3589

Current rig · Camera (4.65, 3.73, 8.60) → (4.60, 3.40, 8.60) · Aim (0.00, 3.20, -6.20)

| Time · frame | Performance | Camera direction | Current heading / tilt |
|---|---|---|---|
| **116.305**<br>f3490 | **Fist lands.** The fist meets the chest before the beast gives. Gary’s leading foot stays pinned. | Cut on f3490 to show both bodies and the contact point. Keep their silhouettes distinct on the two graphic frames. | -17.4° / -2.0° |
| **116.400**<br>f3492 | **Return to color.** Keep Gary extended while the monster’s upper body recoils ahead of its feet. | Recover color on f3492. Delay the backward camera kick until the figures separate. | -16.3° / +0.1° |
| **116.520**<br>f3496 | **Beast clears Gary.** Let the feet clear the asphalt. Rotate the torso back around its center of mass. | Keep the entire landing area visible. Track neither the flying debris nor the flame. | -17.7° / -1.2° |
| **116.885**<br>f3507 | **Back hits asphalt.** Land across the upper back, then let the legs settle. Release a second dust front. | Give the ground a short lower tremor. Keep the contact edge visible under the dust. | -17.3° / -0.7° |
| **117.420**<br>f3523 | **Shock ring vanishes.** Withdraw the arm along its travel path. The ring thins as it expands past the car. | Let the ring leave frame on both sides without widening the lens. | -17.3° / -0.7° |
| **117.755**<br>f3533 | **Debris settles.** Small pieces bounce and stop at different times. Keep the monster completely grounded. | Settle to a stable wide with debris concentrated around the landing, leaving a clear line to Briggs. | -17.3° / -0.7° |
| **118.710**<br>f3562 | **Hold the body still.** Gary drops the guard slowly. Briggs is the only other figure to start moving. | Hold the fallen silhouette in full view. Cut toward Briggs on the first small movement. | -17.3° / -0.7° |

**Reaction · 116,305 ms** · Fist meets the beast. **+34 ms** Chest yields. **+95 ms** Color returns. **+215 ms** Both feet clear the road. **+580 ms** Back lands. **+713 ms** Legs settle. **+1115 ms** Ring disappears. **+1450 ms** Rubble rests.

*Continuity and sound* · Use frames 3490–3491 for the impact. Drive dust outward along the road. Put a second, lower crash on the landing. Hold the wide long enough to prove the beast stays down.

[Back to shots](#shot-score)

<a id="scene-14"></a>

### 14 · The reversal

**s14_briggs** · Briggs stared up at him, trembling. Gary... how?<br>
**s14_core** · Gary could have repeated every insult he had ever received. Instead, he picked up the monster's core, worth more than he once earned in a year, and smiled.<br>
**s14_payback** · Carry my bags, Briggs, he said, and try not to die.

<a id="shot-14a"></a>

#### 14A · Briggs looks up

**Reverse close-up · now Briggs is below** · 119.656–124.190 s · f3590–3725

Current rig · Camera (0.60, 2.80, 1.00) · Aim (-3.20, 2.70, 3.40)

| Time · frame | Performance | Camera direction | Current heading / tilt |
|---|---|---|---|
| **119.656**<br>f3590 | **Cut to the old leader from just above him.** Repeat Gary’s office posture with one hand against the ground. Briggs struggles to straighten. | Move slightly above the kneeling eye line. Use the same downward relationship as 03C, with the street replacing the tiles. | -122.3° / -1.3° |
| **120.756**<br>f3623 | **Eyes climb.** Lead with the eyes, then lift the chin in two small increments. | Preserve space above his forehead for the unseen speaker. Keep Gary outside this frame. | -122.3° / -1.3° |
| **121.256**<br>f3638 | **Gravel shifts.** Shift the bracing hand backward. A few stones roll from under it. | Keep the response on his face. Place the crunch just below frame rather than cutting away. | -122.3° / -1.3° |
| **121.660**<br>f3650 | **Shoulders tremble.** Move one shoulder more than the other. Let the tremor fade as he finds his voice. | Keep the lens completely steady so the viewer can distinguish trembling from camera motion. | -122.3° / -1.3° |
| **123.080**<br>f3693 | **On “how,” stop moving.** Lift the brow. Stop the tremor briefly and open the mouth only enough for the question. | Leave this last word on Briggs. Maintain the upward look beside the lens. | -122.3° / -1.3° |
| **123.410**<br>f3703 | **Wait for an answer.** Hold the open expression. Close the mouth late, just before the reverse. | Wait for a silent beat, then cut into his line of sight at the same horizontal offset. | -122.3° / -1.3° |

**Reaction · 123,080 ms** · Briggs asks how. **+67 ms** Tremor leaves his shoulders. **+167 ms** Jaw hangs open. **+330 ms** Breath resumes. **+600 ms** Mouth closes into the pause.

*Continuity and sound* · Repeat Gary’s office angle with the roles reversed. Let the street settle. No mock laugh from Gary.

<a id="shot-14b"></a>

#### 14B · The choice

**Low medium · which answer** · 124.190–132.650 s · f3726–3979

Current rig · Camera (-0.50, 2.10, 7.60) · Aim (0.35, 3.35, 0.20)

| Time · frame | Performance | Camera direction | Current heading / tilt |
|---|---|---|---|
| **124.190**<br>f3726 | **Low angle from Briggs.** Gary stands between Briggs and the low sun. Let his hands hang at unequal heights. | Begin from Briggs’s eye level looking up about 10°. Keep the core low in the frame and the sun off Gary’s face. | +6.6° / +9.5° |
| **125.200**<br>f3756 | **Gary almost speaks.** Lift the chin a fraction. Let the mouth open before he changes his mind. | Remain on the face. Let the golden rim pick out the jaw without increasing exposure. | +6.6° / +9.5° |
| **126.270**<br>f3789 | **He lets it pass.** Cancel the retort with a quiet breath. Shift the gaze to the fallen core. | Ease the aim down just after the head moves. Keep a strip of eye line above the reaching hand. | +6.6° / +9.5° |
| **127.700**<br>f3831 | **Bend toward the core.** Move the hips back and tip the torso from the waist, taking weight through the front foot. | Tilt down and slightly widen by retreating. Bring the core above the caption band before the hand arrives. | +6.6° / +9.5° |
| **128.130**<br>f3844 | **Close hand.** Seat the hand against the core. Transfer the object to the hand only once they touch. | Hold the grip for two frames before rising. Keep a clean line of shadow between the palm and road. | +6.6° / +9.5° |
| **128.680**<br>f3861 | **Lift to chest.** Return the spine to vertical before completing the arm lift. Keep the shoulders level. | Rise with the core to (540, 1020), matching the pack catch. This time the camera stays steady at the stop. | +6.6° / +9.5° |
| **129.770**<br>f3894 | **Turn it into sunlight.** Rotate the forearm until the brightest facet faces the sunset. Let the light travel over the cuff. | Keep the glowing edge below the mouth. Expose for the skin and preserve detail in the core. | +6.6° / +9.5° |
| **131.310**<br>f3940 | **Smile.** Return the eyes to Briggs before the mouth turns up. Keep the smile small. | Stop on the same eye height as 01A’s sneer. Maintain an open cheek on the side of the key light. | +6.6° / +9.5° |

**Reaction · 128,130 ms** · Palm seats on the core. **+67 ms** Weight transfers into the hand. **+167 ms** Spine straightens. **+350 ms** Arm finishes the lift. **+550 ms** Core stops at chest height. **+717 ms** Loose sleeve falls back.

[Insert F · expanded cut](#insert-f)

*Continuity and sound* · Keep the core low until “picked up.” Match 01B’s catch position. Light the hand before the face. Let the hum bloom from the lift and duck under the line.

<a id="shot-14c"></a>

#### 14C · His words now

**Frontal close-up · the returned line** · 132.650–135.923 s · f3980–4077

Current rig · Camera (0.25, 3.40, 6.20) → (0.25, 3.70, 5.40) · Aim (0.35, 3.60, 0.20)

| Time · frame | Performance | Camera direction | Current heading / tilt |
|---|---|---|---|
| **132.650**<br>f3980 | **Cut to Gary framed like Briggs in 01A.** Keep the head still. Use only a small shift of attention to take control of the exchange. | Cut on the smile. Match the framing of the opening speaker, with the core edge where the strap was. | +1.0° / +1.9° |
| **132.700**<br>f3981 | **Look down at him.** Angle the chin toward Briggs. Deliver the command in one breath. | Start the push very slowly. Leave the eyes looking just below the lens. | +1.0° / +1.9° |
| **133.500**<br>f4005 | **Hold after his name.** Finish the name. Suspend the mouth shape briefly before releasing it. | Ease the push to a stop. Leave the pause on Gary instead of inserting a reaction. | +1.0° / +1.3° |
| **133.900**<br>f4017 | **Relax the mouth.** Let the corners of the mouth relax while maintaining eye contact. | Hold the same size through the narration. Avoid a punch-in on the words that follow. | +1.0° / +0.8° |
| **134.740**<br>f4043 | **Return the warning quietly.** Speak the warning with the shoulders still. Let a small change in the eyes carry the irony. | Keep the last words in an unbroken close-up. Leave the caption band clear of the moving core. | +1.1° / -0.6° |
| **135.323**<br>f4060 | **Turn away.** Lead the turn with the head, then shoulder, hip and foot. Carry the core with the palm. | Allow the face to drift off center. Do not pan after it. Hold the gold edge as a visual bridge. | +1.1° / -1.1° |
| **135.873**<br>f4077 | **Finish the step.** Finish the weight transfer and let the jacket settle behind him. | Leave the brightest edge where the capsule seam will appear. Cut on the last open space beside him. | +1.1° / -1.1° |

**Reaction · 135,323 ms** · Gary starts turning away. **+67 ms** Near shoulder follows. **+167 ms** Hips follow. **+267 ms** Core travels with the palm. **+400 ms** Rear foot releases. **+550 ms** Weight settles.

*Continuity and sound* · End the push before the last words. Keep the core attached through the turn. Leave the pause after “die” free of a music hit.

<a id="shot-14d"></a>

#### 14D · The unanswered light

**Empty-room push · the machine answers** · 135.923–138.373 s · f4078–4151

Current rig · Camera (4.40, 4.00, 8.40) → (3.00, 3.00, 5.80) · Aim (0.20, 1.30, 0.00)

| Time · frame | Performance | Camera direction | Current heading / tilt |
|---|---|---|---|
| **135.923**<br>f4078 | **Cut to the empty apartment.** Keep the apartment empty. Retain the tilted lid, bill and window from the earlier visit. | Match the departing glint to the seam. Start from a high three-quarter view, with no roll. | -26.6° / -16.0° |
| **136.023**<br>f4081 | **Cyan ping.** Wake one pin of cyan before illuminating the room. | Start the push on the ping. Center the hinge and keep the room corners dark. | -26.6° / -16.0° |
| **136.500**<br>f4095 | **A thin glow traces the hinge.** Run the light along the hinge in one direction. The lid stays fixed. | Descend as the distance closes. Let the edge of the bed slide past to show physical travel. | -26.5° / -15.9° |
| **136.923**<br>f4108 | **Low hit.** Pulse the seam once. Delay the nearest reflected patch by a frame. | Pass through the fastest part of the move without shaking. Keep the seam a narrow readable line. | -26.3° / -15.7° |
| **137.550**<br>f4127 | **Light reaches the floor.** Spread the cool reflection toward the same patch of floor as the opening puddle. | Slow the push. Let the floor enter the lower third but retain the far rim for depth. | -26.0° / -15.2° |
| **138.200**<br>f4146 | **Settle on the seam.** Hold the hinge still as the light settles to a faint steady glow. | Settle at the final mark. Match the brightness and placement of the opening blue before looping. | -25.8° / -14.8° |
| **138.367**<br>f4151 | **Hold the last frame.** Keep a single clean final image. No extra blink, title or duplicate hold. | Keep f4151 as the last sample. Cut directly to frame zero for the loop check. | -25.8° / -14.8° |

**Reaction · 136,023 ms** · A pin of cyan appears. **+100 ms** Rim picks up the light. **+477 ms** Light runs along the hinge. **+900 ms** Seam pulses. **+934 ms** Floor catches the pulse. **+1527 ms** Reflection opens toward the lens.

*Continuity and sound* · Push from (4.4, 4.0, 8.4) to (3.0, 3.0, 5.8). Keep the lid almost closed. Match the opening puddle’s blue for the loop. No end card.

[Back to shots](#shot-score)

## Reaction timing

The 44 base shots contain 235 timed movement and reaction beats. Each shot has a **Reaction** line. The first number is absolute time in milliseconds. Add each signed delay to that first number, never to the previous delay. For the pack, 3030 + 100 = 3130 ms. At 30 fps the first visible sample is f94. Use the continuous curve for subframe motion, then sample it once at each frame. Do not insert extra frames or stretch the voice to make a tiny delay visible.

Treat each **+N ms** as the instant the named detail becomes readable. Prepare a large turn before that point. Hold a newly visible face for at least three frames when time permits. When two movements first appear on the same frame, separate them by silhouette or carry one into the next shot. During a cut, continue the underlying movement even when the camera looks away.

## Capsule dimensions and construction

[Capsule model](assets/models/game_capsule.glb) · [Gary in the hunter jacket](assets/models/hero_hunter.glb) · [Model source](build_cast_and_props_glb.py)

**Measured at model scale.** Dimensions are local X width × Y height × Z length in Three.js scene units. The project defines no conversion to meters. The foot end is +Z in the proposed sleeping pose. Use the capsule’s local axes for every occupant pose, then rotate the whole assembly into the room.

| Part | Current size | Detail to preserve in close shots |
|---|---|---|
| Closed assembly | 2.420 × 1.820 × 4.900 | The two scuffed side walls set the widest point. The curved corners catch a cool edge but the bottom stays dark against the floor. |
| Steel cradle | 2.400 × 0.720 × 4.900 | Keep both rails level. Put grime under the lip, rub marks on the entry side and a single chipped corner beside the latch. |
| Pad | 1.880 × 0.240 × 4.200 | Surface at Y 0.800. Give the navy fabric a hollow below the shoulders and a seam running toward the feet. Let it recover after Gary leaves. |
| Side walls | Each 0.260 × 0.680 × 4.600 | Center at X ±1.080. Inner faces leave 1.900 across. Two 3.800-long luminous strips narrow the gap to 1.864 at their height. |
| Frame and glass | Frame 2.360 × 0.200 × 4.700. Glass 1.760 × 0.440 × 3.700 | The current frame is a solid slab. Cut a real aperture before filming through it. Keep the cyan rim around the aperture, never across the face. |
| Open assembly | At 1.28 rad, 2.828 × 3.464 × 4.900. At 1.32 rad, 2.851 × 3.478 × 4.900 | Leave space on the hinge side. The glass extends out to X −1.641 at the larger opening. Check clearance again after resizing. |

### Make the sleeper fit

The 05A sleeper at 0.80 scale spans **3.332 × 1.264 × 4.540** with the arms angled out 0.14 rad. In the current pose its bounds run from Y 0.288 to 1.552. The pad surface is at 0.800 and the frame starts at 1.340. The arms overrun the sides, the back sinks into the base and the head end reaches Z −2.520 beyond the shell. The wider 04C arm pose needs about 3.430 across. Changing the camera alone cannot hide this from every angle.

**Proposed rebuild for the seated and sleeping shots.** Keep Gary at the same 0.80 scale from the first sit through the wake-up. Use an outer cradle 4.40 wide × 5.60 long with a 3.80 × 5.00 usable pad, surface Y 0.800. Keep the inner rails at least 3.80 apart including trims. Put the lowest closed underside at Y 2.350. A centered 3.430 × 1.264 × 4.540 sleeper then has about 0.185 on each side, 0.230 at each end and 0.286 above the highest point before breathing and cloth. These are design allowances for a new mesh.

Parent the sleeping rig to the cradle. Begin with local root (0, 1.432, 2.270), X rotation −90°, arms slightly away from the ribs. Match the hand and boot landmarks on the 04C → 05A cut. Rebuild the hinge just inside the new left rail and repeat the sweep test. Preserve a continuous scale through 12A. Restore full standing scale off camera after the cut to 12B. Check the enlarged lid against the window, table and standing Gary every frame of entry and exit.

### Hinge, light and sound

The current pivot is `Capsule_LidPivot` at (−1.120, 1.180, 0). Positive local Z rotation lifts the free edge. The existing glass is rendered at opacity 0.22. Keep a broad, dim window reflection on the top edge. Use one repaired latch, four recessed fasteners and a thumb-polished release tab on the opposite rail. Keep the same missing paint by the latch from alley to final shot.

| Time in ms | Mechanical action and proposed finish | Picture and sound check |
|---|---|---|
| 32,860–34,700 | A thin cyan leak reveals the worn latch. One bead runs along the chipped corner. | Keep the pad dark. Let the reflection move when Gary leans in. See insert C. |
| 35,531–35,881 | Release, then lift through 1.28 rad (73.3°). Ease out during the last 80 ms. | The hand follows the free edge and lets go before the mechanical stop. Spark at 36,081. |
| 36,299–38,426 | Lock the lid. The pad yields under hips, shoulders and head in that order. | Leave a clear gap above both boots. Preserve the same opening into 05A. The current next shot starts at 1.25 rad. |
| 39,576–39,936 | Click at 39,576. Start rotating at 39,756. Open Gary’s eyes at 39,876. End travel at 39,936. | Accelerate the closing edge. Compress the seal for 34 ms after contact, with the rigid frame stopped. Keep the bass transient on contact. |
| 41,349–45,711 | Start the overhead pull. Hide the canopy at 41,699 and the shell at 43,149 behind the growing ink shape. | Mask the disappearing edges first. Black by 44,921. Keep the silence through the first cut back to daylight. |
| 98,161–98,971 | Open to 1.32 rad (75.6°) over 320 ms. Gary begins rising at 98,421, 60 ms before the stop. | Check forehead clearance through those last 60 ms. Delay the sit if the new frame crosses his face. |
| 135,923–138,373 | Leave the lid at 0.10 rad (5.7°). Only the light wakes. | Keep the release tab still. Let the floor reflect the pulse after the hinge, with no second slam. |

## Monster design and performance

[Monster model](assets/models/towering_monster.glb) · [Handheld core](assets/models/monster_core.glb) · [Street set](webgl/sets.js)

**Size and stance.** The unposed model measures **7.700 wide × 10.656 tall × 4.601 deep** including horns. Gary stands 5.675 tall, so the creature is about 1.88 times his height. The skull tops out at 9.325. In the renderer, `resetPose` sets the monster torso to the human Y of 2.00 instead of its authored 3.40. This brings the horns down to 9.256 and the core center from Y 5.65 to 4.25. Restore the authored offset for the next staging test, then reframe the horns and recheck the landing. Treat the punch as a hit on the lower breastplate. A direct core hit would require a different reach or a lowered torso.

| Feature | Build and finish | How to show it |
|---|---|---|
| Torso and spine | 4.80 × 4.10 × 3.10 shell, charcoal #14161E. Three ridges in violet-black #282434. Keep flat central planes and narrow worn bevels. | Run cool backlight over one ridge at a time. Reserve the bright center for the gold core. The edges should remain visible in grayscale. |
| Head | 2.55 × 1.85 × 2.45 skull, two swept horns, four angled eyes. Give one horn a small worn tip for orientation. | Two red-orange pairs should read as separate eyes. Preserve a dark gap between pairs at phone size. Let the head find Briggs before the jaw moves. |
| Jaw | 2.05 × 0.56 × 1.95. Pivot below the skull. Keep the inside nearly black with two pale corner teeth as proposed additions. | Make the jaw the only fast shape in the roar. Open from 0.12 to 0.44 rad. Keep the upper skull still for the last third of the opening. |
| Arms and claws | Each arm 1.50 × 4.20 × 1.65. Three 1.05-long claws per side. Pale worn tips, dark roots. | Offset the arms. One blocks Briggs’s escape while the other hangs back. Let the tips finish an arc two frames after the shoulder slows. |
| Feet | Each 1.85 × 0.56 × 2.30 with ankle centers separated by 2.90. | Plant on either side of a road seam. Maintain a tight contact shadow at each sole. Lift the shadows apart from the feet only after launch. |
| Core | Gold chest mount, 1.12 × 1.12 × 0.72 before its 45° turn. The separate carried crystal measures 0.720 × 1.040 × 0.624. | Treat the wider diamond as a socket. Match a single pale facet across both assets. Darken the empty mount after ejection so a second prize never appears. |

### Monster reaction sequence

| Absolute ms | Motion to key | Where the viewer looks |
|---|---|---|
| 103,380–105,400 | Show one horn shadow, then a foot and a pair of retreating hunters through the window. Keep the full creature hidden. | The foot crosses a painted road line. Repeat that line under the beast in 13A. |
| 106,587–107,487 | Plant both feet at street depth Z −5.80. Dip the head 8° toward Briggs and draw the jaw in before opening. | Keep all four eyes above the car roof. The near claw casts a shadow without touching Briggs. |
| 107,487–108,054 | Open the jaw over 167 ms. Peak the roar at 107,787. Let the chest settle before closing the jaw halfway. | Cut no closer until Briggs’s supporting hand slips. Keep the far horn clear of the gate arch. |
| 108,860–111,694 | Drop the near arm past the car, stopping short of the pavement. At 111,274 Briggs looks past the lens. The beast follows his look 134 ms later. | Move the eye highlights first, then the skull. Shift the core highlight last as the chest turns toward Gary. |
| 111,694–115,705 | Let the monster widen its stance once. Complete the weight transfer before Gary’s final plant at 115,350. | Keep the gap between the arms open. Frame Gary below the chest diamond so his approaching flame stays distinct. |
| 115,705–116,304 | Arrest the jaw and both claws. The flame tightens. No anticipatory backward movement. | Hold the beast’s silhouette through the final silent sample. No roar, rumble or core chime. |
| 116,305–116,520 | At f3490 the fist touches the lower plate. At f3491 rotate the chest back a few degrees while the feet remain down. By f3492 return to color. Release the heels before the toes. | Keep the plant visible until force reaches the legs. Carry forward the last arm and jaw poses instead of snapping to neutral. |
| 116,520–116,885 | Carry the root toward Z −11.40. Fold the arms in just enough to clear the street. End near X rotation −1.44 rad. | Let the upper back strike first. Recompute ground height from the lowest transformed vertices, including the three dorsal spikes. |
| 116,885–117,755 | On landing, break the socket light into a short gold trail. Reveal the smaller crystal on the road, skid it toward Gary and let it stop with one facet up. | Follow the moving highlight within the wide shot. Let the last gravel fall behind it. Match the resting facet in insert F. |
| 117,755–135,923 | Freeze the fallen pose through the reversal. Keep the jaw and both claws identical when the camera changes. | The only remaining movement behind Gary is settling dust. Leave the chest socket dark through the smile. |

**Geometry checks.** Measure in Three.js with `Box3.setFromObject(root, true)` after updating world matrices. Exclude synthetic contact shadows. Check the closed and open capsule separately. For the fall, inspect the rest pose in an independent frame and in a sequence. The current reset omits the jaw, and the current fall resets the arms. Explicitly key both for a consistent result across render workers.

## Six additional scenes

Use these six short scenes in the expanded cut. Each one takes over part of a base shot, then returns to the moving scene at its original time. This creates **56 edited shots** from 44 base shots, with 14 narration chapters and six new visual scenes. Preserve the existing sound bed and subtitles. The new images, character poses and props below are production directions. The current renderer still plays the base shots.

| Insert | Parent | First–last frame | Time in ms, end excluded | Cut back on |
|---|---|---|---|---|
| A · The patched strap | [01C](#shot-01c) | 282–311 | 9,400–10,400 | f312 · Gary’s downward look |
| B · The missing share | [02A](#shot-02a) | 390–425 | 13,000–14,200 | f426 · Gary notices the meal |
| C · The secondhand machine | [04A](#shot-04a) | 1017–1040 | 33,900–34,700 | f1041 · the hovering hand |
| D · Tom’s correction | [09A](#shot-09a) | 2190–2219 | 73,000–74,000 | f2220 · Gary squares up |
| E · The line breaks | [12C](#shot-12c) | 3114–3161 | 103,800–105,400 | f3162 · Gary turns from the window |
| F · The choice in the core | [14B](#shot-14b) | 3801–3827 | 126,700–127,600 | f3828 · Gary starts to bend |

<a id="insert-a"></a>

### A · The patched strap

**What changes.** Gary and Briggs wear the same hunter insignia. Only Gary has had to mend his. A matching design makes “the same as them” readable without a rank label.

**Camera.** Use a 36° vertical field of view, 18° down across Gary’s right shoulder. Put the buckle near (500, 940), his worn badge just above it and the leader’s polished insignia soft in the distance. Travel 0.12 units toward the strap without changing aim.

**9,400 ms** · Start with the brass tongue straining against stretched canvas. **9,567** · The load shifts. Pull two contrasting repair stitches taut. **9,800** · Gary slides a forearm underneath. Let the brass settle against the patch. **10,067** · The leader’s badge catches the gate light once. **10,267** · The moving glint leaves Gary’s badge dull. Match his lowered shoulder on the return. Use a leather creak under the line.

<a id="insert-b"></a>

### B · The missing share

**What changes.** A chipped empty bowl marks a place beside the hunters that nobody leaves for Gary. The later bowl pass in 02A completes this thought.

**Camera.** At tabletop height, aim down 7° along the line of bowls with a 42° lens. Gary is the blue figure beyond the empty space. Keep his face visible through the gap between two forearms. Hold the background fixed while the nearer objects move.

**13,000 ms** · An empty bowl sits beside a squat, dented serving pot. **13,200** · The scarfed hunter hooks its edge with his block hand. **13,467** · He slides it toward the fire. Leave a clean ring in the soot. **13,800** · A rough leather pouch takes its place. **14,067** · Gary stops wiping in the distance. Return to the wide on that held pose. One short ceramic scrape is enough.

<a id="insert-c"></a>

### C · The secondhand machine

**What changes.** A failed repair explains why the capsule looks cheap enough to discard and valuable enough for Gary to keep. Repeat this damage in the final shot.

**Camera.** Use a 32° vertical lens, 25° down, looking along the free edge toward the release tab. Keep the hinge on the far side. Frame the seam at the same diagonal as the upcoming apartment cut.

**33,900 ms** · Rain gathers in an empty screw recess beside a mismatched replacement bolt. **34,033** · A drop runs across a split in the paint. **34,233** · One dim pulse escapes a broken gasket. **34,367** · Gary’s sleeve shades the pulse without touching the tab. **34,567** · The light shows through the loose threads. Return on the hand’s shadow. No activation sound until 04B.

<a id="insert-d"></a>

### D · Tom’s correction

**What changes.** Tom teaches Gary how to plant his feet without speaking. The same weight transfer will power the boulder strike and the punch on the street.

**Camera.** A low 46° two-shot at shin height, tilted down 9°. Put Tom’s boot in the warm left third and Gary’s loose heel in the cooler right third. Keep both soles and the same stone joint visible. Frame a sliver of red hem above Tom’s boot.

**73,000 ms** · Gary’s heel floats over a seam. **73,133** · Tom turns his own boot outward 12°. **73,333** · He settles the heel into grit. **73,533** · Gary mirrors the angle. **73,767** · His heel lands. **73,900** · The robe hem stops. Cut back on the resulting level shoulders. Use a low scrape for Tom and a lighter delayed one for Gary.

<a id="insert-e"></a>

### E · The line breaks

**What changes.** The street gives the beast a measurable size and shows why the hunters abandon Briggs. Save the first full view for 13A.

**Camera.** Start behind a broken road barrier at 0.55 units above the road, with a 58° lens aimed 6° up. Keep the camera outside the runners’ lane. Frame only the lower leg, the car wheel and two escaping hunters. The shadow on the wall can reveal a horn.

**103,800 ms** · Start on the wheel still spinning. **104,000** · A guardrail post bends away from the unseen body. **104,200** · The creature’s foot lands across a white road stripe. **104,267** · The wheel jumps on its axle. **104,467** · A hunter vaults the bent section. **104,700** · His companion starts after him, then looks back. **105,067** · A brass insignia flashes under the car. **105,267** · Dust crosses the lens at the height of the window sill. Carry the siren over the cut.

<a id="insert-f"></a>

### F · The choice in the core

**What changes.** Briggs expects a blow. Gary’s hand shadow passes over the prize and clears Briggs’s face before Gary picks up the crystal.

**Camera.** At the height of the crystal, use a 34° vertical lens tipped down 4°. Put one polished facet on the diagonal used for the patched buckle. Place Briggs beyond the crystal, distinguishable by the bent gold shoulder plate. Keep the real figure visible if the facet reflection is too small.

**126,700 ms** · A grain of gravel drops from Gary’s boot. **126,833** · The low sun throws Gary’s hand shadow across the crystal while he is still standing. **127,033** · Briggs flinches in the gold facet. **127,200** · The shadow opens and clears his face. **127,333** · Let Briggs breathe on “Instead.” **127,500** · The warm reflection returns. Cut back before Gary bends. Leave the object on the ground until contact at 128,130 ms.

## Character and prop finish

### Character design

Keep the square shoulders, single-piece limbs and simple faces consistent across outfits. A close-up earns detail in hair shape, gaze, clothing edges and the way light catches wear. Preserve the broad silhouette in the street wide.

| Character | Recognizable shape and materials | Acting and continuity |
|---|---|---|
| Gary in the hunter jacket | Three uneven locks above the right brow, slate jacket #565C62, dark shirt, brown strap and a pale repair stitch. Use a torn outer hem and a smoother patch where the pack rubs. | His eyes search for permission early. After the return, keep the same hair, tear and patch. The level shoulders and longer eye contact show the change. |
| Gary in the noble robe | Keep the same face proportions. Deep blue #182A4E with a darker inner fold, silver trim and warm cotton wraps. Build a raised overlap at the sash knot and a split lower hem. | Let the sash follow a turn by 67 ms. Keep the sleeves off the palm during the blade catch. The wrap darkens with grit during training and stays worn at the gates. |
| Briggs | Broad gold-edged pauldrons on a navy coat. Polished metal #DAAE3E, dark armor #303644. Match the insignia to Gary’s. Bend the left plate at the street attack. | In 01A move the shoulder before speaking. In 14A move only the eyes first. Keep the dent, asphalt grit and one loosened strap on the same side through the reverse shot. |
| Master Tom | Deep red #8E161A, darker lining, a narrow gold border and a clean white hair silhouette. Use a weighted hem and scuffed training boots. | Communicate through the planted heel, a held look and one nod. Leave the sleeves almost still when Gary punches. Separate his red silhouette from the orange cave with a cool rim. |
| Captain and guards | Give the captain twin steel helmet points and a crimson inset. Guards have shorter squared helms, red bands and small brass plates. Vary buckle wear and stance between guards. | Keep the captain’s brow open to camera in 11D. His broken hilt remains in the same hand. Offset the guards’ strides and favor different lead legs as they flee. |
| Office and cave witnesses | Use the employer’s straight red tie, polished shoes and rigid cuffs. Give the scarfed hunter a soft red knot and patched olive vest. | The employer barely moves after the throw. Let the spectators react in sequence. Keep one still witness at the edge so the whole crowd never moves in unison. |

### Hero props and set dressing

- **Pack and badge.** Give the flap a folded edge, an inset seam, a real strap loop and two uneven repair stitches. Link the buckle to the load-bearing strap. Its loose end swings once at the catch. Use broad canvas weave in the close shot and a mipmapped pattern at distance.
- **Blade and broken hilt.** Carry one short diagonal nick across the surface of the intact blade and the largest fragment. Keep a dull bevel on the back and one sharp specular line on the cutting edge. Hide the intact mesh on the first break frame, preserve the grip and launch all 18 pieces from the same transform.
- **Coins, envelope and phones.** Fold one corner of the envelope and scuff the coin rims. Let the nearest coin spin on edge while the distant ones slide. Angle the two phones differently and use the flash reflected in tile to show which fired.
- **Mirror and warning panel.** Use a tarnished bronze edge with one polished thumb mark. Reflect only the hero and the room visible from the glass. Check handedness against the cuff. Keep warning text on the panel plane, crop distortion at its edge and carry only the red light into the pond.
- **Street.** Reuse the white stripe, bent rail, spinning wheel and brass plate in E, 13A and 14A. Place large debris first, then scatter smaller gravel around impact points. Keep the path from Gary to the monster free of tall clutter. No rubble should return to an earlier position after the strike.

### Approval views

1. Compare a front, profile and rear view of each costume under neutral light. In silhouette, identify Gary by the hair, Briggs by the shoulders and Tom by the robe. Check the shoulder sockets and bottom of each foot while moving.
2. At 1080 × 1920, check the widest sleeping pose against the narrowest rail opening, the brow under the closing lid, both soles in D, the four eyes in 13A, the impact gap on f3489 and the single remaining core in F. Review motion three frames either side of each contact.
3. Downsample to 360 × 640. If the patch, latch, boot demonstration or crystal disappears, increase its contrast or screen size before adding texture. Check a grayscale copy for subject separation and watch once muted to verify every new scene contributes to the story.
4. Compare the last frame before each insert with the first one back. Carry the underlying pose forward for the elapsed time. Match lighting direction, handedness, background damage, subtitle position and ambient sound across both cuts.

## Edit notes

### Fix these mismatches before picture lock

These are changes to make in [the timeline](webgl/scene.js) and [audio builder](build_audio.py). Compare the **audible transient** with the frame of contact. A source recording can have a quiet lead-in.

| Shot | Current timing | Direction for the next edit |
|---|---|---|
| 03A | Coin motion runs 22.170–22.920. Clinks start at 24.648. | Move the first tick to the first tile bounce, about 22.410. Space the next ticks closer as the bounces shorten. |
| 05A | Slam clip starts at 39.776. Lid motion ends at 39.936. | Use the early sound as a latch only. Slip the main transient to the seal. Avoid a second low hit. |
| 09D | Stone splits at 79.108. Crack and bass start at 80.691. | Advance both transients by about 1.583 s and move the bass tail away from the next horn. |
| 11C, 13D | A 75 ms flash can land on different frame counts as timing shifts. | Use exactly two output frames starting at the first sample on or after each impact. Keep contours visible on both. Check the normal-color frame immediately after. |
| 13B–D | The rig sprints under “walked.” The lunge starts when the monster is already moving. | Use measured steps. Move the extension into the last 160 ms of silence. At the cut, match the contact point across both views. Keep the monster planted until contact. Place the whoosh after silence or omit it. |
| 14B | Lift, smile and hum start together at 125.390. “Picked” begins at 128.194 and “smiled” at 131.395. | Separate decision, reach, lift and smile. Start the reach at 127.700. Raise on the verb, follow with hum, then let the smile arrive on the final phrase. |
| 14D | The last caption runs to 135.986. The apartment returns at 135.923. | End the caption fade by the cut. Keep the empty room wordless. |

### Dialogue, silence and typography

Preserve the [voice settings and line breaks](script-timed.json). Use recorded foley with [source credits](assets/sfx/CREDITS.md). Let the early music leave room for footsteps and cloth. Pull it back under the office insult. Bring the heroic theme in only after steel breaks, withdraw it for the return home, then let it return with the punch. Keep the core hum below Gary’s consonants.

| Silent interval in seconds | Length | Picture frames inside it | First frame after |
|---|---:|---|---|
| 44.9606–45.7106 | 750 ms | 1349–1371 | 1372 · golden bed |
| 91.5993–92.2493 | 650 ms | 2748–2767 | 2768 · broken steel |
| 115.7045–116.3045 | 600 ms | 3472–3489 | 3490 · punch |

Use the original `drop_*` segment boundaries for sample-accurate PCM edits at 48 kHz. At this rate 1 ms = 48 samples. End tails before the mute and check the master WAV for zero samples throughout each window. Listen separately to the decoded AAC for smearing at the edges. Target −14 LUFS integrated and ≤ −1.5 dBTP. Listen in mono on a phone before approving the mix.

**Sync check after revision `60ed83f`.** The last “not to die” in the updated SRT ends at 136.804 s. The WebGL phrase in `vo-words.json` ends at 135.986 s, 818 ms earlier. Both extend into the apartment cut at 135.923 s. Check the actual final voice against the word data before trimming this cue. If the voice runs later, move the cut and recalculate 14D instead of cutting off a syllable. Do not shift all captions by 818 ms based on a single endpoint.

Use the 113 current phrases as a starting point. Rebuild the burned-in captions and [SRT](../../export/subtitles/carry-my-bags.srt) together from word timings. Keep narration ivory (#F8FAFC), direct challenges and reversals gold (#FFD858), with a rounded near-black outline (#090B10). Center at (540, 1485). Start at 68 px bold, measure against 912 px width, and split at a thought boundary before going below 44 px. Default fades are 100 ms in and 120 ms out. Shorten them on fast lines so the words stay solid while spoken.

- **Opening** · Split “TRASH CARRY THE BAGS” at the sentence break. Let “TRASH” finish the first command. Start “CARRY THE BAGS” cleanly on the next breath.
- **Briggs** · Separate “HIM TREMBLING” from “GARY… HOW?” so the question reads as his voice. Keep both words of the question together and let the pause live inside it.
- **Gary** · Keep “CARRY MY BAGS, BRIGGS” together. Give “HE SAID” its own neutral beat, then “AND TRY NOT TO DIE” in gold. Never place the captions over the core or add bouncing words during the turn.

### Review before export

1. **Check staging at phone size.** Compare [01–05](qc/gate2-carry-my-bags-1.png), [06–10](qc/gate2-carry-my-bags-2.png) and [11–14](qc/gate2-carry-my-bags-3.png) with new previews. Those sheets are prior references. Confirm the face, hands and direction of movement without sound. Inspect the red warning and fist flame for clipped highlights.
2. **Step through contact.** Inspect 3 frames before and 6 after the pack, lid, shove, boulder, blade and punch. Reject sliding feet, a floating core, an arm crossing a torso, or dust ahead of contact. Check the catch and strike twice at real speed. A clear ray to the focal point alone cannot prove the action reads.
3. **Compare render scales.** Sample hair, blade, rain and core at `--glscale=0.67` (724 × 1286 internal) and `--glscale=1` (1080 × 1920 internal) with [render.mjs](webgl/render.mjs). Prefer native scale for the final if the measured budget permits. Check moving edges at 100% and match scale across shots. The output canvas is 1080 × 1920 at either setting.
4. **Check continuity.** Render each boundary frame independently and again in sequence. Compare cloth, reflections, shadows and particle positions. Play the last seam directly into the opening reflection. The loop should read without a flash, repeated frame or stray syllable.
5. **Verify delivery.** Confirm 4,152 video frames, constant 30 fps, H.264 yuv420p, portrait 1080 × 1920, 48 kHz AAC and the final word intact. Check all three silence windows and subtitle timing after muxing. If the narration changes, regenerate the word data, scene windows and subtitles, then recalculate this score before rendering.
