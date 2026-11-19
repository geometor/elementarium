"""Parametric watertight 3D CAD solid generator (.stl / .obj) for Mark I hardware."""

from __future__ import annotations

from dataclasses import dataclass
import json
import math
from pathlib import Path
import struct

from .bench import DEFAULT_MARK_I_BENCH, MarkIBenchSpec

Vec3 = tuple[float, float, float]
Vec2 = tuple[float, float]
Tri = tuple[int, int, int]

OPTICAL_CENTER_Z_MM: float = 64.0
"""Optical axis elevation Z_opt above bench table datum z = 0.0 mm (40 mm above rail top)."""


def _shoelace_2d(poly: list[Vec2]) -> float:
    """Compute twice the signed area of a 2D polygon in the (X, Z) plane."""
    total = 0.0
    n = len(poly)
    for i in range(n):
        x1, z1 = poly[i]
        x2, z2 = poly[(i + 1) % n]
        total += x1 * z2 - x2 * z1
    return 0.5 * total


def _point_in_tri_2d(pt: Vec2, a: Vec2, b: Vec2, c: Vec2) -> bool:
    """Return True if 2D point ``pt`` lies strictly or on boundary inside CCW triangle ``(a,b,c)``."""

    def cross(u: Vec2, v: Vec2, w: Vec2) -> float:
        return (v[0] - u[0]) * (w[1] - u[1]) - (v[1] - u[1]) * (w[0] - u[0])

    c1 = cross(a, b, pt)
    c2 = cross(b, c, pt)
    c3 = cross(c, a, pt)
    return c1 >= -1e-9 and c2 >= -1e-9 and c3 >= -1e-9


def _earclip_2d(poly: list[Vec2]) -> list[Tri]:
    """Triangulate a simple counter-clockwise 2D polygon via deterministic ear clipping."""
    n = len(poly)
    if n < 3:
        return []
    indices = list(range(n))
    tris: list[Tri] = []
    guard = 0
    while len(indices) > 3 and guard < n * n * 2:
        guard += 1
        m = len(indices)
        ear_found = False
        for idx in range(m):
            i_prev = indices[(idx - 1) % m]
            i_curr = indices[idx]
            i_next = indices[(idx + 1) % m]
            a, b, c = poly[i_prev], poly[i_curr], poly[i_next]
            cross = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
            if cross <= 1e-9:
                continue
            has_inside = False
            for other in indices:
                if other in (i_prev, i_curr, i_next):
                    continue
                if _point_in_tri_2d(poly[other], a, b, c):
                    has_inside = True
                    break
            if not has_inside:
                tris.append((i_prev, i_curr, i_next))
                indices.pop(idx)
                ear_found = True
                break
        if not ear_found:
            break
    if len(indices) == 3:
        tris.append((indices[0], indices[1], indices[2]))
    return tris


@dataclass
class SolidMesh:
    """Watertight 3D triangle mesh in millimeters (X transverse, Y optical axis, Z vertical)."""

    part_id: str
    name: str
    material: str
    color_rgb: tuple[float, float, float]
    opacity: float
    explode_offset: Vec3
    vertices: list[Vec3]
    triangles: list[Tri]
    station_group: str = "rail"
    kinematic_role: str = "static"
    pivot_mm: Vec3 = (0.0, 0.0, OPTICAL_CENTER_Z_MM)

    def bounds(self) -> tuple[Vec3, Vec3]:
        """Return axis-aligned bounding box ``(min_xyz, max_xyz)`` in millimeters."""
        xs = [v[0] for v in self.vertices]
        ys = [v[1] for v in self.vertices]
        zs = [v[2] for v in self.vertices]
        return (min(xs), min(ys), min(zs)), (max(xs), max(ys), max(zs))

    def signed_volume_mm3(self) -> float:
        """Compute exact signed enclosed volume in cubic millimeters."""
        vol6 = 0.0
        for i0, i1, i2 in self.triangles:
            ax, ay, az = self.vertices[i0]
            bx, by, bz = self.vertices[i1]
            cx, cy, cz = self.vertices[i2]
            vol6 += (
                ax * (by * cz - bz * cy)
                - ay * (bx * cz - bz * cx)
                + az * (bx * cy - by * cx)
            )
        return vol6 / 6.0

    def is_watertight(self) -> bool:
        """Verify every directed half-edge ``(u, v)`` has a unique opposite ``(v, u)``."""
        # Weld coincident coordinates within 1e-5 mm for topological edge check
        weld_map: dict[tuple[int, int, int], int] = {}
        remap: list[int] = []
        for vx, vy, vz in self.vertices:
            key = (round(vx * 10000), round(vy * 10000), round(vz * 10000))
            if key not in weld_map:
                weld_map[key] = len(weld_map)
            remap.append(weld_map[key])

        directed_edges: dict[tuple[int, int], int] = {}
        for i0, i1, i2 in self.triangles:
            u0, u1, u2 = remap[i0], remap[i1], remap[i2]
            if u0 == u1 or u1 == u2 or u2 == u0:
                continue
            for a, b in ((u0, u1), (u1, u2), (u2, u0)):
                directed_edges[(a, b)] = directed_edges.get((a, b), 0) + 1

        if not directed_edges:
            return False
        for (a, b), count in directed_edges.items():
            if count != 1 or directed_edges.get((b, a), 0) != 1:
                return False
        return self.signed_volume_mm3() > 0.0

    def to_binary_stl(self) -> bytes:
        """Serialize mesh as standard binary STL bytes (millimeters)."""
        raw_hdr = f"GEOMETOR ELEMENTARIUM {self.part_id} {self.name}".encode(
            "ascii", errors="replace"
        )[:80]
        header = raw_hdr.ljust(80, b"\x00")
        chunks: list[bytes] = [header, struct.pack("<I", len(self.triangles))]
        for i0, i1, i2 in self.triangles:
            p0 = self.vertices[i0]
            p1 = self.vertices[i1]
            p2 = self.vertices[i2]
            ux, uy, uz = p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]
            vx, vy, vz = p2[0] - p0[0], p2[1] - p0[1], p2[2] - p0[2]
            nx = uy * vz - uz * vy
            ny = uz * vx - ux * vz
            nz = ux * vy - uy * vx
            ln = math.sqrt(nx * nx + ny * ny + nz * nz)
            if ln > 1e-12:
                nx, ny, nz = nx / ln, ny / ln, nz / ln
            chunks.append(
                struct.pack(
                    "<12fH",
                    nx,
                    ny,
                    nz,
                    p0[0],
                    p0[1],
                    p0[2],
                    p1[0],
                    p1[1],
                    p1[2],
                    p2[0],
                    p2[1],
                    p2[2],
                    0,
                )
            )
        return b"".join(chunks)


def _extrude_xz_profile(poly_xz: list[Vec2], y0: float, y1: float) -> tuple[list[Vec3], list[Tri]]:
    """Extrude a simple 2D (X, Z) profile from ``y0`` to ``y1`` as a watertight mesh."""
    pts = list(poly_xz)
    if _shoelace_2d(pts) < 0.0:
        pts.reverse()
    n = len(pts)
    verts: list[Vec3] = [(x, y0, z) for x, z in pts] + [(x, y1, z) for x, z in pts]
    cap_tris = _earclip_2d(pts)
    tris: list[Tri] = []
    # Front cap y = y0 (outward normal -Y)
    for i0, i1, i2 in cap_tris:
        tris.append((i0, i1, i2))
    # Back cap y = y1 (outward normal +Y)
    for i0, i1, i2 in cap_tris:
        tris.append((n + i0, n + i2, n + i1))
    # Side walls
    for i in range(n):
        j = (i + 1) % n
        v0_i, v0_j = i, j
        v1_i, v1_j = n + i, n + j
        tris.append((v0_j, v0_i, v1_i))
        tris.append((v0_j, v1_i, v1_j))
    return verts, tris


def _extrude_hollow_ring_xz(
    outer_xz: list[Vec2],
    inner_xz: list[Vec2],
    y0: float,
    y1: float,
) -> tuple[list[Vec3], list[Tri]]:
    """Extrude concentric N-point outer and inner (X, Z) loops into a watertight hollow frame."""
    if len(outer_xz) != len(inner_xz):
        msg = "Outer and inner loops must have equal vertex count"
        raise ValueError(msg)
    out_pts = list(outer_xz)
    in_pts = list(inner_xz)
    if _shoelace_2d(out_pts) < 0.0:
        out_pts.reverse()
    if _shoelace_2d(in_pts) < 0.0:
        in_pts.reverse()

    n = len(out_pts)
    # 4 rings of n vertices: out_y0 (0..n-1), in_y0 (n..2n-1), out_y1 (2n..3n-1), in_y1 (3n..4n-1)
    verts: list[Vec3] = (
        [(x, y0, z) for x, z in out_pts]
        + [(x, y0, z) for x, z in in_pts]
        + [(x, y1, z) for x, z in out_pts]
        + [(x, y1, z) for x, z in in_pts]
    )
    tris: list[Tri] = []
    for i in range(n):
        j = (i + 1) % n
        o0_i, o0_j = i, j
        i0_i, i0_j = n + i, n + j
        o1_i, o1_j = 2 * n + i, 2 * n + j
        i1_i, i1_j = 3 * n + i, 3 * n + j

        # Front annular face at y0 (normal -Y)
        tris.append((o0_i, o0_j, i0_j))
        tris.append((o0_i, i0_j, i0_i))
        # Back annular face at y1 (normal +Y)
        tris.append((o1_i, i1_j, o1_j))
        tris.append((o1_i, i1_i, i1_j))
        # Outer wall (normal outward)
        tris.append((o0_j, o0_i, o1_i))
        tris.append((o0_j, o1_i, o1_j))
        # Inner wall (normal inward toward hole)
        tris.append((i0_i, i0_j, i1_j))
        tris.append((i0_i, i1_j, i1_i))
    return verts, tris


def _merge_submeshes(parts: list[tuple[list[Vec3], list[Tri]]]) -> tuple[list[Vec3], list[Tri]]:
    """Combine disjoint watertight solid components into one multi-shell mesh."""
    all_v: list[Vec3] = []
    all_t: list[Tri] = []
    for v_list, t_list in parts:
        offset = len(all_v)
        all_v.extend(v_list)
        all_t.extend((a + offset, b + offset, c + offset) for a, b, c in t_list)
    return all_v, all_t


def _rotate_translate(
    verts: list[Vec3],
    rx_deg: float = 0.0,
    ry_deg: float = 0.0,
    rz_deg: float = 0.0,
    translate: Vec3 = (0.0, 0.0, 0.0),
) -> list[Vec3]:
    """Apply intrinsic X -> Y -> Z rotation (degrees) followed by translation (mm)."""
    rx = math.radians(rx_deg)
    ry = math.radians(ry_deg)
    rz = math.radians(rz_deg)
    cx, sx = math.cos(rx), math.sin(rx)
    cy, sy = math.cos(ry), math.sin(ry)
    cz, sz = math.cos(rz), math.sin(rz)
    tx, ty, tz = translate
    out: list[Vec3] = []
    for x, y, z in verts:
        # Rotate X
        y1, z1 = y * cx - z * sx, y * sx + z * cx
        # Rotate Y
        x2, z2 = x * cy + z1 * sy, -x * sy + z1 * cy
        # Rotate Z
        x3, y3 = x2 * cz - y1 * sz, x2 * sz + y1 * cz
        out.append((x3 + tx, y3 + ty, z2 + tz))
    return out


def _v_rider_profile_xz(stem_half_w: float, top_z: float) -> list[Vec2]:
    """Build standard male 90-deg kinematic V-rider + pedestal profile in (X, Z).

    Seats into the MK1-01 V-groove (apex at z=14.0 mm, deck at z=24.0 mm) with
    0.20 mm tip clearance and 0.15 mm flank clearance.
    """
    return [
        (0.0, 14.35),
        (9.65, 24.0),
        (15.0, 24.0),
        (15.0, 28.0),
        (stem_half_w, 31.0),
        (stem_half_w, top_z),
        (-stem_half_w, top_z),
        (-stem_half_w, 31.0),
        (-15.0, 28.0),
        (-15.0, 24.0),
        (-9.65, 24.0),
    ]


def _planoconvex_lens_y(
    radius_mm: float,
    y_back: float,
    edge_thick_mm: float,
    curv_radius_mm: float,
    z_center: float,
    n_seg: int = 28,
    n_dome_rings: int = 5,
) -> tuple[list[Vec3], list[Tri]]:
    """Construct a manifold watertight planoconvex lens along +Y centered at (0, *, z_center)."""
    y_edge = y_back + edge_thick_mm
    sag = curv_radius_mm - math.sqrt(curv_radius_mm * curv_radius_mm - radius_mm * radius_mm)
    y_apex = y_edge + sag
    y_sphere_center = y_apex - curv_radius_mm

    verts: list[Vec3] = [(0.0, y_back, z_center)]  # idx 0: rear center

    def add_ring(r: float, y_pos: float) -> int:
        start = len(verts)
        for i in range(n_seg):
            ang = 2.0 * math.pi * i / n_seg
            verts.append((r * math.cos(ang), y_pos, z_center + r * math.sin(ang)))
        return start

    ring_back = add_ring(radius_mm, y_back)
    ring_edge = add_ring(radius_mm, y_edge)

    dome_rings: list[int] = [ring_edge]
    for m in range(1, n_dome_rings + 1):
        frac = 1.0 - (m / (n_dome_rings + 1))
        r_m = radius_mm * frac
        y_m = y_sphere_center + math.sqrt(curv_radius_mm * curv_radius_mm - r_m * r_m)
        dome_rings.append(add_ring(r_m, y_m))

    idx_apex = len(verts)
    verts.append((0.0, y_apex, z_center))

    tris: list[Tri] = []
    # Rear flat disk (outward normal -Y)
    for i in range(n_seg):
        j = (i + 1) % n_seg
        tris.append((0, ring_back + i, ring_back + j))

    # Cylindrical rim + spherical dome quad strips (outward normal +R / +Y)
    strip_rings = [ring_back, *dome_rings]
    for r_idx in range(len(strip_rings) - 1):
        ra = strip_rings[r_idx]
        rb = strip_rings[r_idx + 1]
        for i in range(n_seg):
            j = (i + 1) % n_seg
            tris.append((ra + i, rb + i, rb + j))
            tris.append((ra + i, rb + j, ra + j))

    # Front dome cap around apex (outward normal +Y)
    last_ring = dome_rings[-1]
    for i in range(n_seg):
        j = (i + 1) % n_seg
        tris.append((idx_apex, last_ring + j, last_ring + i))

    return verts, tris


def build_mark_i_cad_assembly(spec: MarkIBenchSpec = DEFAULT_MARK_I_BENCH) -> list[SolidMesh]:
    """Generate the complete 1:1 millimeter watertight 3D CAD assembly for Mark I.

    Coordinate convention (millimeters):
    - ``X``: Transverse horizontal (``-40..+40 mm`` across the rail)
    - ``Y``: Optical propagation axis (``Y0 = 0.000 mm`` through ``Y4 = 137.082 mm``)
    - ``Z``: Vertical height above optical table (rail top ``24 mm``, optical center ``64 mm``)

    Args:
        spec: Mark I geometric specification.

    Returns:
        Ordered list of watertight :class:`SolidMesh` parts (mechanical mounts + quartz optics).
    """
    y0 = 0.0
    y1 = float(spec.collimator_station_mm.evalf())
    y2 = float(spec.reticle_station_mm.evalf())
    y3 = float(spec.analyzer_station_mm.evalf())
    y4 = float(spec.screen_station_mm.evalf())
    z_opt = OPTICAL_CENTER_Z_MM

    meshes: list[SolidMesh] = []

    # 1. MK1-01: Golden Kinematic Optical Rail (180 x 80 x 24 mm, Y = -20 .. +160 mm)
    rail_profile: list[Vec2] = [
        (-40.0, 0.0),
        (40.0, 0.0),
        (40.0, 21.0),
        (37.0, 24.0),
        (10.0, 24.0),
        (0.0, 14.0),
        (-10.0, 24.0),
        (-37.0, 24.0),
        (-40.0, 21.0),
    ]
    rv, rt = _extrude_xz_profile(rail_profile, -20.0, 160.0)
    rail_sub = [(rv, rt)]
    for st_y in (y0, y1, y2, y3, y4):
        nib_prof = [(31.0, 23.5), (36.5, 23.5), (36.5, 25.2), (31.0, 25.2)]
        rail_sub.append(_extrude_xz_profile(nib_prof, st_y - 0.8, st_y + 0.8))
    rv_all, rt_all = _merge_submeshes(rail_sub)
    meshes.append(
        SolidMesh(
            part_id="mk1_01_golden_rail",
            name="MK1-01 Golden Kinematic Optical Rail",
            material="basalt",
            color_rgb=(0.15, 0.19, 0.26),
            opacity=1.0,
            explode_offset=(0.0, 0.0, -32.0),
            vertices=rv_all,
            triangles=rt_all,
            station_group="rail",
            kinematic_role="static",
            pivot_mm=(0.0, 70.0, 12.0),
        )
    )

    # 2. MK1-02: Z0 Entrance Keystone Slide Carrier (at Y0 = 0.000 mm)
    k_ped = _extrude_xz_profile(_v_rider_profile_xz(7.5, z_opt - 27.5), y0 - 6.0, y0 + 6.0)
    k_outer = [(-29.0, z_opt - 28.5), (29.0, z_opt - 28.5), (29.0, z_opt + 28.5), (-29.0, z_opt + 28.5)]
    k_inner = [(-22.0, z_opt - 22.0), (22.0, z_opt - 22.0), (22.0, z_opt + 22.0), (-22.0, z_opt + 22.0)]
    k_frame = _extrude_hollow_ring_xz(k_outer, k_inner, y0 - 3.5, y0 + 3.5)
    kv, kt = _merge_submeshes([k_ped, k_frame])
    meshes.append(
        SolidMesh(
            part_id="mk1_02_keystone_carrier",
            name="MK1-02 Z0 Keystone Reticle Carrier",
            material="anodized",
            color_rgb=(0.24, 0.30, 0.39),
            opacity=1.0,
            explode_offset=(-36.0, -22.0, 18.0),
            vertices=kv,
            triangles=kt,
            station_group="z0",
            kinematic_role="static",
            pivot_mm=(0.0, y0, z_opt),
        )
    )

    # Quartz Plate 0 seated in Z0
    p0_prof = [(-25.0, z_opt - 25.0), (25.0, z_opt - 25.0), (25.0, z_opt + 25.0), (-25.0, z_opt + 25.0)]
    p0v, p0t = _extrude_xz_profile(p0_prof, y0 - 1.0, y0 + 1.0)
    meshes.append(
        SolidMesh(
            part_id="optic_p0_keystone_silica",
            name="Plate 0 — Vesica Keystone (50x50x2 mm SiO2)",
            material="silica",
            color_rgb=(0.96, 0.68, 0.22),
            opacity=0.55,
            explode_offset=(-36.0, -22.0, 68.0),
            vertices=p0v,
            triangles=p0t,
            station_group="z0",
            kinematic_role="static",
            pivot_mm=(0.0, y0, z_opt),
        )
    )

    # 3. MK1-03: Z1 Collimator Singlet Slip-Ring (at Y1 = 32.361 mm)
    l_ped = _extrude_xz_profile(_v_rider_profile_xz(6.0, z_opt - 21.0), y1 - 6.5, y1 + 6.5)
    n_seg = 28
    l_out = [
        (math.cos(2 * math.pi * i / n_seg) * 23.0, z_opt + math.sin(2 * math.pi * i / n_seg) * 23.0)
        for i in range(n_seg)
    ]
    l_in = [
        (math.cos(2 * math.pi * i / n_seg) * 18.2, z_opt + math.sin(2 * math.pi * i / n_seg) * 18.2)
        for i in range(n_seg)
    ]
    l_ring = _extrude_hollow_ring_xz(l_out, l_in, y1 - 4.0, y1 + 4.0)
    lv, lt = _merge_submeshes([l_ped, l_ring])
    meshes.append(
        SolidMesh(
            part_id="mk1_03_collimator_mount",
            name="MK1-03 Z1 Collimator Singlet Slip-Ring",
            material="anodized",
            color_rgb=(0.24, 0.30, 0.39),
            opacity=1.0,
            explode_offset=(36.0, -8.0, 22.0),
            vertices=lv,
            triangles=lt,
            station_group="z1",
            kinematic_role="slide_z1",
            pivot_mm=(0.0, y1, z_opt),
        )
    )

    # Curved Planoconvex Fused-Silica Singlet Lens L1
    l1v, l1t = _planoconvex_lens_y(
        radius_mm=19.05,
        y_back=y1 - 2.0,
        edge_thick_mm=2.2,
        curv_radius_mm=28.0,
        z_center=z_opt,
        n_seg=28,
        n_dome_rings=5,
    )
    meshes.append(
        SolidMesh(
            part_id="optic_l1_singlet_silica",
            name="L1 Planoconvex Fused-Silica Singlet (Dia 38.1 mm)",
            material="silica",
            color_rgb=(0.30, 0.78, 0.98),
            opacity=0.46,
            explode_offset=(36.0, -8.0, 68.0),
            vertices=l1v,
            triangles=l1t,
            station_group="z1",
            kinematic_role="slide_z1",
            pivot_mm=(0.0, y1, z_opt),
        )
    )

    # 4a. MK1-04: Z2 Stationary Stator Saddle & Pedestal (at Y2 = 52.361 mm)
    r_ped = _extrude_xz_profile(_v_rider_profile_xz(9.0, z_opt - 35.0), y2 - 8.0, y2 + 8.0)
    stator_yoke: list[Vec2] = []
    # Lower 210-deg circular cradle (-15 deg to -165 deg via bottom) holding the ZrO2 rotor
    n_arc = 14
    for i in range(n_arc + 1):
        ang = math.radians(-15.0 - 150.0 * i / n_arc)
        stator_yoke.append((math.cos(ang) * 39.0, z_opt + math.sin(ang) * 39.0))
    for i in range(n_arc, -1, -1):
        ang = math.radians(-15.0 - 150.0 * i / n_arc)
        stator_yoke.append((math.cos(ang) * 34.2, z_opt + math.sin(ang) * 34.2))
    r_yoke = _extrude_xz_profile(stator_yoke, y2 - 5.5, y2 + 5.5)
    rv2, rt2 = _merge_submeshes([r_ped, r_yoke])
    meshes.append(
        SolidMesh(
            part_id="mk1_04_rotary_reticle_stage",
            name="MK1-04 Z2 Rotary Stator & ZrO2 Race",
            material="anodized",
            color_rgb=(0.24, 0.29, 0.38),
            opacity=1.0,
            explode_offset=(-38.0, 6.0, 20.0),
            vertices=rv2,
            triangles=rt2,
            station_group="z2",
            kinematic_role="static",
            pivot_mm=(0.0, y2, z_opt),
        )
    )

    # 4b. MK1-04R: Rotatable 16-Facet Phosphor-Bronze Vernier Rotor Ring
    n_knurl = 32
    rot_out: list[Vec2] = []
    rot_in: list[Vec2] = []
    for i in range(n_knurl):
        ang = 2.0 * math.pi * i / n_knurl
        r_knurl = 33.8 if (i % 2 == 0) else 32.4
        rot_out.append((math.cos(ang) * r_knurl, z_opt + math.sin(ang) * r_knurl))
        rot_in.append((math.cos(ang) * 26.8, z_opt + math.sin(ang) * 26.8))
    rot_v, rot_t = _extrude_hollow_ring_xz(rot_out, rot_in, y2 - 4.2, y2 + 4.2)
    meshes.append(
        SolidMesh(
            part_id="mk1_04_zro2_rotor",
            name="MK1-04R Z2 Bronze/ZrO2 Vernier Rotor Ring",
            material="bronze",
            color_rgb=(0.82, 0.60, 0.26),
            opacity=1.0,
            explode_offset=(-38.0, 6.0, 48.0),
            vertices=rot_v,
            triangles=rot_t,
            station_group="z2",
            kinematic_role="spin_z2",
            pivot_mm=(0.0, y2, z_opt),
        )
    )

    # Quartz Reticle Slide seated inside the spinning Z2 Rotor
    p_z2 = _extrude_xz_profile(p0_prof, y2 - 1.0, y2 + 1.0)
    meshes.append(
        SolidMesh(
            part_id="optic_r2_reticle_silica",
            name="R2 Primer/Birefringent Quartz Plate (50x50x2 mm)",
            material="silica",
            color_rgb=(0.32, 0.90, 0.56),
            opacity=0.50,
            explode_offset=(-38.0, 6.0, 82.0),
            vertices=p_z2[0],
            triangles=p_z2[1],
            station_group="z2",
            kinematic_role="spin_z2",
            pivot_mm=(0.0, y2, z_opt),
        )
    )

    # 5. MK1-08: Z3 Dual-Brewster 55.564-deg Open-Top U-Cradle (at Y3 = 84.721 mm)
    b_ped = _extrude_xz_profile(_v_rider_profile_xz(8.0, z_opt - 25.5), y3 - 12.0, y3 + 12.0)
    b_u_profile: list[Vec2] = [
        (-26.0, z_opt - 27.0),
        (26.0, z_opt - 27.0),
        (26.0, z_opt + 18.0),
        (21.0, z_opt + 18.0),
        (21.0, z_opt - 22.0),
        (-21.0, z_opt - 22.0),
        (-21.0, z_opt + 18.0),
        (-26.0, z_opt + 18.0),
    ]
    b_cradle = _extrude_xz_profile(b_u_profile, y3 - 24.5, y3 + 24.5)
    bv, bt = _merge_submeshes([b_ped, b_cradle])
    meshes.append(
        SolidMesh(
            part_id="mk1_08_brewster_cradle",
            name="MK1-08 Z3 Dual-Brewster 55.564-deg Analyzer Cradle",
            material="anodized",
            color_rgb=(0.28, 0.26, 0.42),
            opacity=1.0,
            explode_offset=(38.0, 18.0, 24.0),
            vertices=bv,
            triangles=bt,
            station_group="z3",
            kinematic_role="static",
            pivot_mm=(0.0, y3, z_opt),
        )
    )

    # Inclined Fused-Silica Brewster Flats B3a (Polarizer) & B3b (Rotatable Crossed Analyzer)
    flat_local = _extrude_xz_profile(
        [(-18.0, -19.5), (18.0, -19.5), (18.0, 19.5), (-18.0, 19.5)],
        -1.0,
        1.0,
    )
    tilt_from_vertical = 90.0 - spec.brewster_angle_deg
    b3a_v = _rotate_translate(
        flat_local[0],
        rx_deg=tilt_from_vertical,
        translate=(0.0, y3 - 12.4, z_opt),
    )
    meshes.append(
        SolidMesh(
            part_id="optic_b3a_polarizer_silica",
            name="B3a Brewster Polarizer Flat (55.564 deg SiO2)",
            material="silica",
            color_rgb=(0.68, 0.50, 0.98),
            opacity=0.48,
            explode_offset=(38.0, 8.0, 68.0),
            vertices=b3a_v,
            triangles=list(flat_local[1]),
            station_group="z3",
            kinematic_role="drop_z3",
            pivot_mm=(0.0, y3 - 12.4, z_opt),
        )
    )

    b3b_v = _rotate_translate(
        flat_local[0],
        rx_deg=tilt_from_vertical,
        ry_deg=90.0,
        translate=(0.0, y3 + 12.4, z_opt),
    )
    meshes.append(
        SolidMesh(
            part_id="optic_b3b_analyzer_silica",
            name="B3b Crossed Brewster Analyzer Flat (55.564 deg SiO2)",
            material="silica",
            color_rgb=(0.82, 0.48, 0.96),
            opacity=0.48,
            explode_offset=(38.0, 26.0, 78.0),
            vertices=b3b_v,
            triangles=list(flat_local[1]),
            station_group="z3",
            kinematic_role="twist_b3b",
            pivot_mm=(0.0, y3 + 12.4, z_opt),
        )
    )

    # 6. MK1-10: Z4 Ground-Silica Translucent Screen Holder (at Y4 = 137.082 mm)
    s_ped = _extrude_xz_profile(_v_rider_profile_xz(9.0, z_opt - 39.5), y4 - 7.0, y4 + 7.0)
    s_outer = [(-41.0, z_opt - 40.5), (41.0, z_opt - 40.5), (41.0, z_opt + 40.5), (-41.0, z_opt + 40.5)]
    s_inner = [(-34.0, z_opt - 34.0), (34.0, z_opt - 34.0), (34.0, z_opt + 34.0), (-34.0, z_opt + 34.0)]
    s_frame = _extrude_hollow_ring_xz(s_outer, s_inner, y4 - 3.5, y4 + 3.5)
    sv, st = _merge_submeshes([s_ped, s_frame])
    meshes.append(
        SolidMesh(
            part_id="mk1_10_screen_holder",
            name="MK1-10 Z4 Ground-Silica Screen Frame",
            material="anodized",
            color_rgb=(0.24, 0.30, 0.39),
            opacity=1.0,
            explode_offset=(0.0, 32.0, 20.0),
            vertices=sv,
            triangles=st,
            station_group="z4",
            kinematic_role="static",
            pivot_mm=(0.0, y4, z_opt),
        )
    )

    # 75 x 75 x 2 mm Diamond-Lapped Fused-Silica Screen
    scr_prof = [(-37.5, z_opt - 37.5), (37.5, z_opt - 37.5), (37.5, z_opt + 37.5), (-37.5, z_opt + 37.5)]
    scv, sct = _extrude_xz_profile(scr_prof, y4 - 1.0, y4 + 1.0)
    meshes.append(
        SolidMesh(
            part_id="optic_s4_diffuser_screen",
            name="S4 Diamond-Lapped Fused-Silica Screen (75x75x2 mm)",
            material="screen",
            color_rgb=(0.94, 0.96, 0.99),
            opacity=0.72,
            explode_offset=(0.0, 32.0, 76.0),
            vertices=scv,
            triangles=sct,
            station_group="z4",
            kinematic_role="static",
            pivot_mm=(0.0, y4, z_opt),
        )
    )

    return meshes


def export_cad_package(output_dir: Path) -> dict[str, Path]:
    """Export individual binary ``.stl`` mechanical parts, ``.obj/.mtl`` assembly, and web viewer JS.

    Args:
        output_dir: Target directory (e.g., ``docsrc/_static/fabrication``).

    Returns:
        Mapping of artifact keys to resolved file paths.
    """
    stl_dir = output_dir / "stl"
    stl_dir.mkdir(parents=True, exist_ok=True)
    meshes = build_mark_i_cad_assembly()
    written: dict[str, Path] = {}

    # 1. Binary STL per machinable / printable mechanical part (mk1_*)
    for m in meshes:
        if m.part_id.startswith("mk1_"):
            stl_path = stl_dir / f"{m.part_id}.stl"
            stl_path.write_bytes(m.to_binary_stl())
            written[m.part_id] = stl_path.resolve()

    # 2. Full Wavefront OBJ + MTL multi-material assembly
    mtl_path = output_dir / "mark_i_assembly.mtl"
    obj_path = output_dir / "mark_i_assembly.obj"

    mtl_lines = ["# GEOMETOR Elementarium Mark I Material Library"]
    obj_lines = [
        "# GEOMETOR Elementarium Mark I Full 3D CAD Assembly (units: mm)",
        f"mtllib {mtl_path.name}",
    ]
    v_offset = 1
    for m in meshes:
        r, g, b = m.color_rgb
        mtl_lines.extend(
            [
                f"newmtl {m.part_id}",
                f"Kd {r:.4f} {g:.4f} {b:.4f}",
                "Ks 0.35 0.35 0.35",
                f"d {m.opacity:.3f}",
                "",
            ]
        )
        obj_lines.append(f"o {m.part_id}")
        obj_lines.append(f"usemtl {m.part_id}")
        for vx, vy, vz in m.vertices:
            obj_lines.append(f"v {vx:.4f} {vy:.4f} {vz:.4f}")
        for i0, i1, i2 in m.triangles:
            obj_lines.append(f"f {i0 + v_offset} {i1 + v_offset} {i2 + v_offset}")
        v_offset += len(m.vertices)

    mtl_path.write_text("\n".join(mtl_lines) + "\n", encoding="utf-8")
    obj_path.write_text("\n".join(obj_lines) + "\n", encoding="utf-8")
    written["mtl"] = mtl_path.resolve()
    written["obj"] = obj_path.resolve()

    # 3. Compact JSON/JS mesh bundle for the interactive 3D Component & Studio Viewer
    js_payload = {
        "units": "mm",
        "optical_center_z_mm": OPTICAL_CENTER_Z_MM,
        "parts": [
            {
                "part_id": m.part_id,
                "name": m.name,
                "material": m.material,
                "station_group": m.station_group,
                "kinematic_role": m.kinematic_role,
                "pivot_mm": [round(c, 3) for c in m.pivot_mm],
                "is_mechanical": m.part_id.startswith("mk1_"),
                "stl_file": f"stl/{m.part_id}.stl" if m.part_id.startswith("mk1_") else None,
                "color_rgb": [round(c, 3) for c in m.color_rgb],
                "opacity": m.opacity,
                "volume_cm3": round(m.signed_volume_mm3() / 1000.0, 2),
                "triangles_count": len(m.triangles),
                "bounds_mm": [
                    [round(c, 2) for c in m.bounds()[0]],
                    [round(c, 2) for c in m.bounds()[1]],
                ],
                "explode_offset": list(m.explode_offset),
                "vertices": [[round(x, 3), round(y, 3), round(z, 3)] for x, y, z in m.vertices],
                "triangles": [list(t) for t in m.triangles],
            }
            for m in meshes
        ],
    }
    js_path = output_dir / "mark_i_cad_mesh.js"
    js_path.write_text(
        "/* Auto-generated watertight 3D CAD mesh bundle — DO NOT EDIT */\n"
        f"window.ELEMENTARIUM_CAD_MESH = {json.dumps(js_payload, separators=(',', ':'))};\n",
        encoding="utf-8",
    )
    written["js"] = js_path.resolve()
    return written


class CadMixin:
    """Mixin for Elementarium class providing watertight 3D CAD assembly & STL export."""

    def build_cad_assembly(self) -> list[SolidMesh]:
        """Construct all watertight 3D CAD parts for the Mark I Desktop Prototype."""
        return build_mark_i_cad_assembly(self.bench)  # type: ignore[attr-defined]

    def export_cad_files(self, output_dir: Path) -> dict[str, Path]:
        """Export binary STL parts, Wavefront OBJ/MTL assembly, and interactive CAD JS."""
        return export_cad_package(output_dir)
