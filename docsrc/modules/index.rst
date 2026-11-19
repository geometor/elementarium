:navigation: header
:order: 95
:nav_title: Modules

=======
Modules
=======

``geometor.elementarium`` follows the GEOMETOR Mixin Architecture, separating optical tier definitions, Fresnel/Jones physics, mechanical CAD/BOM design, Mark I bench geometry, and exact Primer reticle synthesis:

- :mod:`geometor.elementarium` — Public package interface exporting :class:`~geometor.elementarium.elementarium.Elementarium` and all exact symbolic builders and optical solvers.
- :mod:`geometor.elementarium.tiers` — :class:`~geometor.elementarium.tiers.OpticalTier` specifications, exact fused-silica Brewster spread (:func:`~geometor.elementarium.tiers.brewster_spread`), and :class:`~geometor.elementarium.tiers.TiersMixin`.
- :mod:`geometor.elementarium.optics` — Exact rational Brewster s-reflectances (:func:`~geometor.elementarium.optics.brewster_s_reflectance_exact`, :func:`~geometor.elementarium.optics.brewster_plate_s_reflectance_exact`), general Fresnel equations (:func:`~geometor.elementarium.optics.fresnel_reflectance`), Jones birefringence (:func:`~geometor.elementarium.optics.birefringent_transmission`), paraxial blur (:func:`~geometor.elementarium.optics.paraxial_blur_mm`), and :class:`~geometor.elementarium.optics.OpticsMixin`.
- :mod:`geometor.elementarium.bench` — :class:`~geometor.elementarium.bench.MarkIBenchSpec` golden-station rail geometry (:math:`z_k = u\phi^k`), exact ``Plate 0`` Keystone builder (:func:`~geometor.elementarium.bench.build_keystone_plate_model`), and :class:`~geometor.elementarium.bench.BenchMixin`.
- :mod:`geometor.elementarium.design` — 11-item Mark I Bill of Materials (:data:`~geometor.elementarium.design.MARK_I_BOM`), dimensioned CAD blueprint SVG generator (:func:`~geometor.elementarium.design.export_bench_blueprint_svg`), and :class:`~geometor.elementarium.design.DesignMixin`.
- :mod:`geometor.elementarium.plates` — Exact float-free ``geometor.model`` builders for ``P0``–``P5`` (:func:`~geometor.elementarium.plates.build_plate_model`), ``50 mm × 50 mm`` reticle SVG exporters (:func:`~geometor.elementarium.plates.export_all_plates`), and Virtual Prototype data bundler (:func:`~geometor.elementarium.plates.export_prototype_data_js`).
- :mod:`geometor.elementarium.cad` — Watertight millimeter 3D mesh generator (:class:`~geometor.elementarium.cad.SolidMesh`, :func:`~geometor.elementarium.cad.build_mark_i_cad_assembly`), binary ``.stl`` / Wavefront ``.obj`` exporter (:func:`~geometor.elementarium.cad.export_cad_package`), and :class:`~geometor.elementarium.cad.CadMixin`.
- :mod:`geometor.elementarium.cad_render` — Z-buffered 3D studio PNG renderer (:func:`~geometor.elementarium.cad_render.render_cad_studio_png`) for assembled and exploded kinematic hardware views.
- :mod:`geometor.elementarium.sphinx_ext` — Sphinx extension registering the ``.. elementarium-3d::`` RST directive (:func:`~geometor.elementarium.sphinx_ext.setup`, :func:`~geometor.elementarium.sphinx_ext.render_viewer_html`) for interactive WebGL component inspection and ``F``-key full-screen Theater Mode.
- :mod:`geometor.elementarium.cli` — Rich command-line interface (``status``, ``tiers``, ``plates``, ``bom``, ``prototype``, ``build-cad``, ``export-masks --all``).
