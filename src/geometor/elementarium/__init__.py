"""Passive optical archive and zero-context geometric bootstrap architecture.

Provides :class:`~geometor.elementarium.elementarium.Elementarium`, optical tier
specifications (:mod:`~geometor.elementarium.tiers`), Fresnel & Jones optical
physics (:mod:`~geometor.elementarium.optics`), Mark I desktop bench & BOM
specifications (:mod:`~geometor.elementarium.bench`, :mod:`~geometor.elementarium.design`),
watertight 3D CAD / STL fabrication (:mod:`~geometor.elementarium.cad`,
:mod:`~geometor.elementarium.cad_render`), and Primer reticle/simulator exporters
(:mod:`~geometor.elementarium.plates`).
"""

from __future__ import annotations

from .bench import (
    DEFAULT_MARK_I_BENCH,
    PHI,
    BenchMixin,
    MarkIBenchSpec,
    build_keystone_plate_model,
)
from .cad import (
    OPTICAL_CENTER_Z_MM,
    CadMixin,
    SolidMesh,
    build_mark_i_cad_assembly,
    export_cad_package,
)
from .cad_render import render_cad_studio_png
from .cli import run_cli
from .design import (
    MARK_I_BOM,
    BomItem,
    DesignMixin,
    export_bench_blueprint_svg,
    render_bench_blueprint_svg,
)
from .elementarium import Elementarium
from .optics import (
    OpticsMixin,
    birefringent_transmission,
    brewster_plate_s_reflectance_exact,
    brewster_s_reflectance_exact,
    equilateral_prism_deviation_deg,
    fresnel_reflectance,
    fused_silica_abbe_vd,
    fused_silica_sellmeier_n,
    paraxial_blur_mm,
)
from .plates import (
    DAG_EDGES,
    DAG_NODES,
    PRIMER_PLATES,
    PlatesMixin,
    PrimerPlate,
    build_p1_harmonic_model,
    build_p2_quadrance_model,
    build_p3_brewster_model,
    build_p4_birefringent_model,
    build_p5_dag_seed_model,
    build_plate_model,
    export_all_plates,
    export_plate_svg,
    export_prototype_data_js,
    render_keystone_svg,
    render_plate_svg,
)
from .sphinx_ext import VALID_PRESETS, render_viewer_html
from .tiers import (
    FUSED_SILICA_ND,
    TIERS,
    OpticalTier,
    TiersMixin,
    brewster_spread,
)

__version__ = "0.1.1"

__all__ = [
    "DAG_EDGES",
    "DAG_NODES",
    "DEFAULT_MARK_I_BENCH",
    "FUSED_SILICA_ND",
    "MARK_I_BOM",
    "OPTICAL_CENTER_Z_MM",
    "PHI",
    "PRIMER_PLATES",
    "TIERS",
    "VALID_PRESETS",
    "BenchMixin",
    "BomItem",
    "CadMixin",
    "DesignMixin",
    "Elementarium",
    "MarkIBenchSpec",
    "OpticalTier",
    "OpticsMixin",
    "PlatesMixin",
    "PrimerPlate",
    "SolidMesh",
    "TiersMixin",
    "__version__",
    "birefringent_transmission",
    "brewster_plate_s_reflectance_exact",
    "brewster_s_reflectance_exact",
    "brewster_spread",
    "build_keystone_plate_model",
    "build_mark_i_cad_assembly",
    "build_p1_harmonic_model",
    "build_p2_quadrance_model",
    "build_p3_brewster_model",
    "build_p4_birefringent_model",
    "build_p5_dag_seed_model",
    "build_plate_model",
    "equilateral_prism_deviation_deg",
    "export_all_plates",
    "export_bench_blueprint_svg",
    "export_cad_package",
    "export_plate_svg",
    "export_prototype_data_js",
    "fresnel_reflectance",
    "fused_silica_abbe_vd",
    "fused_silica_sellmeier_n",
    "paraxial_blur_mm",
    "render_bench_blueprint_svg",
    "render_cad_studio_png",
    "render_keystone_svg",
    "render_plate_svg",
    "render_viewer_html",
    "run_cli",
]
