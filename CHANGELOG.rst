=========
changelog
=========

:project: geometor.elementarium

0.2.0
-----
*2026-11-29*

- **added**: Full **Mark I Engineering Design & Virtual Optical Bench** (``design.py``, ``optics.py``, ``plates.py`` P0–P5 exact symbolic models, interactive HTML/JS bench simulator with multipass WebGL2 chromatic Sellmeier refraction, volumetric rainbow dispersion, and Fraunhofer prism shader).
- **added**: Watertight **3D CAD / STL Fabrication Kit** (``cad.py``, ``cad_render.py``, ``model_3d/build_ingetrazo_mark_i.py``, ``model_3d/freecad_mark_i.py``, binary ``.stl`` / ``.obj`` / ``.mtl`` assemblies, and Z-buffered studio renders) paired with the ``.. elementarium-3d::`` Sphinx viewer directive (``sphinx_ext.py``) featuring ``F``-key theater mode.
- **changed**: Standardized ``README.md`` with medallion branding, refreshed Foundation HTML+CSS social banners, and rebuilt clean documentation with ``photon-platform/publish`` ``v0.6.0``.

0.1.1
-----
*2026-11-15*

- Ensure canonical GEOMETOR ``logo.png`` and ``favicon.ico`` brand assets are provisioned in ``docsrc/_static/`` and rendered in site headers and browser tabs.

0.1.0
-----

:init: 2026.318
:merge:
:pub: 2026-11-14

- Initialize ``geometor.elementarium`` architecture and Sphinx technical specification.
- Define the 4-tier passive fused-silica (:math:`\text{SiO}_2`) optical bootstrap stack (``T0`` Pinhole/Caustic, ``T1`` Collimated Reticle, ``T2`` Brewster Birefringence, ``T3`` Combinatorial & Machine Cold-Boot).
- Specify the **Mark I Desktop Optical Prototype** (``50 mm x 50 mm`` reticle standard, :math:`\theta_B \approx 55.57^\circ` Brewster polarizer stage, golden-proportioned rail).
- Implement exact float-free ``geometor.model`` construction and 1:1 SVG reticle mask exporter for ``Plate 0`` (*Vesica Keystone*).
