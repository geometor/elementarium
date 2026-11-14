"""High-resolution Z-buffered 3D CAD studio renderer (assembled & exploded views)."""

from __future__ import annotations

import math
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

from .cad import OPTICAL_CENTER_Z_MM, SolidMesh, build_mark_i_cad_assembly


def _normalize(vx: float, vy: float, vz: float) -> tuple[float, float, float]:
    ln = math.sqrt(vx * vx + vy * vy + vz * vz)
    if ln < 1e-12:
        return (0.0, 0.0, 1.0)
    return (vx / ln, vy / ln, vz / ln)


def _rasterize_triangle_zbuf(
    rgb_buf: np.ndarray,
    z_buf: np.ndarray,
    s0: tuple[float, float, float],
    s1: tuple[float, float, float],
    s2: tuple[float, float, float],
    color_rgb: tuple[float, float, float],
    alpha: float,
    write_depth: bool,
) -> None:
    """Rasterize a single projected triangle into ``(rgb_buf, z_buf)`` with depth test."""
    h, w, _ = rgb_buf.shape
    x0, y0, d0 = s0
    x1, y1, d1 = s1
    x2, y2, d2 = s2

    min_x = max(0, int(math.floor(min(x0, x1, x2))))
    max_x = min(w - 1, int(math.ceil(max(x0, x1, x2))))
    min_y = max(0, int(math.floor(min(y0, y1, y2))))
    max_y = min(h - 1, int(math.ceil(max(y0, y1, y2))))
    if min_x > max_x or min_y > max_y:
        return

    denom = (y1 - y2) * (x0 - x2) + (x2 - x1) * (y0 - y2)
    if abs(denom) < 1e-8:
        return
    inv_d = 1.0 / denom

    xs = np.arange(min_x, max_x + 1, dtype=np.float32) + 0.5
    ys = np.arange(min_y, max_y + 1, dtype=np.float32) + 0.5
    gx, gy = np.meshgrid(xs, ys)

    w0 = ((y1 - y2) * (gx - x2) + (x2 - x1) * (gy - y2)) * inv_d
    w1 = ((y2 - y0) * (gx - x2) + (x0 - x2) * (gy - y2)) * inv_d
    w2 = 1.0 - w0 - w1

    inside = (w0 >= -1e-5) & (w1 >= -1e-5) & (w2 >= -1e-5)
    if not np.any(inside):
        return

    depth = w0 * d0 + w1 * d1 + w2 * d2
    z_slice = z_buf[min_y : max_y + 1, min_x : max_x + 1]
    vis = inside & (depth < z_slice) & (depth > 20.0)
    if not np.any(vis):
        return

    rgb_slice = rgb_buf[min_y : max_y + 1, min_x : max_x + 1]
    col = np.array(color_rgb, dtype=np.float32)

    if write_depth and alpha >= 0.99:
        z_slice[vis] = depth[vis]
        rgb_slice[vis] = col
    else:
        rgb_slice[vis] = rgb_slice[vis] * (1.0 - alpha) + col * alpha


def render_cad_studio_png(
    output_path: Path,
    *,
    explode: float = 0.0,
    yaw_deg: float = 56.0,
    pitch_deg: float = 25.0,
    width: int = 1920,
    height: int = 1080,
) -> Path:
    """Render a 2x-supersampled Z-buffered 3D CAD studio plate of Mark I to PNG.

    Uses a right-handed Z-up spherical camera elevated above the optical bench so
    ``Z0`` (*Plate 0 Keystone*) sits on the front-left and the optical beam propagates
    left-to-right through ``Z4`` (*Ground-Silica Screen*), with per-pixel Z-buffering
    and physical alpha transmittance across all fused-silica elements.

    Args:
        output_path: Destination PNG file path.
        explode: Exploded-view factor ``0.0`` (assembled) to ``1.0`` (exploded kit).
        yaw_deg: Right-handed Z-up turntable azimuth in degrees (``+56`` = front-right).
        pitch_deg: Camera elevation above XY plane in degrees (``+25`` = looking down).
        width: Output image width in pixels.
        height: Output image height in pixels.

    Returns:
        Resolved path to the rendered PNG image.
    """
    ss = 2
    rw, rh = width * ss, height * ss

    # Subtle vertical studio gradient background in float32 [0, 1]
    grad_y = np.linspace(0.032, 0.068, rh, dtype=np.float32)[:, None]
    rgb_buf = np.zeros((rh, rw, 3), dtype=np.float32)
    rgb_buf[:, :, 0] = grad_y * 0.72
    rgb_buf[:, :, 1] = grad_y * 1.05
    rgb_buf[:, :, 2] = grad_y * 1.65
    z_buf = np.full((rh, rw), np.inf, dtype=np.float32)

    # Subtle studio grid lines
    step = 64 * ss
    rgb_buf[::step, :, :] += np.array([0.015, 0.024, 0.042], dtype=np.float32)
    rgb_buf[:, ::step, :] += np.array([0.015, 0.024, 0.042], dtype=np.float32)

    meshes: list[SolidMesh] = build_mark_i_cad_assembly()

    az = math.radians(yaw_deg)
    el = math.radians(pitch_deg)
    # Right-handed Z-up camera basis (r = right, u = up, b = toward camera)
    bx, by, bz = math.cos(el) * math.sin(az), -math.cos(el) * math.cos(az), math.sin(el)
    rx_v, ry_v, rz_v = math.cos(az), math.sin(az), 0.0
    ux_v, uy_v, uz_v = -math.sin(el) * math.sin(az), math.sin(el) * math.cos(az), math.cos(el)

    tgt_x = 0.0
    tgt_y = 66.0
    tgt_z = 44.0 + 24.0 * explode
    cam_dist = 370.0 + 95.0 * explode
    focal = min(rw, rh) * 1.66

    def project_pt(x: float, y: float, z: float) -> tuple[float, float, float]:
        dx, dy, dz = x - tgt_x, y - tgt_y, z - tgt_z
        cx = dx * rx_v + dy * ry_v + dz * rz_v
        cy = dx * ux_v + dy * uy_v + dz * uz_v
        cb = dx * bx + dy * by + dz * bz
        depth = max(30.0, cam_dist - cb)
        s = focal / depth
        return (rw * 0.50 + cx * s, rh * 0.54 - cy * s, depth)

    # Studio 3-point lighting in Z-up world coordinates
    l_key = _normalize(0.55, -0.48, 0.68)
    l_fill = _normalize(-0.62, -0.25, 0.52)
    l_rim = _normalize(-0.20, 0.80, 0.56)

    opaque_tris: list[tuple[tuple[float, float, float], tuple[float, float, float], tuple[float, float, float], tuple[float, float, float]]] = []
    glass_tris: list[tuple[float, tuple[float, float, float], tuple[float, float, float], tuple[float, float, float], tuple[float, float, float], float]] = []
    crease_edges: list[tuple[tuple[float, float, float], tuple[float, float, float], tuple[int, int, int, int]]] = []

    for m in meshes:
        ex, ey, ez = m.explode_offset
        ox, oy, oz = ex * explode, ey * explode, ez * explode
        is_glass = m.opacity < 0.95

        w_verts = [(vx + ox, vy + oy, vz + oz) for vx, vy, vz in m.vertices]
        s_verts = [project_pt(*v) for v in w_verts]

        # Build face normals to detect sharp feature edges for crisp CAD crease lines
        tri_normals: list[tuple[float, float, float]] = []
        edge_adj: dict[tuple[int, int], list[int]] = {}

        for t_idx, (i0, i1, i2) in enumerate(m.triangles):
            p0, p1, p2 = w_verts[i0], w_verts[i1], w_verts[i2]
            s0, s1, s2 = s_verts[i0], s_verts[i1], s_verts[i2]
            ux, uy, uz = p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]
            vx, vy, vz = p2[0] - p0[0], p2[1] - p0[1], p2[2] - p0[2]
            nx, ny, nz = _normalize(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx)
            tri_normals.append((nx, ny, nz))

            for a, b_i in ((i0, i1), (i1, i2), (i2, i0)):
                ek = (min(a, b_i), max(a, b_i))
                edge_adj.setdefault(ek, []).append(t_idx)

            # Screen-space signed area (CCW in world -> negative area in +Y-down screen)
            area2 = (s1[0] - s0[0]) * (s2[1] - s0[1]) - (s1[1] - s0[1]) * (s2[0] - s0[0])
            if not is_glass and area2 >= 0.0:
                continue

            fnx, fny, fnz = (nx, ny, nz) if area2 < 0.0 else (-nx, -ny, -nz)
            ndotl = max(0.0, fnx * l_key[0] + fny * l_key[1] + fnz * l_key[2])
            ndotf = max(0.0, fnx * l_fill[0] + fny * l_fill[1] + fnz * l_fill[2])
            ndotr = max(0.0, fnx * l_rim[0] + fny * l_rim[1] + fnz * l_rim[2])

            # Blinn-Phong half-vector highlight toward camera
            hx, hy, hz = _normalize(l_key[0] + bx, l_key[1] + by, l_key[2] + bz)
            ndoth = max(0.0, fnx * hx + fny * hy + fnz * hz)
            spec = pow(ndoth, 28.0) * (0.52 if is_glass else 0.24)
            shade = 0.26 + 0.60 * ndotl + 0.20 * ndotf + 0.14 * ndotr

            cr = min(1.0, m.color_rgb[0] * shade + spec)
            cg = min(1.0, m.color_rgb[1] * shade + spec)
            cb_col = min(1.0, m.color_rgb[2] * shade + spec)

            if is_glass:
                avg_d = (s0[2] + s1[2] + s2[2]) / 3.0
                # Slightly lighter alpha per face since closed glass solids have front + back faces
                face_alpha = 1.0 - math.sqrt(max(0.05, 1.0 - m.opacity))
                glass_tris.append((avg_d, s0, s1, s2, (cr, cg, cb_col), face_alpha))
            else:
                opaque_tris.append((s0, s1, s2, (cr, cg, cb_col)))

        # Collect sharp CAD feature edges (>25 deg dihedral angle)
        for (va, vb), adj in edge_adj.items():
            is_sharp = len(adj) == 1
            if len(adj) >= 2:
                n0 = tri_normals[adj[0]]
                n1 = tri_normals[adj[1]]
                dot = n0[0] * n1[0] + n0[1] * n1[1] + n0[2] * n1[2]
                is_sharp = dot < 0.90
            if is_sharp:
                col_rgba = (
                    (226, 240, 255, 165)
                    if is_glass
                    else (
                        min(255, int(m.color_rgb[0] * 255) + 65),
                        min(255, int(m.color_rgb[1] * 255) + 72),
                        min(255, int(m.color_rgb[2] * 255) + 82),
                        150,
                    )
                )
                crease_edges.append((s_verts[va], s_verts[vb], col_rgba))

    # Pass 1: Z-buffered opaque mechanical solids
    for s0, s1, s2, col in opaque_tris:
        _rasterize_triangle_zbuf(rgb_buf, z_buf, s0, s1, s2, col, 1.0, write_depth=True)

    # Pass 2: Back-to-front translucent fused-silica optics tested against opaque Z-buffer
    glass_tris.sort(key=lambda item: item[0], reverse=True)
    for _, s0, s1, s2, col, f_alpha in glass_tris:
        _rasterize_triangle_zbuf(rgb_buf, z_buf, s0, s1, s2, col, f_alpha, write_depth=False)

    # Convert Z-buffered float32 canvas to RGBA Pillow image for crisp vector overlays
    img_u8 = np.clip(rgb_buf * 255.0, 0, 255).astype(np.uint8)
    img = Image.fromarray(img_u8, mode="RGB").convert("RGBA")
    overlay = Image.new("RGBA", (rw, rh), (0, 0, 0, 0))
    odraw = ImageDraw.Draw(overlay, "RGBA")

    # Depth-tested CAD crease lines (subdivide into 24 segments for clean hidden-line removal)
    n_sub = 24
    for pa, pb, col_rgba in crease_edges:
        for k in range(n_sub):
            t0 = k / n_sub
            t1 = (k + 1) / n_sub
            tm = 0.5 * (t0 + t1)
            mx = int(round(pa[0] + (pb[0] - pa[0]) * tm))
            my = int(round(pa[1] + (pb[1] - pa[1]) * tm))
            md = pa[2] + (pb[2] - pa[2]) * tm
            if 0 <= mx < rw and 0 <= my < rh and md <= z_buf[my, mx] + 1.1:
                q0 = (pa[0] + (pb[0] - pa[0]) * t0, pa[1] + (pb[1] - pa[1]) * t0)
                q1 = (pa[0] + (pb[0] - pa[0]) * t1, pa[1] + (pb[1] - pa[1]) * t1)
                odraw.line([q0, q1], fill=col_rgba, width=max(1, ss - 1))

    # Assembled optical axis beam & station ticks OR exploded V-groove assembly guides
    if explode < 0.05:
        for seg_y0, seg_y1 in ((-32.0, 0.0), (0.0, 32.361), (32.361, 52.361), (52.361, 84.721), (84.721, 137.082)):
            pa = project_pt(0.0, seg_y0, OPTICAL_CENTER_Z_MM)
            pb = project_pt(0.0, seg_y1, OPTICAL_CENTER_Z_MM)
            mx, my = int(round(0.5 * (pa[0] + pb[0]))), int(round(0.5 * (pa[1] + pb[1])))
            md = 0.5 * (pa[2] + pb[2])
            if 0 <= mx < rw and 0 <= my < rh and md <= z_buf[my, mx] + 3.0:
                odraw.line([(pa[0], pa[1]), (pb[0], pb[1])], fill=(245, 158, 11, 215), width=2 * ss)
    else:
        for m in meshes:
            if m.part_id == "mk1_01_golden_rail":
                continue
            bmin, bmax = m.bounds()
            cy_m = 0.5 * (bmin[1] + bmax[1])
            ex, ey, ez = m.explode_offset
            pa = project_pt(ex * explode, cy_m + ey * explode, bmin[2] + ez * explode)
            pb = project_pt(0.0, cy_m, 24.0)
            odraw.line([(pa[0], pa[1]), (pb[0], pb[1])], fill=(56, 189, 248, 145), width=2 * ss)

    img = Image.alpha_composite(img, overlay)
    final_img = img.resize((width, height), Image.Resampling.LANCZOS).convert("RGB")
    output_path.parent.mkdir(parents=True, exist_ok=True)
    final_img.save(output_path, format="PNG", optimize=True)
    return output_path.resolve()
