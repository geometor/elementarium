"""FreeCAD Parametric Maker Component for Elementarium Mark I (`phi-WORKS/maker` pattern).

Constructs exact B-Rep solids (`.FCStd` and `.step`) for the Mark I Golden Kinematic
Optical Rail and optical carriers when executed inside FreeCAD (`freecadcmd`).
"""

from __future__ import annotations

import math
import os


def create_component(doc: object, origin: object = None) -> object:
    """Create the parametric Mark I assembly inside a FreeCAD document.

    Args:
        doc: Active ``FreeCAD.Document`` instance.
        origin: Optional ``FreeCAD.Vector`` base offset.

    Returns:
        Top-level ``App::Part`` group containing the Mark I B-Rep features.
    """
    import FreeCAD  # type: ignore[import-not-found]
    import Part  # type: ignore[import-not-found]

    if origin is None:
        origin = FreeCAD.Vector(0, 0, 0)

    grp = doc.addObject("App::Part", "Elementarium_Mark_I")  # type: ignore[attr-defined]
    grp.Label = "Elementarium Mark I Optical Bench"

    phi = (1.0 + math.sqrt(5.0)) / 2.0
    u = 20.0
    z_opt = 64.0

    # 1. MK1-01 Golden Kinematic Rail (180 x 80 x 24 mm with 90-deg central V-groove)
    rail_pts = [
        FreeCAD.Vector(-40, -20, 0),
        FreeCAD.Vector(40, -20, 0),
        FreeCAD.Vector(40, -20, 21),
        FreeCAD.Vector(37, -20, 24),
        FreeCAD.Vector(10, -20, 24),
        FreeCAD.Vector(0, -20, 14),
        FreeCAD.Vector(-10, -20, 24),
        FreeCAD.Vector(-37, -20, 24),
        FreeCAD.Vector(-40, -20, 21),
        FreeCAD.Vector(-40, -20, 0),
    ]
    rail_wire = Part.makePolygon(rail_pts)
    rail_shape = Part.Face(rail_wire).extrude(FreeCAD.Vector(0, 180, 0))
    rail_shape.translate(origin)
    rail_feat = doc.addObject("Part::Feature", "MK1_01_Golden_Rail")  # type: ignore[attr-defined]
    rail_feat.Shape = rail_shape
    grp.addObject(rail_feat)

    # 2. Quartz Reticles at Z0 (0 mm) and Z2 (u*phi^2 = 52.361 mm)
    for tag, y_pos in (("P0_Keystone", 0.0), ("R2_Reticle", u * (phi**2))):
        plate = Part.makeBox(50.0, 2.0, 50.0, FreeCAD.Vector(-25.0, y_pos - 1.0, z_opt - 25.0))
        plate.translate(origin)
        feat = doc.addObject("Part::Feature", f"Optic_{tag}")  # type: ignore[attr-defined]
        feat.Shape = plate
        grp.addObject(feat)

    # 3. L1 Singlet Lens at Z1 (u*phi = 32.361 mm)
    y1 = u * phi
    lens = Part.makeCylinder(
        19.05,
        4.4,
        FreeCAD.Vector(0.0, y1 - 2.2, z_opt),
        FreeCAD.Vector(0.0, 1.0, 0.0),
    )
    lens.translate(origin)
    l_feat = doc.addObject("Part::Feature", "Optic_L1_Singlet")  # type: ignore[attr-defined]
    l_feat.Shape = lens
    grp.addObject(l_feat)

    # 4. S4 Ground-Silica Screen at Z4 (u*phi^4 = 137.082 mm)
    y4 = u * (phi**4)
    scr = Part.makeBox(75.0, 2.0, 75.0, FreeCAD.Vector(-37.5, y4 - 1.0, z_opt - 37.5))
    scr.translate(origin)
    s_feat = doc.addObject("Part::Feature", "Optic_S4_Screen")  # type: ignore[attr-defined]
    s_feat.Shape = scr
    grp.addObject(s_feat)

    return grp


def build_standalone() -> None:
    """Export standalone ``elementarium_mark_i.FCStd`` and ``.step`` assembly."""
    import FreeCAD  # type: ignore[import-not-found]
    import Part  # type: ignore[import-not-found]

    doc = FreeCAD.newDocument("elementarium_mark_i")
    grp = create_component(doc)
    doc.recompute()
    out_dir = os.path.dirname(os.path.abspath(__file__))
    fcstd_path = os.path.join(out_dir, "elementarium_mark_i.FCStd")
    step_path = os.path.join(out_dir, "elementarium_mark_i.step")
    doc.saveAs(fcstd_path)
    Part.export([grp], step_path)
    print(f"Exported FreeCAD assembly: {fcstd_path} and {step_path}")
    FreeCAD.closeDocument("elementarium_mark_i")


if __name__ == "__main__":
    build_standalone()
    os._exit(0)
