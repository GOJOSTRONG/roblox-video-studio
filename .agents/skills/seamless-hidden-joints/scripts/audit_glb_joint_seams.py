#!/usr/bin/env python3
"""
Automated GLB Torso-Split & Joint-Cut Seam Auditor (Zero Dependencies)
====================================================================
Inspects any glTF 2.0 (.glb) character asset and flags structural causes of
visible torso cuts and limb joint cuts:
  1. TORSO_CUT_RIGID_SPLIT : Separate LowerTorso & UpperTorso meshes without a shared glTF skin
  2. LIMB_CUT_RIGID_SPLIT  : Separate UpperArm/Forearm or Thigh/Shin meshes without a shared glTF skin
  3. EXPOSED_JOINT_BALL    : Rigid spherical joint plug meshes (ShCap/ElCap/HipCap/KnCap/SpineJoint)

Usage:
  python3 audit_glb_joint_seams.py assets/characters/gary_v9.glb
  python3 audit_glb_joint_seams.py assets/characters/*.glb --strict
"""
import argparse
import json
import os
import re
import struct
import sys


def load_glb_json(path):
    with open(path, "rb") as f:
        header = f.read(12)
        if len(header) < 12:
            raise ValueError(f"Truncated GLB header: {path}")
        magic, version, _ = struct.unpack("<4sII", header)
        if magic != b"glTF" or version != 2:
            raise ValueError(f"Not a glTF 2.0 GLB: {path}")
        jlen, jtype = struct.unpack("<I4s", f.read(8))
        if jtype != b"JSON":
            raise ValueError(f"Missing JSON chunk: {path}")
        return json.loads(f.read(jlen).decode("utf-8"))


def audit_glb(path):
    gltf = load_glb_json(path)
    nodes = gltf.get("nodes", [])
    skins = gltf.get("skins", [])
    meshes = gltf.get("meshes", [])

    mesh_nodes = [n for n in nodes if "mesh" in n]
    skinned_nodes = [n for n in mesh_nodes if "skin" in n]
    names = [n.get("name", "") for n in mesh_nodes]

    findings = []

    has_lower_torso = any(re.search(r"LowerTorso(Mesh|Geo)?$", nm, re.I) for nm in names)
    has_upper_torso = any(re.search(r"UpperTorso(Mesh|Geo)?$", nm, re.I) for nm in names)
    torso_skinned = any(
        "skin" in n and re.search(r"(Torso|Body|Shirt|Jacket|Cardigan|Tunic)", n.get("name", ""), re.I)
        for n in mesh_nodes
    )

    if has_lower_torso and has_upper_torso and not torso_skinned:
        findings.append((
            "TORSO_CUT_RIGID_SPLIT",
            "Separate rigid LowerTorsoMesh & UpperTorsoMesh without a continuous glTF skin — causes visible horizontal torso cut & UV break! Upgrade to continuous skinned torso OR apply hide_runtime_seams.js (unifyTorsoShell: true).",
        ))

    limb_pairs = [
        ("Arm_L", r"UpperArm_L", r"Forearm_L"),
        ("Arm_R", r"UpperArm_R", r"Forearm_R"),
        ("Leg_L", r"Thigh_L", r"Shin_L"),
        ("Leg_R", r"Thigh_R", r"Shin_R"),
    ]
    rigid_limb_cuts = []
    for label, pat_a, pat_b in limb_pairs:
        na = [n for n in mesh_nodes if re.search(pat_a, n.get("name", ""), re.I)]
        nb = [n for n in mesh_nodes if re.search(pat_b, n.get("name", ""), re.I)]
        if na and nb and not ("skin" in na[0] or "skin" in nb[0]):
            rigid_limb_cuts.append(label)
    if rigid_limb_cuts:
        findings.append((
            "LIMB_CUT_RIGID_SPLIT",
            f"Unskinned rigid two-piece limbs ({', '.join(rigid_limb_cuts)}) — causes visible elbow/knee ring cuts! Upgrade to continuous skinned sleeves/trousers OR apply hide_runtime_seams.js.",
        ))

    joint_caps = [
        n.get("name", "")
        for n in mesh_nodes
        if re.search(r"(ShCap|ElCap|WrCap|HipCap|KnCap|AnkCap|SpineJoint|ShSph|ElSph|KnSph)", n.get("name", ""), re.I)
    ]
    if joint_caps:
        findings.append((
            "EXPOSED_JOINT_BALL",
            f"{len(joint_caps)} rigid joint-ball/bridge meshes ({', '.join(joint_caps[:4])}...) — risks stretched UV balls & black self-shadow seams unless castShadow=false & recessed or replaced by continuous skinning.",
        ))

    return {
        "file": os.path.basename(path),
        "meshes": len(meshes),
        "mesh_nodes": len(mesh_nodes),
        "skins": len(skins),
        "skinned_mesh_nodes": len(skinned_nodes),
        "findings": findings,
    }


def main():
    ap = argparse.ArgumentParser(description="Audit glTF 2.0 character GLBs for torso & joint cuts.")
    ap.add_argument("files", nargs="+", help="One or more .glb character files")
    ap.add_argument("--strict", action="store_true", help="Exit 1 if any unskinned torso/joint cut is found")
    args = ap.parse_args()

    any_issues = False
    for p in args.files:
        res = audit_glb(p)
        status = "SEAMLESS_SKINNED_OK" if not res["findings"] else f"SEAM_RISK ({len(res['findings'])} flags)"
        print(f"[{status}] {res['file']} | skins={res['skins']} | skinned_nodes={res['skinned_mesh_nodes']}/{res['mesh_nodes']}")
        for code, msg in res["findings"]:
            any_issues = True
            print(f"  - {code}: {msg}")

    if args.strict and any_issues:
        sys.exit(1)


if __name__ == "__main__":
    main()
