"""Unit tests for geometor.elementarium optics, CAD/BOM design, and exact P0-P5 plates."""

from __future__ import annotations

import math
from pathlib import Path

import pytest
import sympy as sp
from geometor.model.algebra import zero_test

from geometor.elementarium import (
    FUSED_SILICA_ND,
    PHI,
    PRIMER_PLATES,
    VALID_PRESETS,
    Elementarium,
    birefringent_transmission,
    brewster_plate_s_reflectance_exact,
    brewster_s_reflectance_exact,
    brewster_spread,
    build_mark_i_cad_assembly,
    build_plate_model,
    equilateral_prism_deviation_deg,
    export_all_plates,
    export_bench_blueprint_svg,
    export_cad_package,
    export_prototype_data_js,
    fresnel_reflectance,
    fused_silica_abbe_vd,
    fused_silica_sellmeier_n,
    paraxial_blur_mm,
    render_cad_studio_png,
    render_viewer_html,
    run_cli,
)


def test_brewster_spread_and_reflectance_are_exact_rationals() -> None:
    """Verify fused-silica Brewster spread and s-reflectances are exact sp.Rational."""
    s_b = brewster_spread(FUSED_SILICA_ND)
    r_s = brewster_s_reflectance_exact(FUSED_SILICA_ND)
    r_plate = brewster_plate_s_reflectance_exact(FUSED_SILICA_ND)
    assert isinstance(s_b, sp.Rational)
    assert isinstance(r_s, sp.Rational)
    assert isinstance(r_plate, sp.Rational)
    assert s_b == sp.Rational(8508889, 12508889)
    assert 0.129 < float(r_s) < 0.131
    assert 0.229 < float(r_plate) < 0.231


def test_sellmeier_dispersion_and_equilateral_prism() -> None:
    """Verify Malitson SiO2 normal dispersion, Abbe V_d ~ 67.8, and 60-deg prism deviation."""
    n_c = fused_silica_sellmeier_n(656.2725)
    n_d = fused_silica_sellmeier_n(587.5618)
    n_f = fused_silica_sellmeier_n(486.1327)
    n_g = fused_silica_sellmeier_n(435.8343)
    assert 1.456 < n_c < n_d < n_f < n_g < 1.468
    assert abs(n_d - float(FUSED_SILICA_ND)) < 1e-4

    abbe = fused_silica_abbe_vd()
    assert 67.7 < abbe < 67.9

    dev_red = equilateral_prism_deviation_deg(656.2725)
    dev_violet = equilateral_prism_deviation_deg(404.656)
    assert 33.3 < dev_red < 33.6
    assert dev_violet > dev_red + 1.0

    disp = Elementarium().dispersion_metrics()
    assert disp["abbe_vd"] == round(abbe, 2)


def test_fresnel_and_jones_polarization_physics() -> None:
    """Verify R_p vanishes at Brewster angle and clear silica extinguishes at alpha=90."""
    theta_b = math.degrees(math.atan(float(FUSED_SILICA_ND)))
    r_s, r_p, pol = fresnel_reflectance(theta_b)
    assert r_s > 0.129
    assert r_p < 1e-12
    assert pol > 0.999999

    # Clear silica (OPD = 0) between crossed polarizers (alpha = 90) -> complete extinction!
    i_clear_crossed = birefringent_transmission(550.0, 45.0, 0.0, 90.0, 1.0)
    assert i_clear_crossed < 1e-12

    # Half-wave retarder (OPD = 275 nm at 550 nm) at psi = 45 deg -> 100% transmission!
    i_wave_45 = birefringent_transmission(550.0, 45.0, 275.0, 90.0, 1.0)
    assert abs(i_wave_45 - 1.0) < 1e-12

    # Rotating waveplate by 45 deg (psi = 90 deg) extinguishes channel!
    i_wave_90 = birefringent_transmission(550.0, 90.0, 275.0, 90.0, 1.0)
    assert i_wave_90 < 1e-12


def test_paraxial_collimation_focus_minimum() -> None:
    """Verify circle-of-confusion blur reaches minimum at golden station u*phi."""
    elem = Elementarium()
    z1 = float(elem.bench.collimator_station_mm.evalf())
    z2 = float(elem.bench.reticle_station_mm.evalf())
    z4 = float(elem.bench.screen_station_mm.evalf())

    blur_raw = paraxial_blur_mm(z1, z1, z2, z4, collimator_inserted=False)
    blur_defocus = paraxial_blur_mm(z1 - 5.0, z1, z2, z4, collimator_inserted=True)
    blur_locked = paraxial_blur_mm(z1, z1, z2, z4, collimator_inserted=True)
    assert blur_locked < 0.05
    assert blur_defocus > blur_locked * 5.0
    assert blur_raw > blur_defocus


def test_mark_i_bench_golden_recurrence_z0_to_z4() -> None:
    """Verify additive Fibonacci recurrence across all axial stations on the Mark I rail."""
    bench = Elementarium().bench
    assert zero_test(bench.unit_chord_mm + bench.collimator_station_mm - bench.reticle_station_mm)
    assert zero_test(
        bench.collimator_station_mm + bench.reticle_station_mm - bench.analyzer_station_mm
    )
    assert zero_test(
        bench.reticle_station_mm + bench.analyzer_station_mm - bench.screen_station_mm
    )


@pytest.mark.parametrize("plate_id", ["P0", "P1", "P2", "P3", "P4", "P5"])
def test_all_six_primer_plates_are_exact_float_free(plate_id: str) -> None:
    """Ensure every Primer plate P0-P5 contains zero sp.Float atoms in geometor.model."""
    model = build_plate_model(plate_id)
    assert len(model) > 0
    for geom in model:
        assert not geom.atoms(sp.Float)

    if plate_id == "P0":
        by_id = {info.ID: geom for geom, info in model.items() if info.ID}
        assert zero_test(by_id["Phi"].x - PHI)


def test_exporters_bom_and_cli(tmp_path: Path) -> None:
    """Verify all 6 plate SVGs, CAD blueprint, simulator JS bundle, BOM, and CLI."""
    elem = Elementarium()
    assert len(elem.bom) == 11
    assert len(PRIMER_PLATES) == 6
    assert elem.summary()["cad_parts"] == 13

    plate_svgs = export_all_plates(tmp_path / "plates")
    assert len(plate_svgs) == 6
    assert all(p.is_file() for p in plate_svgs)
    # Verify polygon data-id attributes are XML-escaped for GitHub SVG compatibility
    assert "&lt; A B C &gt;" in plate_svgs[0].read_text(encoding="utf-8")

    bp_path = export_bench_blueprint_svg(tmp_path / "blueprint.svg")
    assert bp_path.is_file()
    assert "BREWSTER ORTHOGONALITY DETAIL" in bp_path.read_text(encoding="utf-8")

    js_path = export_prototype_data_js(tmp_path / "mark_i_data.js")
    assert js_path.is_file()
    js_text = js_path.read_text(encoding="utf-8")
    assert "window.ELEMENTARIUM_MARK_I" in js_text
    assert '"fiduciary_bits_49"' in js_text

    with pytest.raises(KeyError):
        build_plate_model("P99")

    assert run_cli(["status"]) == 0
    assert run_cli(["tiers"]) == 0
    assert run_cli(["plates"]) == 0
    assert run_cli(["bom"]) == 0
    assert run_cli(["prototype"]) == 0


def test_watertight_3d_cad_stl_kit_and_studio_render(tmp_path: Path) -> None:
    """Verify every 3D CAD solid is manifold watertight with valid binary STL and PNG output."""
    meshes = build_mark_i_cad_assembly()
    assert len(meshes) == 13
    mech_parts = [m for m in meshes if m.part_id.startswith("mk1_")]
    assert len(mech_parts) == 7

    for mesh in meshes:
        assert mesh.is_watertight(), f"{mesh.part_id} failed manifold watertight check"
        assert mesh.signed_volume_mm3() > 0.0
        stl_bytes = mesh.to_binary_stl()
        assert len(stl_bytes) == 84 + 50 * len(mesh.triangles)

    cad_dir = tmp_path / "fabrication"
    written = export_cad_package(cad_dir)
    assert sum(1 for k in written if k.startswith("mk1_")) == 7
    assert written["obj"].is_file()
    assert written["mtl"].is_file()
    assert written["js"].is_file()
    js_bundle = written["js"].read_text(encoding="utf-8")
    assert "window.ELEMENTARIUM_CAD_MESH" in js_bundle
    assert '"kinematic_role":"spin_z2"' in js_bundle

    png_path = render_cad_studio_png(cad_dir / "preview.png", explode=0.5, width=320, height=180)
    assert png_path.is_file()
    assert png_path.read_bytes()[:8] == b"\x89PNG\r\n\x1a\n"

    assert run_cli(["build-cad", "-o", str(tmp_path / "cli_cad"), "--no-renders"]) == 0


def test_sphinx_3d_viewer_directive_markup() -> None:
    """Verify .. elementarium-3d:: HTML mount output and option validation."""
    assert len(VALID_PRESETS) == 8
    full_html = render_viewer_html("full_bench", mode="cold_boot", height="650px")
    assert 'class="elementarium-3d-studio"' in full_html
    assert 'data-preset="full_bench"' in full_html
    assert 'data-mode="cold_boot"' in full_html

    prism_html = render_viewer_html("prism_60", mode="prismatic_spectrum", compact=True, explode=0)
    assert "is-compact" in prism_html
    assert 'data-preset="prism_60"' in prism_html
    assert 'data-mode="prismatic_spectrum"' in prism_html

    with pytest.raises(ValueError, match="Unknown elementarium-3d preset"):
        render_viewer_html("invalid_station")

    with pytest.raises(ValueError, match="Unknown elementarium-3d mode"):
        render_viewer_html("full_bench", mode="invalid_mode")
