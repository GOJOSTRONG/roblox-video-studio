# Director Cut: *The Empty Bus Stop* (Smooth 30 FPS Three.js WebGL)

## 1. Visual World, Color Contrast & Transitions
- **Present-Day Rainy Night Palette (`b01–b02`, `b07–pause3`):**
  - Sky / Exponential Fog: Deep midnight indigo `#0b1526` (`FogExp2`, density `0.022`)
  - Key / Hero Isolation: Single warm amber streetlamp spotlight `#ffb85c` casting a golden pool around the bus shelter bench & Milo
  - Rim / Bounce: Cool moon-steel rim `#6aa8ff` slicing silhouettes against falling rain streaks
- **Memory Flashback Palette (`b03–b06`):**
  - Warm cozy interior tungsten `#ffd296` + pulsing orange coil heater glow `#ff7426` (`PointLight`) + frost-blue window backlight `#5d87bd`
- **Transitions:** `0.35s` smooth fade-dissolve between Present (`b02 → b03`) and Return (`b06 → b07`); smooth spline camera arcs inside every act (zero frantic hard teleports).

## 2. Smooth Three.js Animation & Pause Direction
- **Frame Rate:** Strict continuous **`30 FPS`** (`render.mjs --video --fps=30 --workers=4`). Zero 12 FPS stepped-on-twos jitter.
- **Keyframe Engine (`anim_engine.js`):** All camera positions, lookAt targets, character poses, bus motion, door slides, and ear/tail rotations evaluate smooth `easeInOutSine` / `easeOutQuart` / Catmull-Rom tracks with organic breathing (`2.8s` period) and natural eye blinking (`3.8s` rhythm).
- **3 Synchronized Pauses (Audio + Acting + Captions):**
  1. **`pause1` (`0.75s`):** Doorway close-up. Captions clear. Arthur's hand rests softly on Milo's head as Milo blinks closed into the warm red scarf. Piano holds a tender suspended chord.
  2. **`pause2` (`0.95s`):** Hard digital silence vacuum (`-inf dB` on VO, BGM, and rain). Captions clear. Slow push-in onto Milo's face as both ears smoothly droop and he sets the red scarf gently back down.
  3. **`pause3` (`2.20s`):** Final living stillness hold. Captions clear. Slow crane-up away from Milo curled peacefully on the folded red scarf as amber streetlamp rain bokeh drifts across frame.

## 3. Hero 3D Props Checklist (Zero Flat 2D Billboards)
- Rain-slicked specular asphalt (`asphalt.jpg` + `asphalt_n.jpg`), concrete curb (`concrete.jpg`), wet sidewalk tiles (`tiles.jpg`), glossy puddle discs with animated expanding concentric raindrop ripples.
- Steel-and-glass `ROUTE 14` bus shelter, weathered wood bench (`planks.jpg`), backlit **`ROUTE 14 • 6:00 PM`** timetable lightbox, vintage cast-iron streetlamp + additive volumetric cone.
- Animated beveled 3D **Route 14 City Bus** with glowing yellow headlights, sweeping volumetric road beams, warm interior windows, rolling wheels, and smoothly sliding doors.
- 650 GPU-instanced 3D rain streaks falling deterministically as `f(t)`.
- Cozy apartment flashback set: wooden floor, brick wall (`brick.jpg`), frosted window, glowing coiled space heater, wooden table with open tuna tin, ceramic cat bowl, dry bread plate, steaming mug, keys, and `WARD 4 — 6:00 PM` paper slip.
- Recurring sculpted 3D **Red Knit Scarf** across 3 states (Arthur's neck → wrapped around Milo → bench/mouth-carried).

## 4. Director & YPP Kill-Switches
- [x] Opening visual motion at frame `0` (rain streaks, puddle ripples, smooth camera dolly from reflection to Milo).
- [x] Zero meta/clue/role/debug text (`lint_onscreen_text.py` exit `0`).
- [x] Zero advertiser-unfriendly triggers or template boilerplate (`audit_ypp_compliance.py` exit `0`).
- [x] Container-less karaoke captions safely inside `y = 1440..1540` (`>= 320px` bottom margin) and completely hidden during `pause1`, `pause2`, and `pause3`.
- [x] `-14 LUFS` mastered audio with exact zeroed digital silence across `pause2`.
