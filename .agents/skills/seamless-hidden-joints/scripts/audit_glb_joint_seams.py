#!/usr/bin/env python3
"""
Automated GLB Torso-Split & Joint-Cut Seam Auditor (Crisp Blocky Standard)
==========================================================================
Inspects any glTF 2.0 (.glb) character asset and flags:
  1. TORSO_CUT_RIGID_SPLIT : Separate LowerTorsoMesh & UpperTorsoMesh stacked boxes
  2. EXPOSED_JOINT_BALL    : Legacy bulging joint-ball meshes (ShCap/ElCap/KnCap/SpineJoint)
  3. RUBBERY_SKINNED_MESH  : Unintended glTF SkinnedMesh deformation on blocky Roblox cast
  4. MISSING_HIDDEN_HINGE  : Articulated elbow/knee rig lacking recessed HiddenHinge bridges

Usage:
  python3 audit_glb_joint_seams.py assets/characters/*_v10.glb --strict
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
    mesh_nodes = [n for n in nodes if "mesh" in n]
    names = [n.get("name", "") for n in mesh_nodes]
    all_names = [n.get("name", "") for n in nodes]

    findings = []

    if skins:
        findings.append((
            "RUBBERY_SKINNED_MESH",
            f"GLB contains {len(skins)} glTF skin(s) — violates crisp blocky Roblox standard (use 1-piece TorsoSolid + rigid flush-mating blocky limbs with HiddenHinge bridges instead!).",
        ))

    has_lower_torso = any(re.search(r"LowerTorso(Mesh|Geo)?$", nm, re.I) for nm in names)
    has_upper_torso = any(re.search(r"UpperTorso(Mesh|Geo)?$", nm, re.I) for nm in names)
    has_solid_torso = any(re.search(r"TorsoSolid$", nm, re.I) for nm in names)

    if has_lower_torso and has_upper_torso and not has_solid_torso:
        findings.append((
            "TORSO_CUT_RIGID_SPLIT",
            "Separate rigid LowerTorsoMesh & UpperTorsoMesh stacked boxes — causes visible horizontal torso cut & UV break! Replace with 1-piece TorsoSolid (v10) or apply hide_runtime_seams.js.",
        ))

    legacy_balls = [
        nm for nm in names
        if re.search(r"(ShCap|ElCap|WrCap|HipCap|KnCap|AnkCap|SpineJoint|ShSph|ElSph|KnSph)", nm, re.I)
    ]
    if legacy_balls:
        findings.append((
            "EXPOSED_JOINT_BALL",
            f"{len(legacy_balls)} exposed ball-joint meshes ({', '.join(legacy_balls[:4])}...) — replace with recessed axis-aligned HiddenHinge cylinders (castShadow=false)!",
        ))

    has_elbows = any(re.search(r"_Elbow_[LR]$", nm, re.I) for nm in all_names)
    hidden_hinges = [nm for nm in names if re.search(r"HiddenHinge", nm, re.I)]
    if has_elbows and not hidden_hinges:
        findings.append((
            "MISSING_HIDDEN_HINGE",
            "Articulated elbow/knee rig has no recessed HiddenHinge cylinders to close outer bends cleanly.",
        ))

    return {
        "file": os.path.basename(path),
        "mesh_nodes": len(mesh_nodes),
        "solid_torso": has_solid_torso,
        "hidden_hinges": len(hidden_hinges),
        "findings": findings,
    }


def main():
    ap = argparse.ArgumentParser(description="Audit crisp blocky glTF 2.0 character GLBs for torso & joint cuts.")
    ap.add_argument("files", nargs="+", help="One or more .glb character files")
    ap.add_argument("--strict", action="store_true", help="Exit 1 if any torso/joint cut or SkinnedMesh issue is found")
    args = ap.parse_args()

    any_issues = False
    for p in args.files:
        res = audit_glb(p)
        status = "BLOCKY_SEAMLESS_OK" if not res["findings"] else f"SEAM_RISK ({len(res['findings'])} flags)"
        print(
            f"[{status}] {res['file']} | solid_torso={res['solid_torso']} | "
            f"hidden_hinges={res['hidden_hinges']} | mesh_nodes={res['mesh_nodes']}"
        )
        for code, msg in res["findings"]:
            any_issues = True
            print(f"  - {code}: {msg}")

    if args.strict and any_issues:
        sys.exit(1)


if __name__ == "__main__":
    main()
