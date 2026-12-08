:navigation: header
:order: 25
:nav_title: Fabrication

====================
3D CAD & Fabrication
====================

The **Elementarium Mark I** mechanical chassis, dry zirconia rotary bearing, and fused-silica optical elements are parameterized directly from :class:`~geometor.elementarium.bench.MarkIBenchSpec` as watertight millimeter triangle meshes (:mod:`geometor.elementarium.cad`) rendered interactively via the ``.. elementarium-3d::`` directive (:mod:`geometor.elementarium.sphinx_ext`).

Interactive 3D Component & Prismatic Optical Studio
---------------------------------------------------

Select any component preset (**Full Bench**, **MK1-01 Rail**, **Z0 Keystone**, **Z1 Collimator**, **Z2 Rotary Stage**, **Z3 Brewster**, **Z4 Screen**, or **60° Prism**; keys ``1``–``8``), press ``P`` to toggle **Euclid I.1 60° Prismatic Dispersion** (WebGL2 multipass Sellmeier chromatic refraction + additive volumetric rainbow fan + Fraunhofer solar lines), or press ``F`` to pop out into full-screen **Theater Mode**:

.. elementarium-3d:: full_bench
   :mode: cold_boot
   :height: 650px

Assembled & Exploded Studio Plates
----------------------------------

Z-buffered studio plates rendered directly from :func:`~geometor.elementarium.cad_render.render_cad_studio_png` (`python -m geometor.elementarium build-cad`):

.. figure:: /_static/fabrication/mark_i_assembled_studio.png
   :alt: Elementarium Mark I Assembled 3D CAD Studio Render
   :align: center

   **Assembled Benchtop Configuration** (`explode = 0.0`): ``Z0`` *Vesica Keystone* (amber quartz, front-left) through ``Z1`` *Planoconvex Singlet Collimator*, ``Z2`` *Knurled Bronze/ZrO₂ Rotary Reticle Stage*, ``Z3`` *Open-Top Crossed Brewster U-Cradle* (:math:`55.564^\circ`), and ``Z4`` *Ground-Silica Projection Screen* (`137.082 mm`).

.. figure:: /_static/fabrication/mark_i_exploded_studio.png
   :alt: Elementarium Mark I Exploded Kinematic Kit 3D Render
   :align: center

   **Exploded Kinematic Fabrication Kit** (`explode = 1.0`): Drop-in V-groove assembly vectors onto the ``180 × 80 × 24 mm`` golden optical rail (`MK1-01`).

Watertight Binary ``.stl`` Fabrication Kit
------------------------------------------

All seven mechanical solids (stators, carriers, and rotatable Vernier rotor) are verified manifold watertight (:meth:`~geometor.elementarium.cad.SolidMesh.is_watertight`) in millimeter units for Track I benchtop prototyping (SLA photopolymer resin, SLS nylon, or 3-axis CNC 6061-T6 aluminum / black basalt), alongside the full multi-material `mark_i_assembly.obj <../_static/fabrication/mark_i_assembly.obj>`_:

.. list-table::
   :header-rows: 1
   :widths: 20 26 18 11 25

   * - Binary STL File
     - Component & Station
     - Envelope ``X × Y × Z``
     - Volume
     - Print / Machining Orientation
   * - `mk1_01_golden_rail.stl <../_static/fabrication/stl/mk1_01_golden_rail.stl>`_
     - ``MK1-01`` Golden Kinematic Rail (``Z0``–``Z4`` nibs)
     - ``80.0 × 180.0 × 25.2 mm``
     - ``326.05 cm³``
     - Flat on ``Z = 0`` datum base; zero supports required.
   * - `mk1_02_keystone_carrier.stl <../_static/fabrication/stl/mk1_02_keystone_carrier.stl>`_
     - ``MK1-02`` ``Z0`` Keystone Reticle Carrier (``0.000 mm``)
     - ``58.0 × 12.0 × 78.15 mm``
     - ``13.95 cm³``
     - Lay flat on ``+Y`` rear face for support-free aperture window.
   * - `mk1_03_collimator_mount.stl <../_static/fabrication/stl/mk1_03_collimator_mount.stl>`_
     - ``MK1-03`` ``Z1`` Singlet Slip-Ring (``32.361 mm``)
     - ``46.0 × 13.0 × 72.65 mm``
     - ``10.39 cm³``
     - Lay flat on ``+Y`` rear face for concentric ``Ø38.1 mm`` bore roundness.
   * - `mk1_04_rotary_reticle_stage.stl <../_static/fabrication/stl/mk1_04_rotary_reticle_stage.stl>`_
     - ``MK1-04`` ``Z2`` Stationary Rotary Saddle Stator
     - ``76.7 × 16.0 × 51.0 mm``
     - ``9.02 cm³``
     - Lay flat on ``+Y`` stator face; cradles the zirconia rotor race.
   * - `mk1_04_zro2_rotor.stl <../_static/fabrication/stl/mk1_04_zro2_rotor.stl>`_
     - ``MK1-04R`` ``Z2`` 16-Lobe Vernier Rotor Ring
     - ``67.6 × 8.4 × 67.6 mm``
     - ``9.88 cm³``
     - Print flat on ``-Y`` face; phosphor bronze or tough SLA resin.
   * - `mk1_08_brewster_cradle.stl <../_static/fabrication/stl/mk1_08_brewster_cradle.stl>`_
     - ``MK1-08`` ``Z3`` Open-Top Brewster U-Cradle (``84.721 mm``)
     - ``52.0 × 49.0 × 67.65 mm``
     - ``41.99 cm³``
     - Lay on ``-Y`` end face; open-top U-channel prints without internal supports.
   * - `mk1_10_screen_holder.stl <../_static/fabrication/stl/mk1_10_screen_holder.stl>`_
     - ``MK1-10`` ``Z4`` Ground-Silica Screen Frame (``137.082 mm``)
     - ``82.0 × 14.0 × 90.15 mm``
     - ``16.48 cm³``
     - Lay flat on ``+Y`` rear face; accepts ``75 × 75 × 2 mm`` silica diffuser.

Live Parametric CAD Bridges (IngeTrazo & FreeCAD)
-------------------------------------------------

In addition to standalone ``.stl`` and ``.obj`` generation via ``python -m geometor.elementarium build-cad``, the ``model_3d/`` directory provides live parametric builders for interactive CAD modeling and B-Rep STEP export:

1. **IngeTrazo 0.6.0 Live Bridge** (``model_3d/build_ingetrazo_mark_i.py``):
   Constructs a ``0.90 m`` granite optical table beside the ``1.70 m`` ``Engineer`` scale reference and populates ``Lab_Table``, ``MK1_Chassis``, ``MK1_Mounts``, and ``SiO2_Optics`` layers in real time over TCP port ``4763``:

   .. code-block:: bash

      # Start IngeTrazo -> AI -> Start bridge, then push the live Mark I assembly:
      python model_3d/build_ingetrazo_mark_i.py --live

2. **FreeCAD Parametric Maker Component** (``model_3d/freecad_mark_i.py``):
   Generates exact OpenCASCADE B-Rep solids (``elementarium_mark_i.FCStd`` and ISO 10303-21 ``elementarium_mark_i.step``) for CNC toolpath CAM:

   .. code-block:: bash

      freecadcmd model_3d/freecad_mark_i.py
