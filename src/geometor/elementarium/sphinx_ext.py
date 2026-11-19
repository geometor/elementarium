"""Sphinx extension providing the ``.. elementarium-3d::`` interactive component directive."""

from __future__ import annotations

import html
from typing import ClassVar, Protocol

VALID_PRESETS: tuple[str, ...] = (
    "full_bench",
    "rail_mk1_01",
    "station_z0",
    "station_z1",
    "station_z2",
    "station_z3",
    "station_z4",
    "prism_60",
)

VALID_MODES: tuple[str, ...] = (
    "cold_boot",
    "prismatic_spectrum",
    "wave_rotor",
    "kinematic_assembly",
    "manual",
)

PRESET_LABELS: dict[str, str] = {
    "full_bench": "Mark I Optical Bench • Full Assembly (Z0–Z4)",
    "rail_mk1_01": "MK1-01 • Golden Kinematic V-Groove Rail",
    "station_z0": "Station Z0 • MK1-02 Carrier & Plate 0 Vesica Keystone",
    "station_z1": "Station Z1 • MK1-03 Slip-Ring & L1 Singlet Collimator",
    "station_z2": "Station Z2 • MK1-04 Bronze/ZrO₂ Rotary Reticle Stage",
    "station_z3": "Station Z3 • MK1-08 Open-Top Crossed Brewster Analyzer",
    "station_z4": "Station Z4 • MK1-10 Ground-Silica Projection Screen",
    "prism_60": "Euclid I.1 • 60° Fused-Silica Dispersion Prism & Fraunhofer Spectrum",
}


class SphinxAppProtocol(Protocol):
    """Structural protocol for Sphinx ``Application`` registration."""

    def add_directive(self, name: str, cls: type[object]) -> None:
        """Register a custom Docutils directive."""

    def add_css_file(self, filename: str) -> None:
        """Register a static stylesheet."""

    def add_js_file(self, filename: str) -> None:
        """Register a static JavaScript file."""


def _choice_preset(argument: str | None) -> str:
    val = (argument or "full_bench").strip().lower()
    if val not in VALID_PRESETS:
        valid = ", ".join(VALID_PRESETS)
        msg = f"Unknown elementarium-3d preset '{val}'. Expected one of: {valid}"
        raise ValueError(msg)
    return val


def _choice_mode(argument: str | None) -> str:
    val = (argument or "cold_boot").strip().lower()
    if val not in VALID_MODES:
        valid = ", ".join(VALID_MODES)
        msg = f"Unknown elementarium-3d mode '{val}'. Expected one of: {valid}"
        raise ValueError(msg)
    return val


def render_viewer_html(
    preset: str = "full_bench",
    *,
    mode: str = "cold_boot",
    height: str = "640px",
    compact: bool = False,
    explode: int = 0,
    title: str | None = None,
) -> str:
    """Render HTML mount markup for an interactive 3D Elementarium component viewer.

    Args:
        preset: Initial component or bench preset key.
        mode: Initial activity animation mode.
        height: CSS viewport height when inline in RST prose.
        compact: If True, render a compact inline component card (expandable via ``F``).
        explode: Initial kinematic explode percentage ``0..100``.
        title: Optional custom header label for compact cards.

    Returns:
        HTML string mounted automatically by ``elementarium-3d.js``.
    """
    p_key = _choice_preset(preset)
    m_key = _choice_mode(mode)
    clamped_explode = max(0, min(100, int(explode)))
    safe_height = html.escape(height.strip(), quote=True)
    resolved_title = html.escape(title or PRESET_LABELS[p_key], quote=True)
    compact_cls = " is-compact" if compact else ""
    compact_attr = "true" if compact else "false"

    return (
        f'<section class="elementarium-3d-studio{compact_cls}" '
        f'data-preset="{p_key}" '
        f'data-mode="{m_key}" '
        f'data-height="{safe_height}" '
        f'data-compact="{compact_attr}" '
        f'data-explode="{clamped_explode}" '
        f'data-title="{resolved_title}" '
        f'aria-label="{resolved_title}">'
        '<div class="elem3d-noscript">'
        f"Interactive 3D Component Viewer: {resolved_title} (requires WebGL / JavaScript)."
        "</div>"
        "</section>"
    )


def setup(app: SphinxAppProtocol) -> dict[str, object]:
    """Register ``.. elementarium-3d::`` directive and static CSS/JS assets in Sphinx."""
    from docutils import nodes  # type: ignore[import-not-found]
    from docutils.parsers.rst import Directive, directives  # type: ignore[import-not-found]

    class Elementarium3DDirective(Directive):  # type: ignore[misc]
        """Sphinx RST directive ``.. elementarium-3d:: [preset]``."""

        required_arguments: ClassVar[int] = 0
        optional_arguments: ClassVar[int] = 1
        final_argument_whitespace: ClassVar[bool] = False
        has_content: ClassVar[bool] = False
        option_spec: ClassVar[dict[str, object]] = {
            "mode": _choice_mode,
            "height": directives.unchanged,
            "compact": directives.flag,
            "explode": directives.nonnegative_int,
            "title": directives.unchanged,
        }

        def run(self) -> list[object]:
            """Emit raw HTML container hydrated by ``elementarium-3d.js``."""
            preset = _choice_preset(self.arguments[0]) if self.arguments else "full_bench"
            compact = "compact" in self.options
            default_height = "440px" if compact else "640px"
            html_block = render_viewer_html(
                preset,
                mode=str(self.options.get("mode", "wave_rotor" if compact else "cold_boot")),
                height=str(self.options.get("height", default_height)),
                compact=compact,
                explode=int(self.options.get("explode", 0)),
                title=self.options.get("title"),
            )
            return [nodes.raw("", html_block, format="html")]

    app.add_directive("elementarium-3d", Elementarium3DDirective)
    app.add_css_file("css/elementarium-3d.css")
    app.add_js_file("fabrication/mark_i_cad_mesh.js")
    app.add_js_file("js/elementarium-3d.js")
    return {
        "version": "0.1.1",
        "parallel_read_safe": True,
        "parallel_write_safe": True,
    }
