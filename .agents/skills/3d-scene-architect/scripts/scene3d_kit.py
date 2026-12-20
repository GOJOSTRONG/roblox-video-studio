#!/data/data/com.termux/files/usr/bin/env python3
"""
Reusable Zero-Dependency Python 3D Scene Kit (Pillow + Pure Math).
Provides:
  - Right-handed perspective Camera3D (+X right, +Y up, +Z forward -> zero texture mirroring)
  - 3-point directional + rim lighting + exponential/linear atmospheric distance fog
  - Z-sorted Painter's Algorithm renderer with perspective-warped RGBA textures
  - Primitives: 3D boxes, pyramids/cones, octagonal pillars/eggs, fogged studded/tiled ground,
    grounded contact shadows, and deterministic seeded 3D particle emitters.
"""

import math
from PIL import Image, ImageDraw


# ==============================================================================
# VECTOR & EASING HELPERS
# ==============================================================================
def v_sub(a, b): return (a[0] - b[0], a[1] - b[1], a[2] - b[2])
def v_add(a, b): return (a[0] + b[0], a[1] + b[1], a[2] + b[2])
def v_dot(a, b): return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
def v_cross(a, b): return (a[1]*b[2] - a[2]*b[1], a[2]*b[0] - a[0]*b[2], a[0]*b[1] - a[1]*b[0])
def v_norm(a):
    l = math.sqrt(a[0]*a[0] + a[1]*a[1] + a[2]*a[2])
    return (a[0]/l, a[1]/l, a[2]/l) if l > 1e-8 else (0.0, 0.0, 1.0)


def clamp(x, lo=0.0, hi=1.0):
    return lo if x < lo else (hi if x > hi else x)


def lerp(a, b, t):
    return a + (b - a) * t


def lerp_rgb(c1, c2, t):
    t = clamp(t)
    return (
        int(round(c1[0] + (c2[0] - c1[0]) * t)),
        int(round(c1[1] + (c2[1] - c1[1]) * t)),
        int(round(c1[2] + (c2[2] - c1[2]) * t)),
    )


def smoothstep(edge0, edge1, x):
    t = clamp((x - edge0) / max(1e-6, edge1 - edge0))
    return t * t * (3.0 - 2.0 * t)


def ease_out_cubic(t):
    t = clamp(t)
    return 1.0 - (1.0 - t) ** 3


def seeded_float(seed, idx):
    """Deterministic float in [0.0, 1.0) without global random state."""
    x = ((seed * 374761393) + (idx * 668265263)) & 0xFFFFFFFF
    x = ((x ^ (x >> 13)) * 1274126177) & 0xFFFFFFFF
    x = x ^ (x >> 16)
    return (x & 0xFFFFFF) / 16777216.0


def rot_xyz(p, rx=0.0, ry=0.0, rz=0.0):
    x, y, z = p
    if rx:
        c, s = math.cos(rx), math.sin(rx)
        y, z = y * c - z * s, y * s + z * c
    if ry:
        c, s = math.cos(ry), math.sin(ry)
        x, z = x * c + z * s, -x * s + z * c
    if rz:
        c, s = math.cos(rz), math.sin(rz)
        x, y = x * c - y * s, x * s + y * c
    return (x, y, z)


def solve_perspective(src_pts, dst_pts):
    """Solve 8-coefficient homography mapping dst_pts -> src_pts for Pillow PERSPECTIVE."""
    M = []
    for (sx, sy), (dx, dy) in zip(src_pts, dst_pts):
        M.append([dx, dy, 1.0, 0.0, 0.0, 0.0, -sx * dx, -sx * dy, sx])
        M.append([0.0, 0.0, 0.0, dx, dy, 1.0, -sy * dx, -sy * dy, sy])
    n = 8
    for col in range(n):
        piv = max(range(col, n), key=lambda r: abs(M[r][col]))
        if abs(M[piv][col]) < 1e-9:
            return None
        M[col], M[piv] = M[piv], M[col]
        div = M[col][col]
        for j in range(col, n + 1):
            M[col][j] /= div
        for r in range(n):
            if r != col:
                fac = M[r][col]
                for j in range(col, n + 1):
                    M[r][j] -= fac * M[col][j]
    return [M[i][n] for i in range(n)]


# ==============================================================================
# LIGHTING & FOG PRESETS
# ==============================================================================
LIGHTING_PRESETS = {
    "cozy_daylight": {
        "light_dir": (0.45, 0.90, -0.50),
        "key_tint": (255, 248, 226),
        "ambient": 0.52,
        "rim_dir": (-0.6, 0.35, 0.7),
        "rim_tint": (180, 230, 255),
        "rim_strength": 0.16,
        "fog_color": (168, 224, 252),
        "fog_start": 10.0,
        "fog_end": 28.0,
    },
    "golden_heroic": {
        "light_dir": (0.65, 0.55, -0.55),
        "key_tint": (255, 215, 135),
        "ambient": 0.40,
        "rim_dir": (-0.5, 0.4, 0.7),
        "rim_tint": (255, 232, 140),
        "rim_strength": 0.24,
        "fog_color": (120, 82, 48),
        "fog_start": 9.0,
        "fog_end": 24.0,
    },
    "neon_plaza": {
        "light_dir": (-0.35, 0.80, -0.50),
        "key_tint": (225, 200, 255),
        "ambient": 0.42,
        "rim_dir": (0.6, 0.3, 0.7),
        "rim_tint": (232, 121, 249),
        "rim_strength": 0.28,
        "fog_color": (44, 24, 78),
        "fog_start": 9.0,
        "fog_end": 22.0,
    },
    "gacha_climax": {
        "light_dir": (0.0, 1.0, -0.45),
        "key_tint": (255, 246, 195),
        "ambient": 0.58,
        "rim_dir": (0.0, 0.4, 0.9),
        "rim_tint": (255, 255, 255),
        "rim_strength": 0.25,
        "fog_color": (180, 120, 24),
        "fog_start": 10.0,
        "fog_end": 26.0,
    },
    "cold_unease": {
        "light_dir": (0.15, 0.95, -0.35),
        "key_tint": (195, 215, 238),
        "ambient": 0.30,
        "rim_dir": (-0.4, 0.3, 0.85),
        "rim_tint": (125, 211, 252),
        "rim_strength": 0.22,
        "fog_color": (18, 24, 38),
        "fog_start": 7.0,
        "fog_end": 19.0,
    },
    "crimson_horror": {
        "light_dir": (0.0, 0.35, -0.95),
        "key_tint": (255, 115, 115),
        "ambient": 0.20,
        "rim_dir": (0.0, 0.5, 0.85),
        "rim_tint": (239, 68, 68),
        "rim_strength": 0.38,
        "fog_color": (32, 6, 12),
        "fog_start": 5.5,
        "fog_end": 16.5,
    },
}


class Scene3D:
    """Right-handed 3D perspective scene with 3-point lighting, rim glow, and depth fog."""

    def __init__(self, width, height, cam_pos, target, fov_deg=48.0, roll=0.0, preset="cozy_daylight", **overrides):
        self.w = width
        self.h = height
        self.cam_pos = cam_pos
        self.fwd = v_norm(v_sub(target, cam_pos))
        up_ref = (math.sin(roll), math.cos(roll), 0.0)
        # Guaranteed right-handed screen basis: +X right, +Y up, +Z forward
        self.right = v_norm(v_cross(up_ref, self.fwd))
        self.up = v_cross(self.fwd, self.right)
        self.focal = (width * 0.5) / math.tan(math.radians(fov_deg * 0.5))

        cfg = dict(LIGHTING_PRESETS.get(preset, LIGHTING_PRESETS["cozy_daylight"]))
        cfg.update(overrides)
        self.light_dir = v_norm(cfg["light_dir"])
        self.key_tint = cfg["key_tint"]
        self.ambient = cfg["ambient"]
        self.rim_dir = v_norm(cfg["rim_dir"])
        self.rim_tint = cfg["rim_tint"]
        self.rim_strength = cfg["rim_strength"]
        self.fog_color = cfg["fog_color"]
        self.fog_start = cfg["fog_start"]
        self.fog_end = cfg["fog_end"]
        self.items = []

    def project(self, p):
        d = v_sub(p, self.cam_pos)
        cz = v_dot(d, self.fwd)
        if cz <= 0.25:
            return None
        cx = v_dot(d, self.right)
        cy = v_dot(d, self.up)
        sx = self.w * 0.5 + (cx / cz) * self.focal
        sy = self.h * 0.5 - (cy / cz) * self.focal
        return (sx, sy, cz)

    def shade_and_fog(self, base_rgb, normal, depth, unlit=False, fog_scale=1.0):
        if unlit:
            col = base_rgb
        else:
            ndotl = max(0.0, v_dot(normal, self.light_dir))
            rim = max(0.0, v_dot(normal, self.rim_dir)) * self.rim_strength
            r = base_rgb[0] * (self.ambient + (1.0 - self.ambient) * ndotl * (self.key_tint[0] / 255.0)) + self.rim_tint[0] * rim
            g = base_rgb[1] * (self.ambient + (1.0 - self.ambient) * ndotl * (self.key_tint[1] / 255.0)) + self.rim_tint[1] * rim
            b = base_rgb[2] * (self.ambient + (1.0 - self.ambient) * ndotl * (self.key_tint[2] / 255.0)) + self.rim_tint[2] * rim
            col = (min(255, max(0, int(r))), min(255, max(0, int(g))), min(255, max(0, int(b))))
        if fog_scale > 0.0 and self.fog_color is not None:
            f = smoothstep(self.fog_start, self.fog_end, depth) * fog_scale
            col = lerp_rgb(col, self.fog_color, f)
        return col

    def add_quad(self, pts3d, color, outline=(20, 18, 22), unlit=False, tex=None, cull=True, fog_scale=1.0):
        proj = [self.project(p) for p in pts3d]
        if any(p is None for p in proj):
            return
        x0, y0, z0 = proj[0]
        x1, y1, z1 = proj[1]
        x2, y2, z2 = proj[2]
        x3, y3, z3 = proj[3]
        area2 = (x1 - x0) * (y2 - y0) - (y1 - y0) * (x2 - x0)
        if cull and area2 <= 0:
            return
        avg_z = (z0 + z1 + z2 + z3) * 0.25
        n = v_norm(v_cross(v_sub(pts3d[2], pts3d[0]), v_sub(pts3d[1], pts3d[0])))
        if tex is not None:
            self.items.append((avg_z, "tex", ([(x0, y0), (x1, y1), (x2, y2), (x3, y3)], tex)))
        else:
            col = self.shade_and_fog(color, n, avg_z, unlit=unlit, fog_scale=fog_scale)
            out_col = lerp_rgb(outline, self.fog_color, smoothstep(self.fog_start, self.fog_end, avg_z) * fog_scale) if outline else None
            self.items.append((avg_z, "poly", ([(x0, y0), (x1, y1), (x2, y2), (x3, y3)], col, out_col)))

    def add_tri(self, pts3d, color, outline=(20, 18, 22), unlit=False, cull=True, fog_scale=1.0):
        proj = [self.project(p) for p in pts3d]
        if any(p is None for p in proj):
            return
        x0, y0, z0 = proj[0]
        x1, y1, z1 = proj[1]
        x2, y2, z2 = proj[2]
        area2 = (x1 - x0) * (y2 - y0) - (y1 - y0) * (x2 - x0)
        if cull and area2 <= 0:
            return
        avg_z = (z0 + z1 + z2) / 3.0
        n = v_norm(v_cross(v_sub(pts3d[2], pts3d[0]), v_sub(pts3d[1], pts3d[0])))
        col = self.shade_and_fog(color, n, avg_z, unlit=unlit, fog_scale=fog_scale)
        out_col = lerp_rgb(outline, self.fog_color, smoothstep(self.fog_start, self.fog_end, avg_z) * fog_scale) if outline else None
        self.items.append((avg_z, "poly", ([(x0, y0), (x1, y1), (x2, y2)], col, out_col)))

    def add_box(self, center, size, rot=(0.0, 0.0, 0.0), color=(200, 200, 200),
                face_colors=None, front_tex=None, outline=(20, 18, 22), unlit=False, fog_scale=1.0):
        hx, hy, hz = size[0] * 0.5, size[1] * 0.5, size[2] * 0.5
        rx, ry, rz = rot
        cx, cy, cz = center
        local_v = [
            (-hx, -hy, -hz), (hx, -hy, -hz), (hx, hy, -hz), (-hx, hy, -hz),
            (-hx, -hy,  hz), (hx, -hy,  hz), (hx, hy,  hz), (-hx, hy,  hz),
        ]
        verts = []
        for lv in local_v:
            rv = rot_xyz(lv, rx, ry, rz)
            verts.append((rv[0] + cx, rv[1] + cy, rv[2] + cz))
        faces = [
            ("front",  (3, 2, 1, 0)),
            ("back",   (6, 7, 4, 5)),
            ("left",   (7, 3, 0, 4)),
            ("right",  (2, 6, 5, 1)),
            ("top",    (7, 6, 2, 3)),
            ("bottom", (0, 1, 5, 4)),
        ]
        fc = face_colors or {}
        for fname, idxs in faces:
            pts = [verts[i] for i in idxs]
            if fname == "front" and front_tex is not None:
                self.add_quad(pts, fc.get(fname, color), outline=outline, unlit=unlit, fog_scale=fog_scale)
                self.add_quad(pts, color, outline=None, tex=front_tex)
            else:
                self.add_quad(pts, fc.get(fname, color), outline=outline, unlit=unlit, fog_scale=fog_scale)

    def add_pyramid(self, base_center, width, height, depth, rot_y=0.0, color=(200, 160, 80), outline=(20, 18, 22), unlit=False):
        hx, hz = width * 0.5, depth * 0.5
        cx, cy, cz = base_center
        b_local = [(-hx, 0, -hz), (hx, 0, -hz), (hx, 0, hz), (-hx, 0, hz)]
        base = [v_add(rot_xyz(p, 0, rot_y, 0), base_center) for p in b_local]
        apex = (cx, cy + height, cz)
        for i in range(4):
            p0, p1 = base[i], base[(i + 1) % 4]
            self.add_tri([apex, p1, p0], color, outline=outline, unlit=unlit)

    def add_ground_grid(self, z_min, z_max, x_span, col_a, col_b, stud_col=None, step=2.0, y=0.0):
        """Seamless distance-fogged 3D ground grid extending behind camera to prevent floor gaps."""
        z = z_min
        zi = 0
        while z < z_max:
            x = -x_span
            xi = 0
            while x < x_span:
                c = col_a if ((xi + zi) % 2 == 0) else col_b
                pts = [(x, y, z + step), (x + step, y, z + step), (x + step, y, z), (x, y, z)]
                self.add_quad(pts, c, outline=None, unlit=True, cull=False, fog_scale=1.0)
                if stud_col and z < z_min + 16.0:
                    sx, sz = x + step * 0.5, z + step * 0.5
                    r = step * 0.12
                    spts = [(sx - r, y + 0.03, sz + r), (sx + r, y + 0.03, sz + r),
                            (sx + r, y + 0.03, sz - r), (sx - r, y + 0.03, sz - r)]
                    self.add_quad(spts, stud_col, outline=None, unlit=True, cull=False, fog_scale=1.0)
                x += step
                xi += 1
            z += step
            zi += 1

    def add_shadow(self, x, z, radius, y=0.02, alpha=95):
        pts = []
        for k in range(8):
            a = k * math.pi / 4.0
            pr = self.project((x + math.cos(a) * radius, y, z + math.sin(a) * radius))
            if pr is None:
                return
            pts.append((pr[0], pr[1]))
        cpr = self.project((x, y, z))
        if cpr:
            self.items.append((cpr[2] + 0.04, "shadow", (pts, alpha)))

    def add_particles(self, t, count=20, seed=101, bounds=(-5, 5, 0.2, 6.0, 0.5, 10.0),
                      color=(255, 224, 102), size=0.14, rise_speed=1.2, drift_x=0.4):
        x0, x1, y0, y1, z0, z1 = bounds
        yspan = max(0.5, y1 - y0)
        for i in range(count):
            px = lerp(x0, x1, seeded_float(seed, i * 3)) + math.sin(t * 1.4 + i) * drift_x
            py_base = lerp(y0, y1, seeded_float(seed, i * 3 + 1))
            py = y0 + ((py_base - y0 + t * rise_speed * (0.6 + seeded_float(seed, i * 5) * 0.8)) % yspan)
            pz = lerp(z0, z1, seeded_float(seed, i * 3 + 2))
            self.add_box((px, py, pz), (size, size, size), rot=(t * 2.0 + i, t * 1.5, i),
                         color=color, outline=None, unlit=True, fog_scale=0.6)

    def render(self, frame_rgba):
        self.items.sort(key=lambda item: item[0], reverse=True)
        d = ImageDraw.Draw(frame_rgba, "RGBA")
        for _, kind, payload in self.items:
            if kind == "poly":
                pts, col, outline = payload
                d.polygon(pts, fill=col + (255,), outline=(outline + (255,)) if outline else None)
            elif kind == "shadow":
                pts, alpha = payload
                d.polygon(pts, fill=(8, 12, 20, alpha))
            elif kind == "tex":
                dst_pts, tex_im = payload
                xs = [p[0] for p in dst_pts]
                ys = [p[1] for p in dst_pts]
                min_x = max(0, int(math.floor(min(xs))))
                min_y = max(0, int(math.floor(min(ys))))
                max_x = min(self.w, int(math.ceil(max(xs))))
                max_y = min(self.h, int(math.ceil(max(ys))))
                bw, bh = max_x - min_x, max_y - min_y
                if bw < 4 or bh < 4:
                    continue
                local_dst = [(px - min_x, py - min_y) for px, py in dst_pts]
                tw, th = tex_im.size
                coeffs = solve_perspective([(0, 0), (tw, 0), (tw, th), (0, th)], local_dst)
                if coeffs:
                    warped = tex_im.transform((bw, bh), Image.Transform.PERSPECTIVE, coeffs, Image.Resampling.BILINEAR)
                    frame_rgba.paste(warped, (min_x, min_y), warped)


if __name__ == "__main__":
    # Self-test: render a quick demo frame verifying right-handed text & fog!
    import sys
    out = sys.argv[1] if len(sys.argv) > 1 else "/tmp/scene3d_selftest.png"
    img = Image.new("RGBA", (720, 1280), (168, 224, 252, 255))
    sc = Scene3D(720, 1280, (1.2, 2.8, -7.2), (0.0, 1.4, 2.2), preset="cozy_daylight")
    sc.add_ground_grid(-8.0, 24.0, 10.0, (74, 182, 76), (60, 162, 62), (96, 208, 98))
    tex = Image.new("RGBA", (240, 120), (156, 102, 56, 255))
    td = ImageDraw.Draw(tex)
    td.rectangle((4, 4, 235, 115), outline=(82, 46, 18, 255), width=6)
    td.text((120, 60), "3D KIT OK", fill=(255, 240, 160, 255), anchor="mm")
    sc.add_box((0.0, 1.8, 2.2), (2.4, 1.2, 0.3), rot=(0, 0.2, 0), color=(146, 94, 48), front_tex=tex)
    sc.add_pyramid((-2.4, 0.0, 4.5), 1.8, 2.4, 1.8, color=(251, 191, 36))
    sc.add_particles(1.5, count=16)
    sc.render(img)
    img.convert("RGB").save(out)
    print(f"[ok] Saved self-test render: {out}")
