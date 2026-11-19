"""Mark I Primer plate catalog, exact geometor.model builders, and SVG/JS exporters."""

from __future__ import annotations

from dataclasses import dataclass
import html
import json
import math
from pathlib import Path
from typing import Callable

import sympy as sp
import sympy.geometry as spg
from geometor.model import (
    Model,
    cross_ratio,
    is_harmonic,
    line_spread,
    quadrance,
    vertex_spread,
)
from geometor.model.algebra import zero_test

from .bench import DEFAULT_MARK_I_BENCH, PHI, build_keystone_plate_model
from .design import MARK_I_BOM
from .optics import brewster_plate_s_reflectance_exact, brewster_s_reflectance_exact
from .tiers import FUSED_SILICA_ND, TIERS, brewster_spread


def _check_zero(expr: sp.Expr) -> None:
    """Raise AssertionError if symbolic expression ``expr`` is non-zero."""
    if not zero_test(sp.sympify(expr)):
        msg = f"Expected exact zero, got {expr}"
        raise AssertionError(msg)


@dataclass(frozen=True)
class PrimerPlate:
    """Metadata for a single zero-context optical plate in the Mark I prototype."""

    plate_id: str
    slug: str
    tier_id: str
    title: str
    substrate: str
    optical_encoding: str
    bootstrap_concept: str


PRIMER_PLATES: tuple[PrimerPlate, ...] = (
    PrimerPlate(
        plate_id="P0",
        slug="plate_0_keystone",
        tier_id="T0",
        title="Vesica Keystone & Rail Proportion Gauge",
        substrate="50 mm x 50 mm fused silica / precision aperture mask",
        optical_encoding="Pinholes A, B, C, D, M, PhiInv, Phi + micro-slit locus",
        bootstrap_concept=(
            "Unit chord 1, equilateral spread 3/4, right angle spread 1, "
            "golden section phi, and two-stage beam collimation spacing."
        ),
    ),
    PrimerPlate(
        plate_id="P1",
        slug="plate_1_harmonic",
        tier_id="T1",
        title="Collimation & Harmonic Cross-Ratio Lock",
        substrate="50 mm x 50 mm chrome-on-quartz reticle",
        optical_encoding="Complete quadrangle harmonic conjugate (A,B;C,D) = -1 + Vernier rings",
        bootstrap_concept=(
            "Confirms paraxial focus at station u * phi^2 and establishes "
            "projective incidence, collinearity, and harmonic invariance."
        ),
    ),
    PrimerPlate(
        plate_id="P2",
        slug="plate_2_quadrance",
        tier_id="T1",
        title="Quadrance, Spread & Deductive Implication",
        substrate="50 mm x 50 mm chrome-on-quartz reticle",
        optical_encoding="Orthogonal (3,4,5) triangle + altitude quadrance partition (9:16:25)",
        bootstrap_concept=(
            "Defines Given -> Construct -> Invariant visual syntax, natural integers "
            "1..5, rational ratios, and orthogonal quadrance addition Q1 + Q2 = Q3."
        ),
    ),
    PrimerPlate(
        plate_id="P3",
        slug="plate_3_brewster",
        tier_id="T1",
        title="The Brewster Polarization Key",
        substrate="50 mm x 50 mm chrome-on-quartz reticle",
        optical_encoding="Orthogonal reflected/refracted ray construction at spread s_B",
        bootstrap_concept=(
            "Shows reflected and refracted rays forming a strict 90-deg angle (spread 1) "
            "at 55.564 deg in SiO2, instructing crossed-glass polarization setup."
        ),
    ),
    PrimerPlate(
        plate_id="P4",
        slug="plate_4_birefringent",
        tier_id="T2",
        title="Dual-Azimuth Birefringent Canon",
        substrate="50 mm x 50 mm patterned form-birefringent waveplate in SiO2",
        optical_encoding="Ch-A (psi=45 deg, 280 nm): Pentagram; Ch-B (psi=0 deg, 560 nm): Shells",
        bootstrap_concept=(
            "100% transparent in unpolarized light; crossed Brewster analyzers reveal "
            "azimuth-multiplexed pentagram symmetry and harmonic shell ratios."
        ),
    ),
    PrimerPlate(
        plate_id="P5",
        slug="plate_5_dag_seed",
        tier_id="T3",
        title="Hexagonal DAG Seed & 49-Bit Fiduciary Matrix",
        substrate="50 mm x 50 mm dual-layer Vernier reticle + fiduciary frame",
        optical_encoding="7-node Euclidean DAG (I.1..I.47) + 7x7 radial adjacency ring",
        bootstrap_concept=(
            "Correlates visual directed graph edges 1:1 with a 49-bit perimeter ring, "
            "bootstrapping binary matrix serialization for optical sensors and machines."
        ),
    ),
)

# 7-Node Constructive Euclidean Seed DAG encoded on Plate 5
DAG_NODES: tuple[tuple[int, str, str], ...] = (
    (0, "I.1", "Equilateral Triangle & Vesica Locus"),
    (1, "I.2", "Transfer of Equal Segment"),
    (2, "I.3", "Subtraction of Greater/Lesser Segment"),
    (3, "I.9", "Rectilinear Angle Bisection"),
    (4, "I.10", "Bisection of Finite Segment"),
    (5, "I.11", "Orthogonal Line Erection"),
    (6, "I.47", "Orthogonal Quadrance Theorem"),
)

DAG_EDGES: tuple[tuple[int, int], ...] = (
    (0, 1),
    (1, 2),
    (0, 3),
    (2, 3),
    (0, 4),
    (3, 4),
    (0, 5),
    (2, 5),
    (4, 5),
    (0, 6),
    (5, 6),
)


def build_p1_harmonic_model() -> Model:
    """Build exact float-free Plate 1: Complete Quadrangle & Harmonic Focus Lock."""
    m = Model("plate_1_harmonic", auto_intersect=False, enable_logging=False)
    a = m.set_point(-sp.Rational(1, 2), 0, classes=["given", "aperture"], ID="A")
    c = m.set_point(0, 0, classes=["given", "aperture"], ID="C")
    b = m.set_point(sp.Rational(1, 4), 0, classes=["given", "aperture"], ID="B")
    p = m.set_point(0, 1, classes=["given"], ID="P")
    q = m.set_point(0, sp.Rational(1, 2), classes=["given"], ID="Q")

    axis = m.construct_line(a, b, classes=["axis"], ID="[ A B ]")
    vert = m.construct_line(c, p, classes=["bisector"], ID="[ C P ]")

    l_ap = m.construct_line(a, p, classes=["quadrangle"], ID="[ A P ]")
    l_bq = m.construct_line(b, q, classes=["quadrangle"], ID="[ B Q ]")
    u = m.intersect(l_ap, l_bq, classes=["keystone"], ID="U")

    l_aq = m.construct_line(a, q, classes=["quadrangle"], ID="[ A Q ]")
    l_bp = m.construct_line(b, p, classes=["quadrangle"], ID="[ B P ]")
    v = m.intersect(l_aq, l_bp, classes=["keystone"], ID="V")

    l_uv = m.construct_line(u, v, classes=["golden"], ID="[ U V ]")
    d = m.intersect(axis, l_uv, classes=["golden_stop"], ID="D")

    # Concentric paraxial focus verification rings around C(0,0)
    m.construct_circle(c, b, classes=["vesica"], ID="( C B )")
    m.construct_circle(c, q, classes=["vesica"], ID="( C Q )")
    m.construct_circle(c, d, classes=["golden"], ID="( C D )")

    _check_zero(line_spread(axis, vert) - 1)
    _check_zero(d.x - 1)
    _check_zero(cross_ratio(a, b, c, d) + 1)
    if not is_harmonic(a, b, c, d):
        raise AssertionError("Plate 1 range (A, B; C, D) must be harmonic")
    return m


def build_p2_quadrance_model() -> Model:
    """Build exact float-free Plate 2: (3, 4, 5) Orthogonal Quadrance & Altitude Partition."""
    m = Model("plate_2_quadrance", auto_intersect=False, enable_logging=False)
    o_pt = m.set_point(-sp.Rational(2, 5), -sp.Rational(2, 5), classes=["given", "aperture"], ID="O")
    x_pt = m.set_point(sp.Rational(7, 20), -sp.Rational(2, 5), classes=["given", "aperture"], ID="X3")
    y_pt = m.set_point(-sp.Rational(2, 5), sp.Rational(3, 5), classes=["given", "aperture"], ID="Y4")

    leg_x = m.construct_line(o_pt, x_pt, classes=["axis"], ID="[ O X3 ]")
    leg_y = m.construct_line(o_pt, y_pt, classes=["bisector"], ID="[ O Y4 ]")
    hyp = m.construct_line(x_pt, y_pt, classes=["vesica"], ID="[ X3 Y4 ]")
    m.construct_polygon([o_pt, x_pt, y_pt], classes=["equilateral"], ID="< O X3 Y4 >")

    # Drop exact compass-and-straightedge altitude from O onto hypotenuse [X3 Y4]
    with m.subconstruction("altitude_O") as scope:
        c_ox = m.construct_circle(x_pt, o_pt, classes=["guide"], guide=True)
        c_oy = m.construct_circle(y_pt, o_pt, classes=["guide"], guide=True)
        o_mirror = m.intersect(c_ox, c_oy, other_than=o_pt, guide=True)
        alt_line = m.construct_line(o_pt, o_mirror, classes=["golden"], ID="[ O H ]")
        h_foot = m.intersect(hyp, alt_line, classes=["golden_stop"], ID="H")
        scope.keep(alt_line, h_foot)

    # Integer tally apertures along legs (3 units, 4 units, 5 units with step = 1/4)
    for k in range(1, 3):
        m.set_point(
            o_pt.x + sp.Rational(k, 4),
            o_pt.y,
            classes=["keystone"],
            ID=f"T_x{k}",
        )
    for k in range(1, 4):
        m.set_point(
            o_pt.x,
            o_pt.y + sp.Rational(k, 4),
            classes=["keystone"],
            ID=f"T_y{k}",
        )
    for k in range(1, 5):
        m.set_point(
            x_pt.x + sp.Rational(k, 5) * (y_pt.x - x_pt.x),
            x_pt.y + sp.Rational(k, 5) * (y_pt.y - x_pt.y),
            classes=["keystone"],
            ID=f"T_h{k}",
        )

    q_x = quadrance(o_pt, x_pt)
    q_y = quadrance(o_pt, y_pt)
    q_h = quadrance(x_pt, y_pt)
    _check_zero(line_spread(leg_x, leg_y) - 1)
    _check_zero(line_spread(hyp, alt_line) - 1)
    _check_zero((q_x + q_y) - q_h)
    _check_zero(q_x / q_h - sp.Rational(9, 25))
    _check_zero(q_y / q_h - sp.Rational(16, 25))
    return m


def build_p3_brewster_model() -> Model:
    """Build exact float-free Plate 3: Brewster Right-Angle Reflection/Refraction Key."""
    m = Model("plate_3_brewster", auto_intersect=False, enable_logging=False)
    o_hit = m.set_point(0, 0, classes=["given", "aperture"], ID="O")
    s_left = m.set_point(-1, 0, classes=["given"], ID="S_L")
    s_right = m.set_point(1, 0, classes=["given"], ID="S_R")
    n_top = m.set_point(0, 1, classes=["given"], ID="N_top")
    n_bot = m.set_point(0, -1, classes=["given"], ID="N_bot")

    surface = m.construct_line(s_left, s_right, classes=["axis"], ID="SiO2_Surface")
    normal = m.construct_line(n_bot, n_top, classes=["bisector"], ID="Normal")

    # Incident ray at exact fused-silica slope tan(theta_B) = 2917/2000
    p_in = m.set_point(
        -sp.Rational(2917, 3000),
        sp.Rational(2000, 3000),
        classes=["aperture"],
        ID="RayIn",
    )
    p_refl = m.set_point(
        sp.Rational(2917, 3000),
        sp.Rational(2000, 3000),
        classes=["golden_stop"],
        ID="RayRefl",
    )
    p_refr = m.set_point(
        sp.Rational(2000, 3000),
        -sp.Rational(2917, 3000),
        classes=["keystone"],
        ID="RayRefr",
    )

    l_in = m.construct_line(p_in, o_hit, classes=["vesica"], ID="[ In O ]")
    l_refl = m.construct_line(o_hit, p_refl, classes=["golden"], ID="[ O Refl ]")
    l_refr = m.construct_line(o_hit, p_refr, classes=["vesica"], ID="[ O Refr ]")

    # Unit reference circle centered at incidence vertex O
    m.construct_circle(o_hit, s_right, classes=["vesica"], ID="( O 1 )")
    # Dielectric slab boundary line y = -3/5
    b_l = m.set_point(-1, -sp.Rational(3, 5), classes=["keystone"], ID="Slab_L")
    b_r = m.set_point(1, -sp.Rational(3, 5), classes=["keystone"], ID="Slab_R")
    m.construct_line(b_l, b_r, classes=["axis"], ID="SiO2_Base")

    _check_zero(line_spread(surface, normal) - 1)
    _check_zero(line_spread(normal, l_in) - brewster_spread(FUSED_SILICA_ND))
    _check_zero(line_spread(normal, l_refl) - brewster_spread(FUSED_SILICA_ND))
    # Fundamental Brewster Orthogonality Theorem: reflected & refracted rays have spread == 1!
    _check_zero(line_spread(l_refl, l_refr) - 1)
    return m


def build_p4_birefringent_model() -> Model:
    """Build exact float-free Plate 4: Dual-Azimuth Birefringent Pentagram & Wave Shells."""
    m = Model("plate_4_birefringent", auto_intersect=False, enable_logging=False)
    o_pt = m.set_point(0, 0, classes=["given", "biref_ch_b"], ID="O")
    v0 = m.set_point(0, 1, classes=["given", "biref_ch_a"], ID="V0")
    x_pos = m.set_point(1, 0, classes=["biref_ch_b"], ID="X_pos")
    x_neg = m.set_point(-1, 0, classes=["biref_ch_b"], ID="X_neg")

    axis_x = m.construct_line(x_neg, x_pos, classes=["biref_ch_b"], ID="Axis_X")
    axis_y = m.construct_line(o_pt, v0, classes=["biref_ch_b"], ID="Axis_Y")
    c_unit = m.construct_circle(o_pt, v0, classes=["biref_ch_b"], ID="( O 1 )")

    # Exact Ptolemy construction of regular pentagon/pentagram over Q(sqrt(5), ...)
    with m.subconstruction("pentagon_ptolemy") as scope:
        m_x = m.set_point(-sp.Rational(1, 2), 0, classes=["guide"], guide=True)
        c_p = m.construct_circle(m_x, v0, classes=["guide"], guide=True)
        g_x = m.intersect(axis_x, c_p, between=(o_pt, x_pos), guide=True)
        c_side = m.construct_circle(v0, g_x, classes=["guide"], guide=True)
        v1 = m.intersect(c_unit, c_side, side_of=(o_pt, v0, -1), classes=["biref_ch_a"], ID="V1")
        v4 = m.intersect(c_unit, c_side, side_of=(o_pt, v0, 1), classes=["biref_ch_a"], ID="V4")
        c_v1 = m.construct_circle(v1, v0, classes=["guide"], guide=True)
        c_v4 = m.construct_circle(v4, v0, classes=["guide"], guide=True)
        v2 = m.intersect(c_unit, c_v1, other_than=v0, classes=["biref_ch_a"], ID="V2")
        v3 = m.intersect(c_unit, c_v4, other_than=v0, classes=["biref_ch_a"], ID="V3")
        scope.keep(v1, v2, v3, v4)

    # Channel A (psi = 45 deg, OPD = 280 nm): Inscribed Pentagon + Golden Pentagram
    m.construct_polygon([v0, v1, v2, v3, v4], classes=["biref_ch_a", "pentagon"], ID="Pentagon")
    m.construct_polygon([v0, v2, v4, v1, v3], classes=["biref_ch_a", "pentagram"], ID="Pentagram")

    # Channel B (psi = 0 deg, OPD = 560 nm): Harmonic Fibonacci radial shells (1/5, 2/5, 3/5)
    for num in (1, 2, 3):
        r_pt = m.set_point(sp.Rational(num, 5), 0, classes=["biref_ch_b"], ID=f"R_{num}")
        m.construct_circle(o_pt, r_pt, classes=["biref_ch_b"], ID=f"Shell_{num}")

    # Verify exact diagonal-to-side quadrance ratio == phi^2!
    q_side = quadrance(v0, v1)
    q_diag = quadrance(v0, v2)
    _check_zero(q_diag / q_side - PHI**2)
    _check_zero(line_spread(axis_x, axis_y) - 1)
    return m


def build_p5_dag_seed_model() -> Model:
    """Build exact float-free Plate 5: 7-Node Hexagonal Constructive Seed DAG."""
    m = Model("plate_5_dag_seed", auto_intersect=False, enable_logging=False)
    n0 = m.set_point(0, 0, classes=["given", "aperture", "dag_node"], ID="N0_I1")
    n1 = m.set_point(sp.Rational(4, 5), 0, classes=["given", "aperture", "dag_node"], ID="N1_I2")

    axis = m.construct_line(n0, n1, classes=["guide"], guide=True)
    c_hex = m.construct_circle(n0, n1, classes=["vesica"], ID="Hex_Ring")

    with m.subconstruction("hexagon_stepping") as scope:
        n4 = m.intersect(axis, c_hex, other_than=n1, classes=["aperture", "dag_node"], ID="N4_I10")
        c_1 = m.construct_circle(n1, n0, classes=["guide"], guide=True)
        c_4 = m.construct_circle(n4, n0, classes=["guide"], guide=True)
        n2 = m.intersect(
            c_hex, c_1, side_of=(n0, n1, 1), classes=["aperture", "dag_node"], ID="N2_I3"
        )
        n6 = m.intersect(
            c_hex, c_1, side_of=(n0, n1, -1), classes=["aperture", "dag_node"], ID="N6_I47"
        )
        n3 = m.intersect(
            c_hex, c_4, side_of=(n0, n1, 1), classes=["aperture", "dag_node"], ID="N3_I9"
        )
        n5 = m.intersect(
            c_hex, c_4, side_of=(n0, n1, -1), classes=["aperture", "dag_node"], ID="N5_I11"
        )
        scope.keep(n2, n3, n4, n5, n6)

    nodes = [n0, n1, n2, n3, n4, n5, n6]
    for u_idx, v_idx in DAG_EDGES:
        m.construct_segment(
            nodes[u_idx],
            nodes[v_idx],
            classes=["dag_edge", "golden"],
            ID=f"E_{u_idx}_{v_idx}",
        )

    # Outer fiduciary boundary rings framing the 49-sector binary adjacency ring
    f_in = m.set_point(1, 0, classes=["guide"], guide=True)
    f_out = m.set_point(sp.Rational(23, 20), 0, classes=["guide"], guide=True)
    m.construct_circle(n0, f_in, classes=["vesica"], ID="Fiduciary_Inner")
    m.construct_circle(n0, f_out, classes=["golden"], ID="Fiduciary_Outer")

    _check_zero(vertex_spread(n1, n0, n2) - sp.Rational(3, 4))
    _check_zero(quadrance(n1, n2) - quadrance(n0, n1))
    return m


PLATE_BUILDERS: dict[str, Callable[[], Model]] = {
    "P0": build_keystone_plate_model,
    "P1": build_p1_harmonic_model,
    "P2": build_p2_quadrance_model,
    "P3": build_p3_brewster_model,
    "P4": build_p4_birefringent_model,
    "P5": build_p5_dag_seed_model,
}


def build_plate_model(plate_id: str) -> Model:
    """Construct the exact float-free ``geometor.model.Model`` for ``plate_id`` (`P0`..`P5`).

    Args:
        plate_id: Plate identifier ``P0``..``P5``.

    Returns:
        Verified exact :class:`geometor.model.Model`.
    """
    key = plate_id.strip().upper()
    if key not in PLATE_BUILDERS:
        msg = f"Unknown plate identifier: {plate_id!r}"
        raise KeyError(msg)
    return PLATE_BUILDERS[key]()


def render_plate_svg(plate_id: str) -> str:
    """Render a 1:1 ``50 mm x 50 mm`` SVG reticle mask for any plate ``P0``..``P5``.

    Args:
        plate_id: Plate identifier ``P0``..``P5``.

    Returns:
        Complete SVG document string with ``50mm x 50mm`` physical dimensions.
    """
    key = plate_id.strip().upper()
    model = build_plate_model(key)
    spec = DEFAULT_MARK_I_BENCH
    size = float(spec.reticle_size_mm)

    if key == "P0":
        scale = float(spec.unit_chord_mm)
        origin_x = 14.0
        origin_y = size / 2.0
    else:
        scale = 17.5
        origin_x = size / 2.0
        origin_y = size / 2.0

    def to_mm(x_expr: sp.Expr, y_expr: sp.Expr) -> tuple[float, float]:
        px = origin_x + float(sp.sympify(x_expr).evalf()) * scale
        py = origin_y - float(sp.sympify(y_expr).evalf()) * scale
        return px, py

    lines_svg: list[str] = []
    circles_svg: list[str] = []
    points_svg: list[str] = []

    bg_fill = "#0c121d" if key == "P4" else "#0b0e14"
    lines_svg.append(
        f'  <rect x="0.50" y="0.50" width="{size - 1.0:.2f}" height="{size - 1.0:.2f}" '
        f'fill="{bg_fill}" stroke="#8aa2c8" stroke-width="0.25" rx="1.0"/>'
    )
    lines_svg.append(
        f'  <line x1="2.50" y1="{origin_y:.4f}" x2="{size - 2.50:.2f}" y2="{origin_y:.4f}" '
        'stroke="#2f3f58" stroke-width="0.11" stroke-dasharray="0.8,0.6"/>'
    )

    for elem, info in model.items():
        if info.guide:
            continue
        el_id = html.escape(info.ID or "", quote=True)
        classes_str = " ".join(info.classes)

        if isinstance(elem, spg.Circle):
            cx, cy = to_mm(elem.center.x, elem.center.y)
            rad = float(sp.sympify(elem.radius).evalf()) * scale
            if "biref_ch_b" in info.classes:
                stroke = "#c084fc"
                dash = ' stroke-dasharray="0.7,0.5"'
            elif "golden" in info.classes:
                stroke = "#e5c07b"
                dash = ' stroke-dasharray="0.9,0.5"'
            else:
                stroke = "#61afef"
                dash = ""
            circles_svg.append(
                f'  <circle cx="{cx:.4f}" cy="{cy:.4f}" r="{rad:.4f}" '
                f'fill="none" stroke="{stroke}" stroke-width="0.18"{dash} '
                f'data-id="{el_id}" class="{classes_str}"/>'
            )
        elif isinstance(elem, spg.Segment):
            x1, y1 = to_mm(elem.p1.x, elem.p1.y)
            x2, y2 = to_mm(elem.p2.x, elem.p2.y)
            lines_svg.append(
                f'  <line x1="{x1:.4f}" y1="{y1:.4f}" x2="{x2:.4f}" y2="{y2:.4f}" '
                f'stroke="#f59e0b" stroke-width="0.26" data-id="{el_id}" class="{classes_str}"/>'
            )
        elif isinstance(elem, spg.Line):
            p1x, p1y = to_mm(elem.p1.x, elem.p1.y)
            p2x, p2y = to_mm(elem.p2.x, elem.p2.y)
            dx = p2x - p1x
            dy = p2y - p1y
            norm = (dx * dx + dy * dy) ** 0.5
            if norm > 0:
                ux, uy = dx / norm, dy / norm
                x1, y1 = p1x - ux * 24.0, p1y - uy * 24.0
                x2, y2 = p1x + ux * 36.0, p1y + uy * 36.0
                x1 = max(3.0, min(size - 3.0, x1))
                x2 = max(3.0, min(size - 3.0, x2))
                y1 = max(3.0, min(size - 3.0, y1))
                y2 = max(3.0, min(size - 3.0, y2))
                stroke = "#e5c07b" if "golden" in info.classes else "#5c7089"
                lines_svg.append(
                    f'  <line x1="{x1:.4f}" y1="{y1:.4f}" x2="{x2:.4f}" y2="{y2:.4f}" '
                    f'stroke="{stroke}" stroke-width="0.15" data-id="{el_id}" class="{classes_str}"/>'
                )
        elif isinstance(elem, spg.Polygon):
            pts_attr = " ".join(
                f"{to_mm(v.x, v.y)[0]:.4f},{to_mm(v.x, v.y)[1]:.4f}" for v in elem.vertices
            )
            stroke = "#38bdf8" if "biref_ch_a" in info.classes else "#98c379"
            lines_svg.append(
                f'  <polygon points="{pts_attr}" fill="{stroke}" fill-opacity="0.08" '
                f'stroke="{stroke}" stroke-width="0.22" data-id="{el_id}" class="{classes_str}"/>'
            )
        elif isinstance(elem, spg.Point2D):
            px, py = to_mm(elem.x, elem.y)
            is_ap = "aperture" in info.classes or "golden_stop" in info.classes
            r_pin = 0.54 if is_ap else 0.36
            fill = "#ffffff" if is_ap else "#e5c07b"
            points_svg.append(
                f'  <circle cx="{px:.4f}" cy="{py:.4f}" r="{r_pin:.2f}" '
                f'fill="{fill}" stroke="#0b0e14" stroke-width="0.11" '
                f'data-id="{el_id}" class="{classes_str}"/>'
            )

    # Render the 49-bit (7x7) perimeter fiduciary sectors on Plate 5
    if key == "P5":
        edge_set = set(DAG_EDGES)
        r_mid = 1.075 * scale
        for bit_idx in range(49):
            u_i, v_i = divmod(bit_idx, 7)
            if (u_i, v_i) not in edge_set:
                continue
            ang1 = -math.pi / 2.0 + (2.0 * math.pi * bit_idx) / 49.0 + 0.012
            ang2 = -math.pi / 2.0 + (2.0 * math.pi * (bit_idx + 1)) / 49.0 - 0.012
            x1 = origin_x + math.cos(ang1) * r_mid
            y1 = origin_y + math.sin(ang1) * r_mid
            x2 = origin_x + math.cos(ang2) * r_mid
            y2 = origin_y + math.sin(ang2) * r_mid
            circles_svg.append(
                f'  <line x1="{x1:.4f}" y1="{y1:.4f}" x2="{x2:.4f}" y2="{y2:.4f}" '
                f'stroke="#4ade80" stroke-width="1.45" data-bit="{bit_idx}"/>'
            )

    body = "\n".join([*lines_svg, *circles_svg, *points_svg])
    return (
        '<svg xmlns="http://www.w3.org/2000/svg" '
        f'width="{size:.0f}mm" height="{size:.0f}mm" '
        f'viewBox="0 0 {size:.2f} {size:.2f}" '
        f'class="euclid-graphic elementarium-reticle" data-plate="{key}">\n'
        f"{body}\n"
        "</svg>\n"
    )


def render_keystone_svg() -> str:
    """Render the 1:1 ``50 mm x 50 mm`` SVG reticle mask for ``Plate 0``."""
    return render_plate_svg("P0")


def export_plate_svg(output_path: Path, plate_id: str = "P0") -> Path:
    """Write a 1:1 ``50 mm x 50 mm`` SVG reticle mask for ``plate_id`` to disk.

    Args:
        output_path: Destination file path.
        plate_id: Plate identifier ``P0``..``P5`` (default ``P0``).

    Returns:
        Resolved written SVG path.
    """
    output_path.parent.mkdir(parents=True, exist_ok=True)
    output_path.write_text(render_plate_svg(plate_id), encoding="utf-8")
    return output_path.resolve()


def export_all_plates(output_dir: Path) -> list[Path]:
    """Export 1:1 ``50 mm x 50 mm`` SVG reticle masks for all Mark I plates ``P0``..``P5``.

    Args:
        output_dir: Directory where ``plate_*.svg`` files will be written.

    Returns:
        Ordered list of written SVG paths.
    """
    output_dir.mkdir(parents=True, exist_ok=True)
    written: list[Path] = []
    for plate in PRIMER_PLATES:
        target = output_dir / f"{plate.slug}.svg"
        written.append(export_plate_svg(target, plate.plate_id))
    return written


def _serialize_plate_primitives(plate: PrimerPlate) -> dict[str, object]:
    """Serialize exact geometric primitives of ``plate`` into normalized reticle coordinates."""
    model = build_plate_model(plate.plate_id)
    is_p0 = plate.plate_id == "P0"
    shift_x = -0.55 if is_p0 else 0.0
    norm_scale = 0.80 if is_p0 else 0.72

    def tx(val: sp.Expr) -> float:
        return round((float(sp.sympify(val).evalf()) + shift_x) * norm_scale, 5)

    def ty(val: sp.Expr) -> float:
        return round(float(sp.sympify(val).evalf()) * norm_scale, 5)

    primitives: list[dict[str, object]] = []
    for elem, info in model.items():
        if info.guide:
            continue
        cls_list = list(info.classes.keys())
        channel = "clear"
        if "biref_ch_a" in cls_list:
            channel = "ch_a"
        elif "biref_ch_b" in cls_list:
            channel = "ch_b"

        if isinstance(elem, spg.Circle):
            primitives.append(
                {
                    "kind": "circle",
                    "id": info.ID or "",
                    "cx": tx(elem.center.x),
                    "cy": ty(elem.center.y),
                    "r": round(float(sp.sympify(elem.radius).evalf()) * norm_scale, 5),
                    "classes": cls_list,
                    "channel": channel,
                }
            )
        elif isinstance(elem, spg.Segment):
            primitives.append(
                {
                    "kind": "segment",
                    "id": info.ID or "",
                    "x1": tx(elem.p1.x),
                    "y1": ty(elem.p1.y),
                    "x2": tx(elem.p2.x),
                    "y2": ty(elem.p2.y),
                    "classes": cls_list,
                    "channel": channel,
                }
            )
        elif isinstance(elem, spg.Line):
            p1x, p1y = tx(elem.p1.x), ty(elem.p1.y)
            p2x, p2y = tx(elem.p2.x), ty(elem.p2.y)
            dx, dy = p2x - p1x, p2y - p1y
            ln = (dx * dx + dy * dy) ** 0.5
            if ln > 1e-9:
                ux, uy = dx / ln, dy / ln
                primitives.append(
                    {
                        "kind": "line",
                        "id": info.ID or "",
                        "x1": round(max(-0.92, min(0.92, p1x - ux * 1.6)), 5),
                        "y1": round(max(-0.92, min(0.92, p1y - uy * 1.6)), 5),
                        "x2": round(max(-0.92, min(0.92, p1x + ux * 1.6)), 5),
                        "y2": round(max(-0.92, min(0.92, p1y + uy * 1.6)), 5),
                        "classes": cls_list,
                        "channel": channel,
                    }
                )
        elif isinstance(elem, spg.Polygon):
            primitives.append(
                {
                    "kind": "polygon",
                    "id": info.ID or "",
                    "points": [[tx(v.x), ty(v.y)] for v in elem.vertices],
                    "classes": cls_list,
                    "channel": channel,
                }
            )
        elif isinstance(elem, spg.Point2D):
            primitives.append(
                {
                    "kind": "point",
                    "id": info.ID or "",
                    "x": tx(elem.x),
                    "y": ty(elem.y),
                    "aperture": "aperture" in cls_list or "golden_stop" in cls_list,
                    "classes": cls_list,
                    "channel": channel,
                }
            )

    bits_49: list[int] = []
    if plate.plate_id == "P5":
        edge_set = set(DAG_EDGES)
        bits_49 = [1 if divmod(i, 7) in edge_set else 0 for i in range(49)]

    return {
        "plate_id": plate.plate_id,
        "slug": plate.slug,
        "tier_id": plate.tier_id,
        "title": plate.title,
        "substrate": plate.substrate,
        "optical_encoding": plate.optical_encoding,
        "bootstrap_concept": plate.bootstrap_concept,
        "primitives": primitives,
        "fiduciary_bits_49": bits_49,
    }


def export_prototype_data_js(output_path: Path) -> Path:
    """Export canonical exact-model geometry and optical constants to ``mark_i_data.js``.

    Args:
        output_path: Destination ``.js`` path for the Virtual Prototype bundle.

    Returns:
        Resolved written file path.
    """
    spec = DEFAULT_MARK_I_BENCH
    payload = {
        "bench": {
            "rail_length_mm": float(spec.rail_length_mm),
            "reticle_size_mm": float(spec.reticle_size_mm),
            "unit_chord_mm": float(spec.unit_chord_mm),
            "refractive_index": float(spec.refractive_index),
            "refractive_index_exact": str(spec.refractive_index),
            "brewster_spread_exact": str(spec.brewster_spread),
            "brewster_angle_deg": round(spec.brewster_angle_deg, 4),
            "r_s_single_exact": str(brewster_s_reflectance_exact(spec.refractive_index)),
            "r_s_plate_pct": round(
                float(brewster_plate_s_reflectance_exact(spec.refractive_index)) * 100.0, 3
            ),
            "stations_mm": {
                "z0_keystone": 0.0,
                "z1_collimator": round(float(spec.collimator_station_mm.evalf()), 4),
                "z2_reticle": round(float(spec.reticle_station_mm.evalf()), 4),
                "z3_brewster": round(float(spec.analyzer_station_mm.evalf()), 4),
                "z4_screen": round(float(spec.screen_station_mm.evalf()), 4),
            },
        },
        "tiers": [
            {
                "tier_id": t.tier_id,
                "name": t.name,
                "illumination": t.illumination,
                "mechanism": t.physical_mechanism,
                "role": t.information_role,
            }
            for t in TIERS
        ],
        "plates": [_serialize_plate_primitives(p) for p in PRIMER_PLATES],
        "dag_seed": {
            "nodes": [{"index": idx, "prop": prop, "title": title} for idx, prop, title in DAG_NODES],
            "edges": [list(edge) for edge in DAG_EDGES],
        },
        "bom": [
            {
                "part_id": item.part_id,
                "station": item.station,
                "name": item.name,
                "qty": item.qty,
                "material": item.material,
                "dimensions": item.dimensions,
                "specification": item.specification,
            }
            for item in MARK_I_BOM
        ],
    }
    output_path.parent.mkdir(parents=True, exist_ok=True)
    js_text = (
        "/* Auto-generated from exact geometor.elementarium SymPy models — DO NOT EDIT */\n"
        f"window.ELEMENTARIUM_MARK_I = {json.dumps(payload, indent=2)};\n"
    )
    output_path.write_text(js_text, encoding="utf-8")
    return output_path.resolve()


class PlatesMixin:
    """Mixin for Elementarium class providing Primer plate models and SVG/JS exporters."""

    @property
    def plates(self) -> tuple[PrimerPlate, ...]:
        """Return the ordered Mark I Primer plate catalog (`P0`..`P5`)."""
        return PRIMER_PLATES

    def get_plate(self, plate_id: str) -> PrimerPlate:
        """Look up a Primer plate by identifier (e.g., ``'P0'``).

        Args:
            plate_id: Case-insensitive plate identifier ``P0``..``P5``.

        Returns:
            Matching :class:`PrimerPlate`.

        Raises:
            KeyError: If ``plate_id`` is not present in :data:`PRIMER_PLATES`.
        """
        key = plate_id.strip().upper()
        for plate in PRIMER_PLATES:
            if plate.plate_id == key:
                return plate
        msg = f"Unknown Primer plate: {plate_id!r}"
        raise KeyError(msg)

    def build_plate(self, plate_id: str) -> Model:
        """Construct the exact float-free ``geometor.model.Model`` for ``plate_id``."""
        return build_plate_model(plate_id)

    def export_keystone_svg(self, output_path: Path) -> Path:
        """Export Plate 0 (Vesica Keystone) 1:1 SVG reticle mask to ``output_path``."""
        return export_plate_svg(output_path, "P0")

    def export_all_plate_svgs(self, output_dir: Path) -> list[Path]:
        """Export 1:1 SVG reticle masks for all six Mark I plates ``P0``..``P5``."""
        return export_all_plates(output_dir)

    def export_simulator_bundle(self, output_path: Path) -> Path:
        """Export canonical ``mark_i_data.js`` bundle for the Virtual Prototype."""
        return export_prototype_data_js(output_path)
