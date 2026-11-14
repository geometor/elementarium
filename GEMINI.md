# GEOMETOR Elementarium (`geometor-elementarium`)

Passive optical archive, zero-context geometric bootstrap canon, and **Mark I Desktop Optical Prototype** specification for $100,000$-year ($10^5\text{ yr}$) knowledge preservation in fused silica ($\text{SiO}_2$).

## Architectural Posture & Tone

All specifications, documentation, code, optical tolerances, and recovery logs in `geometor/elementarium` treat the Elementarium strictly as an active, real-world physical engineering and epistemological archival program. Maintain rigorous optical, metrological, and exact symbolic (`geometor.model`) discipline throughout:

1. **100% Exact Symbolic Geometry**: Every reticle mask, aperture coordinate, and optical rail ratio in `geometor.model.Model` uses exact SymPy algebraic expressions (`sp.Rational`, `sp.sqrt`, $\phi = \frac{1 + \sqrt{5}}{2}$)—never inject `float` or `sp.Float` into `Model`. Numeric millimeter evaluation occurs strictly at the final SVG/CAD/JSON serialization boundary.
2. **Mixin Architecture (`STANDARDS.md`)**: `Elementarium` composes `TiersMixin` (`tiers.py`), `BenchMixin` (`bench.py`), `OpticsMixin` (`optics.py`), `DesignMixin` (`design.py`), `PlatesMixin` (`plates.py`), and `CadMixin` (`cad.py`).
3. **Optical Ground Truth**: Ground all physical calculations in real fused-silica ($\text{SiO}_2$) constants ($n_D = \frac{2917}{2000} = 1.4585$, exact Brewster spread $s_B = \frac{8508889}{12508889}$, exact single-face $R_s(\theta_B) = \left(\frac{n_D^2-1}{n_D^2+1}\right)^2$, and Jones phase retardance).

## Key Modules, 3D CAD & Virtual Prototype

- `src/geometor/elementarium/tiers.py` — `OpticalTier` specification and `TiersMixin` defining the 4 passive optical strata (`T0`–`T3`).
- `src/geometor/elementarium/optics.py` — Exact rational Brewster s-reflectances, general Fresnel equations, spectral Jones birefringence, paraxial defocus blur, and `OpticsMixin`.
- `src/geometor/elementarium/bench.py` — `MarkIBenchSpec` ($z_k = u\phi^k$ across `Z0`..`Z4`), `BenchMixin`, and `build_keystone_plate_model()`.
- `src/geometor/elementarium/design.py` — 11-item Mark I Bill of Materials (`MARK_I_BOM`), multi-view CAD blueprint SVG exporter (`export_bench_blueprint_svg`), and `DesignMixin`.
- `src/geometor/elementarium/plates.py` — Exact float-free `geometor.model` builders for `P0`–`P5`, `50 × 50 mm` reticle SVG exporters, and Virtual Prototype data bundler (`export_prototype_data_js`).
- `src/geometor/elementarium/cad.py` & `cad_render.py` — Watertight millimeter 3D mesh builder (`SolidMesh`, `build_mark_i_cad_assembly`), binary `.stl` + `.obj`/`.mtl` exporter (`export_cad_package`), and Z-buffered 3D studio PNG renderer (`render_cad_studio_png`).
- `model_3d/` — Live IngeTrazo 0.6.0 bridge builder (`build_ingetrazo_mark_i.py --live`) and FreeCAD parametric B-Rep Maker component (`freecad_mark_i.py`).
- `docsrc/_static/simulator/index.html` & `docsrc/_static/fabrication/cad_viewer.html` — Interactive 3D Virtual Optical Bench and Exploded 3D CAD / STL Inspector.

## Verification Gates (Offline Sandbox)

```bash
/home/phi/PROJECTS/geometor/.venv/bin/python -m pytest
/home/phi/.local/bin/ruff check src tests demos model_3d
/home/phi/.local/bin/publish build
```
