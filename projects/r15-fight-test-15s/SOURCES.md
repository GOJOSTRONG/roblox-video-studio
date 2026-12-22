# Audio Sources & Licenses — `r15-fight-test-15s`

Every sound effect saved in `projects/r15-fight-test-15s/assets/sfx/` is **100% Public Domain (CC0 1.0 Universal)** and is actively layered onto exact 60 FPS contact and landing frames via `fight_events.json` and `build_audio.py`. No unused sound files are stored in `assets/sfx/`.

| Local File (`assets/sfx/`) | Layer Role | Original Archive & File | Author | Source URL | License |
|---|---|---|---|---|---|
| `whoosh_fast.ogg` | Fast blade slash, leap takeoff, fall rush | `swishes.zip` → `swishes/swish-6.wav` | artisticdude | https://opengameart.org/content/swishes-sound-pack | [CC0 1.0 Universal](https://creativecommons.org/publicdomain/zero/1.0/) |
| `whoosh_heavy.ogg` | Heavy odachi chop, rising launch, diving cleave | `swishes.zip` → `swishes/swish-4.wav` | artisticdude | https://opengameart.org/content/swishes-sound-pack | [CC0 1.0 Universal](https://creativecommons.org/publicdomain/zero/1.0/) |
| `crack_steel.ogg` | Exact-contact steel-on-steel clash & blade hit | `sword_clash_-_starninjas_0.zip` → `sword_clash.2.ogg` | StarNinjas | https://opengameart.org/content/20-sword-sound-effects-attacks-and-clashes | [CC0 1.0 Universal](https://creativecommons.org/publicdomain/zero/1.0/) |
| `crack_stone.ogg` | Exact-contact arena stone fracture on heavy landings & finisher | `rock_break.ogg` | themightyglider | https://opengameart.org/content/breaking-rock | [CC0 1.0 Universal](https://creativecommons.org/publicdomain/zero/1.0/) |
| `thud_heavy.ogg` | Low-frequency kinetic punch & heavy ground impact thud | `sfx_breaking_and_falling.zip` → `bfh1_hit_02.ogg` | rubberduck | https://opengameart.org/content/75-cc0-breaking-falling-hit-sfx | [CC0 1.0 Universal](https://creativecommons.org/publicdomain/zero/1.0/) |
| `thud_land.ogg` | Tight secondary bounce re-plant & light armor impact thud | `sfx_breaking_and_falling.zip` → `bfh1_hit_06.ogg` | rubberduck | https://opengameart.org/content/75-cc0-breaking-falling-hit-sfx | [CC0 1.0 Universal](https://creativecommons.org/publicdomain/zero/1.0/) |
| `debris_scatter.ogg` | Flying stone rubble & grit scatter after heavy impacts | `sfx_breaking_and_falling.zip` → `bfh1_rock_falling_09.ogg` | rubberduck | https://opengameart.org/content/75-cc0-breaking-falling-hit-sfx | [CC0 1.0 Universal](https://creativecommons.org/publicdomain/zero/1.0/) |

## Processing Notes
- Dead leading silence (`4–28 ms`) was trimmed cleanly during conversion to 48 kHz stereo Ogg Vorbis so every impact transient (`crack_*`, `thud_*`) fires within `< 5 ms` of the exact `1/60 s` visual contact frame defined in `fight_events.json`.
- Only the 7 files listed above are kept in `projects/r15-fight-test-15s/assets/sfx/`.
