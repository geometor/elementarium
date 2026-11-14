"""Command-line interface for GEOMETOR Elementarium."""

from __future__ import annotations

import argparse
from pathlib import Path
from typing import Sequence

from rich.console import Console
from rich.table import Table

from .cad_render import render_cad_studio_png
from .elementarium import Elementarium


def build_parser() -> argparse.ArgumentParser:
    """Build argument parser for the ``elementarium`` CLI."""
    parser = argparse.ArgumentParser(
        prog="elementarium",
        description=(
            "Elementarium optical specification, Mark I Desktop Prototype BOM/CAD, "
            "and Virtual Prototype asset builder."
        ),
    )
    sub = parser.add_subparsers(dest="command")

    sub.add_parser("status", help="Display Mark I Desktop Prototype optical summary")
    sub.add_parser("tiers", help="Inspect the 4-tier passive optical bootstrap stack")
    sub.add_parser("plates", help="List the Mark I Primer plate sequence (P0-P5)")
    sub.add_parser("bom", help="Display the 11-item Mark I Bill of Materials")
    sub.add_parser("prototype", help="Show Virtual Prototype console path and optical telemetry")

    cad_cmd = sub.add_parser(
        "build-cad",
        help="Generate watertight 3D .stl kit, .obj/.mtl assembly, web CAD mesh, and studio PNGs",
    )
    cad_cmd.add_argument(
        "-o",
        "--output-dir",
        type=Path,
        default=Path("docsrc/_static/fabrication"),
        help="Target directory for 3D CAD fabrication package",
    )
    cad_cmd.add_argument(
        "--no-renders",
        action="store_true",
        help="Skip rendering shaded studio PNG plates",
    )

    exp = sub.add_parser(
        "export-masks",
        help="Export 1:1 50mm x 50mm SVG reticle mask for Plate 0 (or --all for P0-P5)",
    )
    exp.add_argument(
        "-o",
        "--output",
        type=Path,
        default=Path("docsrc/_static/plates/plate_0_keystone.svg"),
        help="Output SVG file path when exporting Plate 0",
    )
    exp.add_argument(
        "--all",
        action="store_true",
        help="Export all 6 plates (P0-P5), CAD blueprint SVG, and simulator mark_i_data.js",
    )
    return parser


def run_cli(argv: Sequence[str] | None = None) -> int:
    """Execute the ``elementarium`` CLI and return an exit status code.

    Args:
        argv: Optional command-line argument sequence; defaults to ``sys.argv[1:]``.

    Returns:
        Zero on clean execution.
    """
    parser = build_parser()
    args = parser.parse_args(argv)
    cmd = args.command or "status"

    elem = Elementarium()
    console = Console()

    if cmd == "status":
        bench = elem.bench
        metrics = elem.brewster_metrics()
        table = Table(title="Elementarium — Mark I Desktop Optical Prototype")
        table.add_column("Parameter", style="cyan")
        table.add_column("Exact / Symbolic", style="green")
        table.add_column("Bench Metric", style="yellow")
        table.add_row("Substrate", "SiO2 (UV Fused Silica)", f"n_D = {float(bench.refractive_index):.4f}")
        table.add_row(
            "Kinematic Rail",
            f"{bench.rail_length_mm} mm Base",
            "180.0 x 80.0 x 24.0 mm",
        )
        table.add_row(
            "Reticle Standard",
            f"{bench.reticle_size_mm} x {bench.reticle_size_mm}",
            f"{float(bench.reticle_size_mm):.1f} mm x {float(bench.reticle_size_mm):.1f} mm",
        )
        table.add_row("Z0: P0 Keystone", "0", "0.000 mm")
        table.add_row(
            "Z1: L1 Collimator (u * phi)",
            str(bench.collimator_station_mm),
            f"{float(bench.collimator_station_mm.evalf()):.3f} mm",
        )
        table.add_row(
            "Z2: Reticle Stage (u * phi^2)",
            str(bench.reticle_station_mm),
            f"{float(bench.reticle_station_mm.evalf()):.3f} mm",
        )
        table.add_row(
            "Z3: Brewster Stage (u * phi^3)",
            str(bench.analyzer_station_mm),
            f"{float(bench.analyzer_station_mm.evalf()):.3f} mm",
        )
        table.add_row(
            "Z4: Silica Screen (u * phi^4)",
            str(bench.screen_station_mm),
            f"{float(bench.screen_station_mm.evalf()):.3f} mm",
        )
        table.add_row(
            "Brewster Incidence",
            f"s_B = {bench.brewster_spread}",
            f"{bench.brewster_angle_deg:.3f} deg (2-Face R_s = {metrics['r_s_plate_pct']}%)",
        )
        console.print(table)
        return 0

    if cmd == "tiers":
        table = Table(title="Four-Tier Passive Optical Bootstrap Stack")
        table.add_column("Tier", style="bold cyan")
        table.add_column("Name", style="white")
        table.add_column("Illumination", style="yellow")
        table.add_column("Role", style="green")
        for tier in elem.tiers:
            table.add_row(tier.tier_id, tier.name, tier.illumination, tier.information_role)
        console.print(table)
        return 0

    if cmd == "plates":
        table = Table(title="Mark I Desktop Prototype — Primer Plates (P0-P5)")
        table.add_column("Plate", style="bold cyan")
        table.add_column("Tier", style="magenta")
        table.add_column("Title", style="white")
        table.add_column("Bootstrap Concept", style="green")
        for plate in elem.plates:
            table.add_row(plate.plate_id, plate.tier_id, plate.title, plate.bootstrap_concept)
        console.print(table)
        return 0

    if cmd == "bom":
        table = Table(title="Mark I Desktop Prototype — Engineering Bill of Materials")
        table.add_column("Part ID", style="bold cyan")
        table.add_column("Station", style="yellow")
        table.add_column("Component", style="white")
        table.add_column("Qty", justify="right", style="magenta")
        table.add_column("Material & Spec", style="green")
        for item in elem.bom:
            table.add_row(
                item.part_id,
                item.station,
                item.name,
                str(item.qty),
                f"{item.material} ({item.dimensions})",
            )
        console.print(table)
        return 0

    if cmd == "prototype":
        sim_html = Path("docsrc/_static/simulator/index.html").resolve()
        cad_html = Path("docsrc/_static/fabrication/cad_viewer.html").resolve()
        docs_html = Path("docs/_static/simulator/index.html").resolve()
        console.print("[bold cyan]Elementarium Mark I — Prototype Consoles[/bold cyan]")
        console.print(f"  Optical Bench  : file://{sim_html}")
        console.print(f"  3D CAD & STL   : file://{cad_html}")
        if docs_html.is_file():
            console.print(f"  Compiled Docs  : file://{docs_html}")
        return 0

    if cmd == "build-cad":
        out_dir: Path = args.output_dir
        written = elem.export_cad_files(out_dir)
        stl_count = sum(1 for k in written if k.startswith("mk1_"))
        console.print(f"[green]Exported {stl_count} watertight binary .stl parts ->[/green] {out_dir / 'stl'}")
        console.print(f"[green]Exported Wavefront assembly              ->[/green] {written['obj']}")
        console.print(f"[green]Exported interactive 3D CAD mesh bundle ->[/green] {written['js']}")
        if not args.no_renders:
            p_asm = render_cad_studio_png(out_dir / "mark_i_assembled_studio.png", explode=0.0)
            p_exp = render_cad_studio_png(
                out_dir / "mark_i_exploded_studio.png",
                explode=1.0,
                yaw_deg=54.0,
                pitch_deg=26.0,
            )
            console.print(f"[green]Rendered assembled 3D studio plate      ->[/green] {p_asm}")
            console.print(f"[green]Rendered exploded 3D studio plate       ->[/green] {p_exp}")
        return 0

    if cmd == "export-masks":
        if args.all:
            plates_written = elem.export_all_plate_svgs(Path("docsrc/_static/plates"))
            bp_written = elem.export_blueprint_svg(Path("docsrc/_static/design/mark_i_blueprint.svg"))
            js_written = elem.export_simulator_bundle(Path("docsrc/_static/simulator/mark_i_data.js"))
            console.print(f"[green]Exported {len(plates_written)} reticle SVGs[/green]")
            console.print(f"[green]Exported CAD blueprint :[/green] {bp_written}")
            console.print(f"[green]Exported simulator data:[/green] {js_written}")
            return 0
        written = elem.export_keystone_svg(args.output)
        console.print(f"[green]Exported 1:1 reticle SVG:[/green] {written}")
        return 0

    return 0
