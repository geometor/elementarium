:navigation: header
:order: 28
:nav_title: Primer

===================
Zero-Context Primer
===================

All six Mark I Primer plates (``P0``–``P5``) are constructed in ``geometor.model`` with **zero floating-point coordinates** and verified via Rational Trigonometry invariants prior to ``50 mm × 50 mm`` SVG mask serialization (:mod:`geometor.elementarium.plates`). No natural-language glyphs or Hindu-Arabic numerals appear on any plate.

Plate P0 (``T0``) — Vesica Keystone & Rail Gauge
------------------------------------------------

.. image:: /_static/plates/plate_0_keystone.svg
   :alt: Plate 0 Vesica Keystone Reticle
   :width: 320px
   :align: center

- **Number Field**: :math:`\mathbb{Q}(\sqrt{3}, \sqrt{5})` (:func:`~geometor.elementarium.bench.build_keystone_plate_model`).
- **Invariants**: :math:`Q(A,B) = Q(A,C) = 1`, equilateral vertex spread :math:`s = \frac{3}{4}`, bisector spread :math:`S = 1`, golden axial stops :math:`\Phi^{-1} = \frac{\sqrt{5}-1}{2}` and :math:`\Phi = \frac{1+\sqrt{5}}{2}` calibrating the Mark I kinematic rail.

Plate P1 (``T1``) — Collimation & Harmonic Cross-Ratio Lock
-----------------------------------------------------------

.. image:: /_static/plates/plate_1_harmonic.svg
   :alt: Plate 1 Complete Quadrangle Harmonic Reticle
   :width: 320px
   :align: center

- **Number Field**: :math:`\mathbb{Q}` (:func:`~geometor.elementarium.plates.build_p1_harmonic_model`).
- **Invariants**: Concentric Vernier focus circles paired with a straightedge-only complete quadrangle generating the exact projective harmonic conjugate :math:`(A, B; C, D) = -1` (:math:`A=-\frac{1}{2}, C=0, B=\frac{1}{4} \implies D=1`).

Plate P2 (``T1``) — Orthogonal Quadrance & Ratio Lattice
--------------------------------------------------------

.. image:: /_static/plates/plate_2_quadrance.svg
   :alt: Plate 2 Orthogonal Quadrance Reticle
   :width: 320px
   :align: center

- **Number Field**: :math:`\mathbb{Q}` (:func:`~geometor.elementarium.plates.build_p2_quadrance_model`).
- **Invariants**: Right triangle with leg quadrances :math:`Q_x : Q_y : Q_h = 9 : 16 : 25` (:math:`Q_x + Q_y = Q_h`), compass-dropped altitude :math:`[OH]` (:math:`S = 1`), and discrete aperture tallies establishing natural integers ``1..5``.

Plate P3 (``T1``) — The Brewster Polarization Key
-------------------------------------------------

.. image:: /_static/plates/plate_3_brewster.svg
   :alt: Plate 3 Brewster Orthogonality Reticle
   :width: 320px
   :align: center

- **Number Field**: :math:`\mathbb{Q}` (:func:`~geometor.elementarium.plates.build_p3_brewster_model`).
- **Invariants**: Incident ray at fused-silica slope :math:`n_D = \frac{2917}{2000}` (normal spread :math:`s_B = \frac{8\,508\,889}{12\,508\,889}`). Proves symbolically that the reflected and refracted rays satisfy :math:`S(\text{Refl}, \text{Refr}) = 1` (:math:`90^\circ`), giving a purely geometric construction of Brewster's angle without angular degrees.

Plate P4 (``T2``) — Dual-Azimuth Birefringent Canon
---------------------------------------------------

.. image:: /_static/plates/plate_4_birefringent.svg
   :alt: Plate 4 Dual-Azimuth Birefringent Waveplate
   :width: 320px
   :align: center

- **Number Field**: :math:`\mathbb{Q}\!\left(\sqrt{5}, \sqrt{10 - 2\sqrt{5}}\right)` (:func:`~geometor.elementarium.plates.build_p4_birefringent_model`).
- **Invariants**: Completely transparent under unpolarized ``T1`` light. Crossed Brewster analyzers reveal Ptolemy's inscribed pentagon & pentagram (:math:`Q_{\text{diag}}/Q_{\text{side}} = \phi^2`) on **Channel A** (:math:`\psi = 45^\circ`, ``280 nm``) and harmonic shells (``1:2:3:5``) on **Channel B** (:math:`\psi = 0^\circ`, ``560 nm``).

Plate P5 (``T3``) — Hexagonal DAG Seed & 49-Bit Fiduciary Matrix
----------------------------------------------------------------

.. image:: /_static/plates/plate_5_dag_seed.svg
   :alt: Plate 5 Hexagonal DAG Seed and 49-Bit Fiduciary Ring
   :width: 320px
   :align: center

- **Number Field**: :math:`\mathbb{Q}(\sqrt{3})` (:func:`~geometor.elementarium.plates.build_p5_dag_seed_model`).
- **Invariants**: Seven compass-stepped hexagonal lattice nodes encoding the Euclidean bootstrap dependency graph (``I.1``, ``I.2``, ``I.3``, ``I.9``, ``I.10``, ``I.11``, ``I.47``) surrounded by a 49-sector (:math:`7 \times 7`) binary adjacency ring with 11 active apertures matching the 11 interior chords.
