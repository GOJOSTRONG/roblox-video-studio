# Director Cut — The Weakest Summoner In Purrfect Harvest (v2 — Physics & Cat Attack Overhaul)

## Physical Ground Rules (Enforced Every Frame)
1. **Zero Telekinesis:** Every prop transfer is physically attached to an actual hand socket (`handSocketR/L`) before release into Newtonian rigid-body ballistic physics (`y = y0 + vy*t - 0.5*g*t^2`, floor bounce restitution, angular velocity).
2. **Grounded Bipedal Locomotion:** Foot stride phase integrates ground travel distance `ds`, lifting the swing leg, bobbing the pelvis, rotating hips/shoulders in opposition, and emitting footstep dust puffs on foot plants.
3. **Articulated Quadruped Cat Combat (`CatFighterRig`):** Shadow Cat, Golden Tabby, and Midnight Tuxedo use real 4-paw gallop cycles, stalk crouches with pinned ears, parabolic pounce leaps pitched along their velocity vector, 3D claw-slash VFX at exact contact, 3-frame hit-stop freeze, and crouched landings with dust bursts.
4. **Sculpted 3D Hair on Chloe:** Replaces the flat cap/barcode bangs of `chloe_v3.glb` with volumetric 3D crown waves, curved side-swept bangs, cheek-framing locks, and physics-swinging high twin-tails + pink star clip.
5. **Common-Sense Staging:** The 100-Ton Golden Titan Bell test pedestal is ONLY in Act 1 (`p01–p02`); Act 3 clears the Royal Plaza combat lane completely so no display signs photobomb the fight.

## Shot List & Physical Beat Map
- **p01 (Act 1 — 100-Ton Titan Bell Fail):** Gary grips the heavy Golden Titan Bell handle with BOTH hands, squats and strains with trembling forearms, slips backward as the bell drops under gravity (`g=26`), slams onto the stone carpet with a heavy bounce, stone dust ring, and camera trauma shake!
- **p02 (Act 1 — Physical Crown Theft):** Briggs physically marches (`grounded stride`) up to the velvet pedestal, grabs Sterling's crown in his right hand (`handSocketR`), lifts it triumphantly, and sets it squarely onto his own head. Chloe (with her new 3D sculpted twin-tails bouncing!) laughs holding her tablet; Giant Guardian Sir Yellow Man stomps forward shaking the camera!
- **p03 (Act 2 — Exile With Shadow Cat):** Gary walks with a heavy, slumped grounded stride across the Misty Bamboo Orchard while tiny 1-coin Shadow Cat trots eagerly on 4 animated paws right beside him, ears perked and tail swaying.
- **p04 (Act 2 — Baker Tom's Lesson):** Baker Tom holds a heavy mythic bell in his right hand, physically tosses it backward on a ballistic gravity parabola (bounces twice onto the grass with dust puffs!), then kneels/points warmly toward tiny Shadow Cat as Gary's eyes light up.
- **p05 (Act 2 — Log Dodge & Cat Boulder Shatter):**
  - *First half:* Orchard training log swings on a true physical pendulum (`θ = θ_max cos(ωt)`). Gary steps, crouches low, and ducks cleanly UNDER the log with real clearance and dust puffs.
  - *Second half:* Gary plants his stance and snaps/points at the training boulder's glowing crack. Shadow Cat crouches low, launches on a parabolic leap pitched along velocity, strikes the crack with glowing cyan claws → **3-frame hit-stop + slash arc + camera shake + 14 ballistic stone chunks flying, bouncing, and scattering across the dojo pad** while Shadow Cat backflips cleanly onto all four paws!
- **drop (0.50s Hard Silence):** Plaza gates open; cool cyan lighting pushes in on Gary's calm focused eyes while Shadow Cat crouches right beside his boot, ears pinned back and violet-cyan aura flaring. Zero captions.
- **p06 (Act 3 — Giant Guardian Charge):** Briggs sits laughing on the throne and points down the clear plaza; towering Sir Yellow Man charges forward with heavy camera-shaking footsteps, winding up his colossal Golden War Mace overhead.
- **p07 (Act 3 — Sidestep + Cat Squad Attack + Weak-Spot Drop!):**
  - Guardian swings his heavy mace straight down with anticipation → **ground slam crater shockwave + flying pebbles + camera shake!**
  - Gary physically springs sideways out of the impact path (zero hits taken!), snaps his fingers → **3D glowing Summoner Circle** erupts around him!
  - **Cats Attack!** Golden Tabby leaps onto the Guardian's mace arm; Midnight Tuxedo dashes between his boots; **Shadow Cat** vaults off a stone pillar on a steep ballistic dive, slashes right across the glowing cyan chest armor latch → **3-frame hit-stop + cyan X-slash + sparks + camera shake!** Sir Yellow Man staggers back off-balance, drops his mace (bounces on stone!), and crashes heavily onto one knee!
- **p08 (Act 3 — Cats Swarm Briggs & Crown Swat Catch):**
  - Panicked Briggs swings wildly twice (full torso wind-up + stumble recoil) while Gary cleanly ducks underneath!
  - Gary snaps → **Golden Tabby & Midnight Tuxedo pounce onto Briggs's shoulders and legs**, sending him stumbling back flailing (Chloe gasps, twin-tails whipping back!).
  - **Shadow Cat** launches in a crisp arc right past Briggs's face, **physically swats Sterling's crown off Briggs's head** → spinning rigid-body crown flies on an exact gravity parabola straight into **Gary's raised right hand** (`handSocketR`)!
- **p09 & end_hold (Act 3 — Zero Hits Crowned Summoner):** Gary smoothly places Sterling's golden crown from his hand onto his own head atop the royal dais as **Shadow Cat, Golden Tabby, and Midnight Tuxedo** perch triumphantly beside him; dizzy Briggs sits crumpled below and Chloe stares wide-eyed. Final `0.90s` silent hold with zero captions.
