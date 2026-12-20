# Director Cut: *The Weakest Player In Purrfect Harvest* (45–50s Smooth 30 FPS Action Short)

## 1. 3-Act Color & Lighting Arc
- **Act 1 — The Betrayal (`p01–p02`, Purrfect Harvest Royal Plaza):** Cool twilight slate-indigo (`#1a243b`) over stone cobblestones & royal pillars, highlighting the heavy gleaming **100-Ton Golden Scythe** and stolen Mayor Crown (`#ffd454`).
- **Act 2 — Secret Bamboo Orchard Training (`p03–p05`, Misty Bamboo Orchard):** Emerald-jade orchard mist (`#183834` → sunlit warm bamboo gold) with crisp sunbeams glinting off Gary's **Tiny 1-Coin Starter Trowel** and the splitting training boulder!
- **Silence Drop (`drop`, `0.50s`):** High-contrast spotlight at the open town gates on Gary's calm focused eyes, Sterling's red scarf tied on his wrist, and the tiny starter trowel. Zero BGM, zero captions.
- **Act 3 — Untouchable Comeback (`p06–end_hold`, Royal Plaza Arena):** Electric cyan dodge trails (`#5cf2ff`) + warm golden sunrise triumph (`#ffcf4d`) as Gary effortlessly slips past the Giant Guardian's massive Golden Scythe and flicks the crown cleanly off Briggs!

## 2. True-3D Purrfect Harvest Game Props (`props_3d.js`)
- **Royal Town Plaza:** Cobblestone arena (`cobble.jpg` + `cobble_n.jpg`), stepped royal dais & red-velvet Mayor's Throne, tall fluted stone pillars, iron town archway gates, crown pedestal, and the massive **100-Ton Golden Harvest Scythe** (`100-TON SCYTHE` diegetic pedestal plaque!).
- **Misty Bamboo Orchard:** Mossy grass clearing (`grass.jpg`), 28 tall segmented emerald 3D bamboo stalks swaying gently, suspended swinging **orchard training log** (which Gary Matrix-dodges!), **cracked training boulder** (2 halves that physically split apart with glowing sparks when Gary taps the seam!), and tossed-aside heavy mythic scythe.
- **Hero Game Tools & Combat VFX:**
  - **Tiny 1-Coin Starter Trowel:** Nimble wood-handled miniature steel garden trowel with sparkling cyan weak-spot edge glint + smooth curved dodge ribbons!
  - **Colossal Golden Harvest Scythe:** Heavy curved mythic gold scythe blade carried by the Giant Armored Guardian (`sir_yellow_man_v3.glb` scaled 1.45×) & Briggs!
  - **Glowing Armor Latch & Shockwave Ring:** Faint cyan weak-spot latch on the Giant Guardian's chestplate that flashes & bursts concentric shockwave rings when tapped!
  - **Stolen Mayor Crown (`emperor_crown_v3.glb`):** Physically arcs off Briggs's head onto Gary's head!

## 3. Smooth 30 FPS Animation & YPP Compliance
- Continuous smooth splines (`anim_engine.js`), zero stepped-on-twos stutter, all GLB characters properly scaled (`0.56×` for normal cast, `0.82×` for Giant Guardian — calibrated from our Gate 2 learnings!).
- Container-less bold karaoke captions (`Lilita One`), completely hidden during `drop` (`0.50s`) and `end_hold` (`0.90s`).
- Passes both `lint_onscreen_text.py` and `audit_ypp_compliance.py --strict` with zero warnings.
