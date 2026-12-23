#!/usr/bin/env python3
"""
Build 6 Articulated R15 Character GLBs for 'Carry My Bags — Episode 1: The Real World'
using the v2 gapless tapered limb + 3-joint spring hair + wrapped hand R15 builder!
Verified exact soleMinY == 0.00000 on every rig.
"""
import os
import sys

PROJ_DIR = os.path.dirname(os.path.abspath(__file__))
REPO_ROOT = os.path.abspath(os.path.join(PROJ_DIR, "..", ".."))
SCRIPTS_DIR = os.path.join(REPO_ROOT, "scripts")
if SCRIPTS_DIR not in sys.path:
    sys.path.insert(0, SCRIPTS_DIR)

from build_v4_characters_glb import GLBBuilder
from build_r15_characters_glb import build_r15_fighter, audit_glb_ground_zero

FACES_DIR = os.path.join(REPO_ROOT, "projects", "carry-my-bags", "assets", "textures", "faces")
FACES_EP1 = os.path.join(REPO_ROOT, "projects", "carry-my-bags-ep1", "assets", "textures", "faces")
OUT_DIR = os.path.join(PROJ_DIR, "assets", "models")
os.makedirs(OUT_DIR, exist_ok=True)


def find_face(name):
    for d in (FACES_EP1, FACES_DIR):
        p = os.path.join(d, name)
        if os.path.exists(p):
            return p
    raise FileNotFoundError(f"Face PNG not found: {name}")


def build_all():
    specs = [
        # 1. Gary (Earth) — Golden-blonde layered anime hair + 3-joint spring locks, weathered slate porter coat
        dict(
            file="gary_earth_r15.glb",
            scene="GaryEarth_R15",
            name="GaryEarth",
            skin_255=(244, 210, 184),
            face_path=find_face("hero_tired.png"),
            torso_rgb=(66, 76, 90),
            pelvis_rgb=(42, 48, 58),
            accent_rgb=(126, 82, 46),        # weathered leather strap accent
            emissive_rgb=(56, 189, 248),     # subtle cyan wrist glow accent
            sleeve_rgb=(58, 68, 82),
            bracer_rgb=(44, 52, 64),
            pants_rgb=(38, 44, 54),
            shin_rgb=(46, 52, 62),
            shoe_rgb=(52, 36, 26),
            sole_rgb=(22, 18, 16),
            joint_rgb=(36, 42, 52),
            hair_rgb=(232, 184, 58),         # rich golden-blonde hair
            hair_hi_rgb=(252, 222, 114),     # bright honey-gold highlight locks
            hair_style="blue_layered",
            shoulder_w=0.95,
            limb_bulk=0.93,
            pauldron_rgb=None,
        ),
        # 2. Gary (Murim / Mount Hua Sleep) — Jet-black swept-back hair + gold clasp + high ponytail, navy/crimson robes
        dict(
            file="gary_murim_r15.glb",
            scene="GaryMurim_R15",
            name="GaryMurim",
            skin_255=(244, 210, 184),
            face_path=find_face("hero_closed.png"),
            torso_rgb=(24, 38, 68),          # Mount Hua midnight navy martial robe
            pelvis_rgb=(20, 30, 54),
            accent_rgb=(218, 56, 78),        # Mount Hua plum-crimson trim
            emissive_rgb=(255, 206, 78),     # warm golden Qi thread sheen
            sleeve_rgb=(28, 44, 76),
            bracer_rgb=(188, 48, 68),
            pants_rgb=(22, 30, 48),
            shin_rgb=(34, 46, 72),
            shoe_rgb=(24, 24, 30),
            sole_rgb=(14, 14, 18),
            joint_rgb=(22, 32, 52),
            hair_rgb=(22, 24, 32),           # deep ink-black Murim hair
            hair_hi_rgb=(42, 48, 66),
            hair_style="red_ponytail",
            shoulder_w=0.98,
            limb_bulk=0.95,
            pauldron_rgb=None,
            clasp_rgb=(244, 198, 72),
        ),
        # 3. Briggs (C-Rank Squad Leader) — Broad cocky silhouette, dark armored hunter jacket + gold pauldrons
        dict(
            file="briggs_r15.glb",
            scene="Briggs_R15",
            name="Briggs",
            skin_255=(238, 200, 174),
            face_path=find_face("briggs_sneer.png"),
            torso_rgb=(24, 32, 52),
            pelvis_rgb=(20, 24, 38),
            accent_rgb=(238, 190, 62),
            emissive_rgb=(34, 211, 238),     # electric C-Rank cyan sheen
            sleeve_rgb=(28, 38, 62),
            bracer_rgb=(216, 170, 52),
            pants_rgb=(24, 28, 40),
            shin_rgb=(34, 42, 62),
            shoe_rgb=(22, 24, 30),
            sole_rgb=(14, 14, 18),
            joint_rgb=(24, 30, 44),
            hair_rgb=(54, 38, 30),
            hair_hi_rgb=(82, 58, 44),
            hair_style="blue_layered",
            shoulder_w=1.18,
            limb_bulk=1.08,
            pauldron_rgb=(242, 194, 68),
        ),
        # 4. Hunter Squad Bully — Tactical dark hunter coat + silver-steel armor trim
        dict(
            file="hunter_squad_r15.glb",
            scene="HunterSquad_R15",
            name="HunterSquad",
            skin_255=(234, 196, 170),
            face_path=find_face("bully_mock.png"),
            torso_rgb=(42, 52, 66),
            pelvis_rgb=(30, 36, 46),
            accent_rgb=(162, 178, 198),
            emissive_rgb=(52, 211, 153),
            sleeve_rgb=(48, 58, 72),
            bracer_rgb=(66, 78, 94),
            pants_rgb=(32, 38, 48),
            shin_rgb=(46, 54, 66),
            shoe_rgb=(24, 26, 32),
            sole_rgb=(14, 16, 20),
            joint_rgb=(32, 38, 48),
            hair_rgb=(44, 34, 28),
            hair_hi_rgb=(66, 52, 42),
            hair_style="blue_layered",
            shoulder_w=1.06,
            limb_bulk=1.00,
            pauldron_rgb=(148, 164, 182),
        ),
        # 5. Guild Employer Boss — Crisp charcoal executive suit, bright white collar accent, crimson trim
        dict(
            file="boss_r15.glb",
            scene="GuildBoss_R15",
            name="GuildBoss",
            skin_255=(238, 206, 186),
            face_path=find_face("boss_sneer.png"),
            torso_rgb=(30, 34, 42),
            pelvis_rgb=(24, 28, 36),
            accent_rgb=(210, 38, 54),        # crimson silk tie accent
            emissive_rgb=(239, 68, 68),
            sleeve_rgb=(32, 36, 44),
            bracer_rgb=(235, 240, 248),      # crisp white cuff
            pants_rgb=(26, 30, 38),
            shin_rgb=(26, 30, 38),
            shoe_rgb=(18, 18, 22),
            sole_rgb=(10, 10, 14),
            joint_rgb=(26, 30, 38),
            hair_rgb=(30, 32, 38),
            hair_hi_rgb=(54, 58, 68),
            hair_style="blue_layered",
            shoulder_w=1.12,
            limb_bulk=1.02,
            pauldron_rgb=None,
        ),
        # 6. Master Tom (Mount Hua Grandmaster Silhouette) — Crimson robes, gold pauldrons, silver-white ponytail
        dict(
            file="master_tom_r15.glb",
            scene="MasterTom_R15",
            name="MasterTom",
            skin_255=(232, 198, 174),
            face_path=find_face("master_wise.png"),
            torso_rgb=(162, 26, 38),         # Mount Hua crimson grandmaster robes
            pelvis_rgb=(124, 20, 30),
            accent_rgb=(242, 198, 76),
            emissive_rgb=(255, 196, 64),
            sleeve_rgb=(148, 24, 36),
            bracer_rgb=(230, 182, 62),
            pants_rgb=(52, 22, 28),
            shin_rgb=(88, 22, 32),
            shoe_rgb=(28, 20, 22),
            sole_rgb=(14, 12, 14),
            joint_rgb=(88, 20, 30),
            hair_rgb=(214, 220, 232),        # silver-white sage hair
            hair_hi_rgb=(244, 248, 255),
            hair_style="red_ponytail",
            shoulder_w=1.08,
            limb_bulk=1.00,
            pauldron_rgb=(238, 192, 74),
            clasp_rgb=(244, 198, 74),
        ),
    ]

    for sp in specs:
        fname = sp.pop("file")
        sname = sp.pop("scene")
        gb = GLBBuilder(scene_name=sname)
        build_r15_fighter(gb, **sp)
        audit_glb_ground_zero(gb, sp["name"])
        out_path = os.path.join(OUT_DIR, fname)
        gb.save_glb(out_path)
        print(f"  [SAVED] {out_path} ({os.path.getsize(out_path) / 1024:.1f} KB)")


if __name__ == "__main__":
    build_all()
