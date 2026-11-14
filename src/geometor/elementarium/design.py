"""Mark I Desktop Prototype mechanical layout, Bill of Materials, and CAD SVG exporter."""

from __future__ import annotations

from dataclasses import dataclass
import math
from pathlib import Path

from .bench import DEFAULT_MARK_I_BENCH, MarkIBenchSpec
from .optics import brewster_plate_s_reflectance_exact


@dataclass(frozen=True)
class BomItem:
    """Single engineering component in the Mark I Desktop Optical Prototype BOM."""

    part_id: str
    station: str
    name: str
    qty: int
    material: str
    dimensions: str
    specification: str


MARK_I_BOM: tuple[BomItem, ...] = (
    BomItem(
        part_id="MK1-01",
        station="Base",
        name="Golden Kinematic Optical Rail",
        qty=1,
        material="Fine-grain black basalt or hard-anodized 6061-T6 aluminum",
        dimensions="180.0 x 80.0 x 24.0 mm",
        specification="90-deg central V-groove, +/-0.02 mm station detents at z_k = u * phi^k",
    ),
    BomItem(
        part_id="MK1-02",
        station="Z0 (0.000 mm)",
        name="Plate 0 — Vesica Keystone Aperture Mask",
        qty=1,
        material="UV-grade fused silica (JGS1 / Corning 7980) + etched brass/Cr mask",
        dimensions="50.0 x 50.0 x 2.0 mm",
        specification="Pinholes A, B (20.00 mm chord), C, D, M, PhiInv, Phi (+/-5 um)",
    ),
    BomItem(
        part_id="MK1-03",
        station="Z1 (32.361 mm)",
        name="Collimator / Condenser Singlet L1",
        qty=1,
        material="Uncoated UV fused silica (n_D = 1.4585)",
        dimensions="Dia 38.1 mm, f = 32.36 mm",
        specification="Planoconvex singlet in kinematic slip-ring; 40-20 scratch-dig",
    ),
    BomItem(
        part_id="MK1-04",
        station="Z2 (52.361 mm)",
        name="Rotary Reticle Stage & ZrO2 Bearing",
        qty=1,
        material="Phosphor bronze / full-complement zirconia (ZrO2) dry race",
        dimensions="OD 72.0 mm, ID 50.2 mm square seat",
        specification="Lubricant-free passive 360-deg azimuth rotation with 22.5-deg detents",
    ),
    BomItem(
        part_id="MK1-05",
        station="Z2 (T1 Set)",
        name="Primer Reticles P1-P3 (Chrome-on-Quartz)",
        qty=3,
        material="Low-reflective CrOx/Cr on fused silica",
        dimensions="50.0 x 50.0 x 1.5 mm",
        specification="OD >= 4.0 optical density, 1.5 um minimum line feature resolution",
    ),
    BomItem(
        part_id="MK1-06",
        station="Z2 (T2 Layer)",
        name="Plate 4 — Dual-Azimuth Birefringent Waveplate",
        qty=1,
        material="Patterned quartz / mica retarder or fs-laser nanograting in SiO2",
        dimensions="50.0 x 50.0 x 2.0 mm",
        specification="Ch-A psi=45 deg (OPD 280 nm); Ch-B psi=0 deg (OPD 560 nm); >99% clear T",
    ),
    BomItem(
        part_id="MK1-07",
        station="Z2 (T3 Layer)",
        name="Plate 5 — Hexagonal DAG Seed & Vernier Pair",
        qty=1,
        material="Dual counter-rotating chrome-on-quartz masks",
        dimensions="50.0 x 50.0 x 3.0 mm assembly",
        specification="7-node I.1..I.47 graph + 49-sector radial adjacency fiduciary ring",
    ),
    BomItem(
        part_id="MK1-08",
        station="Z3 (84.721 mm)",
        name="Brewster Polarizer & Analyzer Flats (B3a, B3b)",
        qty=2,
        material="Uncoated optical fused silica, wedged/blackened rear trap",
        dimensions="50.0 x 70.0 x 3.0 mm",
        specification="lambda/4 flatness; kinematic cradle fixed at theta_B = 55.564 deg",
    ),
    BomItem(
        part_id="MK1-09",
        station="Z3 Cradle",
        name="Orthogonal Brewster Periscope / Analyzer Mount",
        qty=1,
        material="Anodized aluminum / brass flexure",
        dimensions="64.0 x 64.0 x 68.0 mm",
        specification="Rotates analyzer plane from alpha_A = 0 deg (parallel) to 90 deg (crossed)",
    ),
    BomItem(
        part_id="MK1-10",
        station="Z4 (137.082 mm)",
        name="Ground-Silica Translucent Projection Screen",
        qty=1,
        material="220-grit diamond-lapped fused silica diffuser plate",
        dimensions="75.0 x 75.0 x 2.0 mm",
        specification="Front/rear viewable Lambertian matte screen with engraved 20 mm datum",
    ),
    BomItem(
        part_id="MK1-11",
        station="Accessory",
        name="Passive Solar Heliostat / Bench LED Pinhole Source",
        qty=1,
        material="First-surface SiO2/Al mirror or 5000K 1mm-emitter bench lamp",
        dimensions="External input along Z-axis",
        specification="Provides broadband unpolarized beam; zero power inside archive chassis",
    ),
)


def render_bench_blueprint_svg(spec: MarkIBenchSpec = DEFAULT_MARK_I_BENCH) -> str:
    """Render a multi-view engineering blueprint SVG of the Mark I Desktop Prototype.

    Includes:
    - Side Elevation (Z-axis optical train from Z0=0 mm to Z4=137.082 mm on 180 mm rail)
    - Exact Golden Recurrence dimension callouts (u, u*phi, u*phi^2, u*phi^3, u*phi^4)
    - Right-Angle Brewster Reflection/Refraction geometric inset (theta_B + theta_t = 90 deg)

    Args:
        spec: Mark I bench geometric specification.

    Returns:
        Standalone engineering blueprint SVG string.
    """
    z0 = 0.0
    z1 = float(spec.collimator_station_mm.evalf())
    z2 = float(spec.reticle_station_mm.evalf())
    z3 = float(spec.analyzer_station_mm.evalf())
    z4 = float(spec.screen_station_mm.evalf())
    r_plate_pct = float(brewster_plate_s_reflectance_exact(spec.refractive_index)) * 100.0

    # Map bench mm -> SVG px (scale = 3.2 px/mm)
    sx = 3.2
    ox = 70.0
    rail_y = 215.0

    def zx(z_mm: float) -> float:
        return ox + z_mm * sx

    parts: list[str] = [
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 920 390" '
        'class="euclid-graphic elementarium-blueprint">',
        '  <defs>',
        '    <pattern id="bp-grid" width="24" height="24" patternUnits="userSpaceOnUse">',
        '      <path d="M 24 0 L 0 0 0 24" fill="none" stroke="#162235" stroke-width="0.7"/>',
        '    </pattern>',
        '  </defs>',
        '  <rect width="920" height="390" fill="#080d16" rx="6"/>',
        '  <rect x="8" y="8" width="904" height="374" fill="url(#bp-grid)" '
        'stroke="#2c4263" stroke-width="1.2" rx="4"/>',
        # Title block
        '  <text x="24" y="32" fill="#e2e8f0" font-family="monospace" font-size="13" '
        'font-weight="bold">ELEMENTARIUM MARK I — PASSIVE OPTICAL BENCH (SIDE ELEVATION &amp; BREWSTER GEOMETRY)</text>',
        '  <text x="24" y="49" fill="#94a3b8" font-family="monospace" font-size="10">'
        'SUBSTRATE: UV FUSED SILICA (n_D = 2917/2000 = 1.4585)  |  UNIT CHORD u = 20.000 mm  |  '
        'STATIONS z_k = u * phi^k  |  ZERO INTERNAL POWER</text>',
        # Optical axis
        f'  <line x1="25" y1="{rail_y - 80:.1f}" x2="{zx(162.0):.1f}" y2="{rail_y - 80:.1f}" '
        'stroke="#f59e0b" stroke-width="1.1" stroke-dasharray="6,4"/>',
        # Collimated ray envelope
        f'  <polygon points="32,{rail_y - 84:.1f} {zx(z0):.1f},{rail_y - 98:.1f} '
        f'{zx(z1):.1f},{rail_y - 118:.1f} {zx(z4):.1f},{rail_y - 118:.1f} '
        f'{zx(z4):.1f},{rail_y - 42:.1f} {zx(z1):.1f},{rail_y - 42:.1f} '
        f'{zx(z0):.1f},{rail_y - 62:.1f} 32,{rail_y - 76:.1f}" '
        'fill="#38bdf8" fill-opacity="0.08" stroke="#38bdf8" stroke-opacity="0.4" stroke-width="0.9"/>',
        # Basalt/Aluminum 180mm Kinematic Baseplate
        f'  <rect x="{zx(-12.0):.1f}" y="{rail_y:.1f}" width="{180.0 * sx:.1f}" height="34" '
        'fill="#141e2e" stroke="#64748b" stroke-width="1.5" rx="2"/>',
        f'  <line x1="{zx(-12.0):.1f}" y1="{rail_y + 9:.1f}" x2="{zx(168.0):.1f}" y2="{rail_y + 9:.1f}" '
        'stroke="#334155" stroke-width="1" stroke-dasharray="3,3"/>',
        f'  <text x="{zx(78.0):.1f}" y="{rail_y + 23:.1f}" fill="#94a3b8" font-family="monospace" '
        'font-size="10" text-anchor="middle">MK1-01 KINEMATIC V-RAIL BASEPLATE (180.0 x 80.0 x 24.0 mm)</text>',
    ]

    # Station components
    stations = [
        (z0, "Z0: P0 KEYSTONE", "0.000 mm", "#f59e0b", "plate"),
        (z1, "Z1: L1 SINGLET", f"{z1:.3f} mm (u*phi)", "#38bdf8", "lens"),
        (z2, "Z2: RETICLE R2", f"{z2:.3f} mm (u*phi^2)", "#4ade80", "reticle"),
        (z3, "Z3: BREWSTER B3", f"{z3:.3f} mm (u*phi^3)", "#c084fc", "brewster"),
        (z4, "Z4: SCREEN S4", f"{z4:.3f} mm (u*phi^4)", "#f8fafc", "screen"),
    ]

    for idx, (z_mm, label, sub, color, kind) in enumerate(stations):
        x = zx(z_mm)
        cy = rail_y - 80.0
        # Kinematic V-detent notch
        parts.append(
            f'  <polygon points="{x - 5:.1f},{rail_y:.1f} {x + 5:.1f},{rail_y:.1f} {x:.1f},{rail_y + 7:.1f}" '
            f'fill="{color}" opacity="0.85"/>'
        )
        # Post
        parts.append(
            f'  <line x1="{x:.1f}" y1="{rail_y:.1f}" x2="{x:.1f}" y2="{cy + 42:.1f}" '
            'stroke="#475569" stroke-width="2.5"/>'
        )
        if kind in ("plate", "reticle", "screen"):
            h_half = 52.0 if kind == "screen" else 44.0
            w_thick = 5.0 if kind != "reticle" else 7.0
            parts.append(
                f'  <rect x="{x - w_thick / 2:.1f}" y="{cy - h_half:.1f}" '
                f'width="{w_thick:.1f}" height="{h_half * 2:.1f}" '
                f'fill="{color}" fill-opacity="0.20" stroke="{color}" stroke-width="1.6"/>'
            )
        elif kind == "lens":
            parts.append(
                f'  <path d="M {x - 3:.1f} {cy - 40:.1f} L {x - 3:.1f} {cy + 40:.1f} '
                f'Q {x + 11:.1f} {cy:.1f} {x - 3:.1f} {cy - 40:.1f} Z" '
                f'fill="{color}" fill-opacity="0.28" stroke="{color}" stroke-width="1.6"/>'
            )
        elif kind == "brewster":
            # Inclined 55.564 deg relative to normal -> 34.436 deg from optical axis
            ang = math.radians(90.0 - 55.564)
            dx = math.cos(ang) * 44.0
            dy = math.sin(ang) * 44.0
            parts.append(
                f'  <line x1="{x - dx:.1f}" y1="{cy + dy:.1f}" x2="{x + dx:.1f}" y2="{cy - dy:.1f}" '
                f'stroke="{color}" stroke-width="3.2"/>'
            )
            parts.append(
                f'  <text x="{x + 12:.1f}" y="{cy + 6:.1f}" fill="{color}" '
                'font-family="monospace" font-size="9">55.564°</text>'
            )

        # Stagger top/bottom dimension callouts cleanly
        ty = 72.0 if idx % 2 == 0 else 92.0
        parts.append(
            f'  <line x1="{x:.1f}" y1="{ty + 4:.1f}" x2="{x:.1f}" y2="{cy - 48:.1f}" '
            f'stroke="{color}" stroke-opacity="0.45" stroke-width="0.9" stroke-dasharray="2,2"/>'
        )
        parts.append(
            f'  <text x="{x:.1f}" y="{ty - 6:.1f}" fill="{color}" font-family="monospace" '
            f'font-size="9.5" font-weight="bold" text-anchor="middle">{label}</text>'
        )
        parts.append(
            f'  <text x="{x:.1f}" y="{ty + 4:.1f}" fill="#cbd5e1" font-family="monospace" '
            f'font-size="8.5" text-anchor="middle">{sub}</text>'
        )

    # Golden additive dimension bars underneath baseplate
    dim_y1 = rail_y + 58.0
    dim_y2 = rail_y + 84.0
    for x_a, x_b, yy, txt in [
        (zx(z0), zx(z1), dim_y1, "u*phi = 32.361 mm"),
        (zx(z1), zx(z2), dim_y1, "u = 20.000 mm"),
        (zx(z0), zx(z2), dim_y2, "u*phi^2 = u + u*phi = 52.361 mm"),
        (zx(z2), zx(z4), dim_y2, "u*phi^3 = 84.721 mm  (Total Z4 = u*phi^4 = 137.082 mm)"),
    ]:
        parts.append(
            f'  <line x1="{x_a:.1f}" y1="{yy:.1f}" x2="{x_b:.1f}" y2="{yy:.1f}" '
            'stroke="#eab308" stroke-width="1.1"/>'
        )
        parts.append(
            f'  <line x1="{x_a:.1f}" y1="{yy - 4:.1f}" x2="{x_a:.1f}" y2="{yy + 4:.1f}" '
            'stroke="#eab308" stroke-width="1.1"/>'
        )
        parts.append(
            f'  <line x1="{x_b:.1f}" y1="{yy - 4:.1f}" x2="{x_b:.1f}" y2="{yy + 4:.1f}" '
            'stroke="#eab308" stroke-width="1.1"/>'
        )
        parts.append(
            f'  <text x="{(x_a + x_b) / 2:.1f}" y="{yy - 5:.1f}" fill="#fde047" '
            f'font-family="monospace" font-size="8.8" text-anchor="middle">{txt}</text>'
        )

    # Right-side Inset Box: Exact Brewster Right-Angle Condition
    ix, iy = 640.0, 68.0
    parts.extend(
        [
            f'  <rect x="{ix:.1f}" y="{iy:.1f}" width="256" height="294" '
            'fill="#0c1422" stroke="#334155" stroke-width="1.2" rx="4"/>',
            f'  <text x="{ix + 128:.1f}" y="{iy + 20:.1f}" fill="#c084fc" font-family="monospace" '
            'font-size="10.5" font-weight="bold" text-anchor="middle">'
            'BREWSTER ORTHOGONALITY DETAIL</text>',
            # Dielectric silica block in inset
            f'  <rect x="{ix + 24:.1f}" y="{iy + 145:.1f}" width="208" height="72" '
            'fill="#38bdf8" fill-opacity="0.12" stroke="#38bdf8" stroke-width="1.1"/>',
            f'  <text x="{ix + 32:.1f}" y="{iy + 207:.1f}" fill="#7dd3fc" font-family="monospace" '
            'font-size="8.5">SiO2 (n_D = 1.4585)</text>',
            # Normal line at hit point (ix+128, iy+145)
            f'  <line x1="{ix + 128:.1f}" y1="{iy + 52:.1f}" x2="{ix + 128:.1f}" y2="{iy + 225:.1f}" '
            'stroke="#64748b" stroke-width="1" stroke-dasharray="3,3"/>',
            # Incident ray at 55.564 deg from normal -> dx=-78, dy=-53.5
            f'  <line x1="{ix + 42:.1f}" y1="{iy + 86:.1f}" x2="{ix + 128:.1f}" y2="{iy + 145:.1f}" '
            'stroke="#f59e0b" stroke-width="2.0"/>',
            # Reflected s-polarized ray -> dx=+86, dy=-59
            f'  <line x1="{ix + 128:.1f}" y1="{iy + 145:.1f}" x2="{ix + 214:.1f}" y2="{iy + 86:.1f}" '
            'stroke="#c084fc" stroke-width="2.2"/>',
            # Refracted ray at 34.436 deg from normal (strictly 90 deg from reflected!) -> dx=+45.8, dy=+66.8
            f'  <line x1="{ix + 128:.1f}" y1="{iy + 145:.1f}" x2="{ix + 174:.1f}" y2="{iy + 212:.1f}" '
            'stroke="#4ade80" stroke-width="1.8"/>',
            # Euclidean 90-degree square between reflected and refracted rays!
            f'  <polyline points="{ix + 140.4:.1f},{iy + 136.5:.1f} '
            f'{ix + 148.9:.1f},{iy + 148.9:.1f} {ix + 136.5:.1f},{iy + 157.4:.1f}" '
            'fill="none" stroke="#fde047" stroke-width="1.4"/>',
            f'  <text x="{ix + 128:.1f}" y="{iy + 244:.1f}" fill="#e2e8f0" font-family="monospace" '
            'font-size="8.8" text-anchor="middle">s_B = 8,508,889 / 12,508,889</text>',
            f'  <text x="{ix + 128:.1f}" y="{iy + 259:.1f}" fill="#fde047" font-family="monospace" '
            'font-size="8.8" text-anchor="middle">theta_B + theta_t = 90° (Spread = 1)</text>',
            f'  <text x="{ix + 128:.1f}" y="{iy + 274:.1f}" fill="#c084fc" font-family="monospace" '
            f'font-size="8.8" text-anchor="middle">R_p = 0%  |  2-Face R_s = {r_plate_pct:.2f}%</text>',
        ]
    )

    parts.append("</svg>\n")
    return "\n".join(parts)


def export_bench_blueprint_svg(output_path: Path) -> Path:
    """Write the Mark I engineering blueprint SVG to ``output_path``.

    Args:
        output_path: Target SVG file path.

    Returns:
        Resolved written file path.
    """
    output_path.parent.mkdir(parents=True, exist_ok=True)
    output_path.write_text(render_bench_blueprint_svg(), encoding="utf-8")
    return output_path.resolve()


class DesignMixin:
    """Mixin for Elementarium class providing BOM and CAD blueprint access."""

    @property
    def bom(self) -> tuple[BomItem, ...]:
        """Return the 11-item Mark I Desktop Prototype Bill of Materials."""
        return MARK_I_BOM

    def export_blueprint_svg(self, output_path: Path) -> Path:
        """Export the Mark I multi-view engineering blueprint SVG."""
        return export_bench_blueprint_svg(output_path)
