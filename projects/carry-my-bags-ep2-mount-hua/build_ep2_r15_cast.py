#!/usr/bin/env python3
"""
Build 4 New Articulated R15 Character GLBs for 'Carry My Bags — Episode 2: Mount Hua'
using the v2 gapless tapered limb + 3-joint spring hair + wrapped hand R15 builder!

Cast built here (paired with Ep 1's reused gary_murim_r15, gary_earth_r15, master_tom_r15):
  1. blade_general_r15.glb     — Towering crimson-iron Blade Sect General (shoulder_w=1.28, horned helm accents, spiked gold-iron pauldrons, crimson-black high ponytail)
  2. mount_hua_elder_r15.glb   — Senior Mount Hua Elder (ivory-gold ceremonial robes, silver hair)
  3. mount_hua_disciple_r15.glb— Mount Hua Sect Defender (crisp white/midnight-navy robes, plum-crimson sash)
  4. blade_soldier_r15.glb     — Blade Sect Invader (gunmetal/crimson lamellar armor, dark pauldrons)

Every GLB is strictly audited for exact ground-zero soles (soleMinY == 0.00000).
"""
import math
import os
import sys

PROJ_DIR = os.path.dirname(os.path.abspath(__file__))
REPO_ROOT = os.path.abspath(os.path.join(PROJ_DIR, "..", ".."))
SCRIPTS_DIR = os.path.join(REPO_ROOT, "scripts")
if SCRIPTS_DIR not in sys.path:
    sys.path.insert(0, SCRIPTS_DIR)

from build_v4_characters_glb import GLBBuilder, make_beveled_box, make_diamond_hair_lock
from build_r15_characters_glb import build_r15_fighter, audit_glb_ground_zero

FACES_EP2 = os.path.join(PROJ_DIR, "assets", "textures", "faces")
FACES_EP1 = os.path.join(REPO_ROOT, "projects", "carry-my-bags-ep1", "assets", "textures", "faces")
OUT_DIR = os.path.join(PROJ_DIR, "assets", "models")
os.makedirs(OUT_DIR, exist_ok=True)


def find_face(name):
    for d in (FACES_EP2, FACES_EP1):
        p = os.path.join(d, name)
        if os.path.exists(p):
            return p
    raise FileNotFoundError(f"Face PNG not found: {name}")


def add_warlord_crown_horns(gb, name):
    """Attach fierce forged iron-crimson horned brow crest to the Blade General's head."""
    head_idx = None
    for idx, n in enumerate(gb.nodes):
        if n.get("name") == f"{name}_Head":
            head_idx = idx
            break
    if head_idx is None:
        return
    m_iron = gb.add_material(f"{name}_HelmIron", (48, 44, 52), roughness=0.30, metallic=0.86)
    m_ruby = gb.add_material(f"{name}_HelmRuby", (245, 48, 52), roughness=0.18, metallic=0.30,
                             emissive255=(245, 48, 52), emissive_scale=1.15)
    crest_root = gb.add_node(f"{name}_WarlordCrest", parent=head_idx, translation=(0.0, 1.24, 0.44))
    band_geo = gb.add_mesh(f"{name}_BrowBand", make_beveled_box(1.42, 0.18, 0.24, bevel=0.04, segs=2), m_iron)
    gb.add_node(f"{name}_BrowBandN", parent=crest_root, mesh_idx=band_geo, translation=(0.0, 0.0, 0.0))
    gem_geo = gb.add_mesh(f"{name}_BrowGem", make_beveled_box(0.18, 0.24, 0.14, bevel=0.04, segs=2), m_ruby)
    gb.add_node(f"{name}_BrowGemN", parent=crest_root, mesh_idx=gem_geo, translation=(0.0, 0.06, 0.10))
    for sgn, tag in ((-1.0, "L"), (1.0, "R")):
        pts = [
            (sgn * 0.48, 0.04, 0.04, 0.90),
            (sgn * 0.84, 0.34, 0.14, 0.72),
            (sgn * 1.02, 0.78, 0.10, 0.46),
            (sgn * 0.88, 1.16, -0.04, 0.14),
        ]
        horn_geo = gb.add_mesh(f"{name}_HornGeo_{tag}", make_diamond_hair_lock(pts, width_scale=0.82, thick_scale=0.72), m_iron)
        gb.add_node(f"{name}_Horn_{tag}", parent=crest_root, mesh_idx=horn_geo)


def build_all():
    specs = [
        # 1. Blade Sect General — Towering crimson-iron warlord, broad shoulders, gold-edged pauldrons, horned crest
        dict(
            file="blade_general_r15.glb",
            scene="BladeGeneral_R15",
            name="BladeGeneral",
            skin_255=(224, 184, 158),
            face_path=find_face("general_arrogant.png"),
            torso_rgb=(54, 24, 28),          # dark lacquered crimson-iron breastplate
            pelvis_rgb=(36, 20, 24),
            accent_rgb=(214, 166, 62),       # forged war-gold trim
            emissive_rgb=(255, 58, 42),      # molten blade-sect crimson glow
            sleeve_rgb=(44, 34, 40),
            bracer_rgb=(66, 56, 64),         # heavy forged vambraces
            pants_rgb=(32, 26, 32),
            shin_rgb=(58, 46, 52),
            shoe_rgb=(30, 24, 26),
            sole_rgb=(16, 14, 16),
            joint_rgb=(38, 28, 34),
            hair_rgb=(26, 18, 22),           # ink-black warlord ponytail
            hair_hi_rgb=(128, 26, 34),       # crimson highlight streaks
            hair_style="red_ponytail",
            shoulder_w=1.28,
            limb_bulk=1.14,
            pauldron_rgb=(146, 32, 38),      # heavy crimson war-pauldrons
            clasp_rgb=(228, 178, 64),
            horns=True,
        ),
        # 2. Mount Hua Senior Elder — Ivory-cream & midnight-navy robes, plum-gold sash, silver-white ponytail
        dict(
            file="mount_hua_elder_r15.glb",
            scene="MountHuaElder_R15",
            name="MountHuaElder",
            skin_255=(236, 204, 180),
            face_path=find_face("elder_sneer.png"),
            torso_rgb=(226, 222, 212),       # ceremonial Mount Hua ivory robes
            pelvis_rgb=(36, 48, 76),         # deep navy lower robe wrap
            accent_rgb=(196, 56, 74),        # plum-blossom crimson lapel trim
            emissive_rgb=(242, 198, 92),     # subtle warm gold badge accent
            sleeve_rgb=(216, 212, 202),
            bracer_rgb=(42, 54, 84),
            pants_rgb=(34, 42, 62),
            shin_rgb=(48, 56, 78),
            shoe_rgb=(34, 28, 28),
            sole_rgb=(18, 16, 16),
            joint_rgb=(52, 62, 86),
            hair_rgb=(216, 222, 232),        # dignified elder silver hair
            hair_hi_rgb=(244, 248, 255),
            hair_style="red_ponytail",
            shoulder_w=1.02,
            limb_bulk=0.96,
            pauldron_rgb=None,
            clasp_rgb=(234, 192, 84),
            horns=False,
        ),
        # 3. Mount Hua Sect Disciple — Crisp white-slate & navy robes, plum sash, jet-black topknot/layered hair
        dict(
            file="mount_hua_disciple_r15.glb",
            scene="MountHuaDisciple_R15",
            name="MountHuaDisciple",
            skin_255=(240, 206, 182),
            face_path=find_face("disciple_mock.png"),
            torso_rgb=(234, 236, 242),       # Mount Hua white sect tunic
            pelvis_rgb=(30, 44, 74),         # navy hakama waist
            accent_rgb=(208, 58, 82),        # plum-crimson belt & trim
            emissive_rgb=(255, 136, 166),    # delicate plum blossom glow
            sleeve_rgb=(224, 228, 236),
            bracer_rgb=(36, 50, 82),
            pants_rgb=(28, 38, 62),
            shin_rgb=(42, 52, 78),
            shoe_rgb=(26, 26, 32),
            sole_rgb=(14, 14, 18),
            joint_rgb=(34, 44, 70),
            hair_rgb=(26, 28, 36),
            hair_hi_rgb=(48, 54, 72),
            hair_style="blue_layered",
            shoulder_w=0.96,
            limb_bulk=0.94,
            pauldron_rgb=None,
            horns=False,
        ),
        # 4. Blade Sect Invader Soldier — Gunmetal iron plates, dark blood-crimson tunic, spiked shoulder guard
        dict(
            file="blade_soldier_r15.glb",
            scene="BladeSoldier_R15",
            name="BladeSoldier",
            skin_255=(228, 190, 166),
            face_path=find_face("soldier_fierce.png"),
            torso_rgb=(46, 48, 56),          # forged dark iron lamellar armor
            pelvis_rgb=(34, 34, 42),
            accent_rgb=(176, 34, 42),        # blood-crimson Blade Sect trim
            emissive_rgb=(236, 66, 46),      # ember accent
            sleeve_rgb=(42, 42, 50),
            bracer_rgb=(64, 62, 70),
            pants_rgb=(30, 30, 36),
            shin_rgb=(54, 52, 60),
            shoe_rgb=(24, 22, 24),
            sole_rgb=(14, 12, 14),
            joint_rgb=(38, 38, 44),
            hair_rgb=(32, 26, 28),
            hair_hi_rgb=(58, 44, 46),
            hair_style="blue_layered",
            shoulder_w=1.08,
            limb_bulk=1.02,
            pauldron_rgb=(88, 34, 38),
            horns=False,
        ),
    ]

    for sp in specs:
        fname = sp.pop("file")
        sname = sp.pop("scene")
        horns = sp.pop("horns")
        gb = GLBBuilder(scene_name=sname)
        build_r15_fighter(gb, **sp)
        if horns:
            add_warlord_crown_horns(gb, sp["name"])
        audit_glb_ground_zero(gb, sp["name"])
        out_path = os.path.join(OUT_DIR, fname)
        gb.save_glb(out_path)
        print(f"  [SAVED] {out_path} ({os.path.getsize(out_path) / 1024:.1f} KB)")


if __name__ == "__main__":
    build_all()
