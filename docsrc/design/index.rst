:navigation: header
:order: 15
:nav_title: Design

========================
Engineering Design & BOM
========================

This specification defines the mechanical datum, optical ray budget, dielectric polarization physics, and Bill of Materials for fabricating the **Elementarium Mark I** benchtop prototype.

Mechanical Layout & Golden Kinematic Datum
------------------------------------------

.. image:: /_static/design/mark_i_blueprint.svg
   :alt: Elementarium Mark I Side Elevation and Brewster Orthogonality Blueprint
   :align: center

The Mark I chassis consists of a monolithic ``180.0 × 80.0 × 24.0 mm`` baseplate (fine-grain black basalt or hard-anodized 6061-T6 aluminum) machined with a central :math:`90^\circ` kinematic V-groove along the optical :math:`Z`-axis.

Rather than relying on arbitrary metric intervals, all five optical stations follow the exact golden geometric progression seeded by the ``Plate 0`` Vesica aperture chord :math:`u = |AB| = 20.000\text{ mm}`:

.. list-table::
   :header-rows: 1
   :widths: 12 24 28 36

   * - Station
     - Exact Algebraic :math:`z_k`
     - Metric Position (``±0.02 mm``)
     - Mounted Optical Assembly
   * - ``Z0``
     - :math:`0`
     - ``0.000 mm``
     - ``Plate 0`` (*Vesica Keystone*) entrance aperture mask.
   * - ``Z1``
     - :math:`u\phi = 10 + 10\sqrt{5}`
     - ``32.361 mm``
     - ``L1`` Uncoated UV fused-silica planoconvex singlet (:math:`f = 32.36\text{ mm}`).
   * - ``Z2``
     - :math:`u\phi^2 = 30 + 10\sqrt{5}`
     - ``52.361 mm``
     - ``R2`` Zirconia (:math:`\text{ZrO}_2`) dry rotary seat holding ``50 × 50 mm`` reticles.
   * - ``Z3``
     - :math:`u\phi^3 = 40 + 20\sqrt{5}`
     - ``84.721 mm``
     - ``B3`` Dual fused-silica Brewster reflector/analyzer cradle (:math:`55.564^\circ`).
   * - ``Z4``
     - :math:`u\phi^4 = 60 + 30\sqrt{5}`
     - ``137.082 mm``
     - ``S4`` Diamond-lapped ``75 × 75 mm`` translucent fused-silica diffuser screen.

Because :math:`z_{k} + z_{k+1} = z_{k+2}` (:math:`20.000 + 32.361 = 52.361\text{ mm}`, :math:`32.361 + 52.361 = 84.721\text{ mm}`, :math:`52.361 + 84.721 = 137.082\text{ mm}`), every station spacing on the chassis is self-verifying with a pair of dividers directly from ``Plate 0``.

.. elementarium-3d:: station_z1
   :mode: cold_boot
   :compact:
   :height: 410px
   :title: Station Z1 • MK1-03 Slip-Ring & Curved Planoconvex Singlet Sliding to u·φ = 32.361 mm (Press F for Full Screen)

Optical Ray & Dielectric Polarization Budget
--------------------------------------------

1. **Paraxial Collimation & Defocus Envelope**:
   With ``L1`` removed (``T0`` mode), broadband illumination from a ``1.2 mm`` entrance pinhole diverges across the ``84.721 mm`` reticle-to-screen drift, yielding a geometric circle of confusion :math:`\text{CoC} \approx 2.8\text{ mm}`—sufficient to project macro-apertures on ``Plate 0`` while washing out ``1.5 um`` ``T1`` reticle features. Seating ``L1`` into the ``Z1`` (:math:`u\phi = 32.361\text{ mm}`) detent collapses the beam divergence below ``0.04 mm`` CoC, snapping ``P1``–``P5`` into sharp focus.

2. **All-Glass Brewster Polarizer Throughput**:
   At exact Brewster incidence (:math:`\tan\theta_B = n_D = \frac{2917}{2000}`, spread :math:`s_B = \frac{8\,508\,889}{12\,508\,889}`, :math:`\theta_B \approx 55.564^\circ`), p-polarized reflection vanishes identically (:math:`R_p = 0`) at **both** the front air-to-silica interface and the rear silica-to-air interface (since :math:`\theta_t = 90^\circ - \theta_B` satisfies :math:`\tan\theta_t = 1/n_D`). Single-surface and two-surface incoherent s-reflectances are strictly rational:

   .. math::

      R_s(\theta_B) = \left(\frac{n_D^2 - 1}{n_D^2 + 1}\right)^2 = \frac{20\,330\,080\,014\,321}{156\,472\,304\,014\,321} \approx 12.9928\%

   .. math::

      R_{s,\text{plate}}(\theta_B) = \frac{2 R_s}{1 + R_s} = \frac{20\,330\,080\,014\,321}{88\,401\,192\,014\,321} \approx 22.9975\%

   Two sequential Brewster plates yield :math:`(0.229975)^2 \approx 5.29\%` pure s-polarized optical throughput in parallel alignment (:math:`\alpha_A = 0^\circ`) and :math:`> 10^4 : 1` extinction when crossed (:math:`\alpha_A = 90^\circ`)—readily visible in normal room darkness with a ``100 lm`` bench LED or direct solar heliostat beam.

   .. elementarium-3d:: station_z3
      :mode: wave_rotor
      :compact:
      :height: 410px
      :title: Station Z3 • MK1-08 Open-Top Brewster U-Cradle & 90° s-Wave Ejection at 55.564° (Press F for Full Screen)

3. **Spectral Jones Retardance (Tier 2 Waveplates)**:
   For a uniaxial birefringent domain on ``Plate 4`` with slow-axis azimuth :math:`\psi` and optical path difference :math:`\Delta\text{OPD} = \Delta n \cdot d`, transmitted intensity at wavelength :math:`\lambda` under analyzer azimuth :math:`\alpha_A` obeys:

   .. math::

      I(\lambda; \psi, \Delta\text{OPD}, \alpha_A) = \cos^2\alpha_A - \sin(2\psi)\sin\big(2(\psi - \alpha_A)\big)\sin^2\!\left(\frac{\pi\,\Delta\text{OPD}}{\lambda}\right)

   - Under unpolarized light or :math:`\Delta\text{OPD} = 0` (clear silica), ``Plate 4`` exhibits zero spatial contrast.
   - At crossed extinction (:math:`\alpha_A = 90^\circ`), clear silica drops to :math:`I = 0` while :math:`I(\lambda) = \sin^2(2\psi)\sin^2(\pi\,\Delta\text{OPD}/\lambda)` selectively illuminates **Channel A** (:math:`\psi = 45^\circ`, ``280 nm``) at :math:`\beta = 0^\circ` and **Channel B** (:math:`\psi = 0^\circ`, ``560 nm``) when the ``ZrO2`` stage rotates ``Plate 4`` to :math:`\beta = 45^\circ`.

   .. elementarium-3d:: station_z2
      :mode: wave_rotor
      :compact:
      :height: 410px
      :title: Station Z2 • MK1-04 Spinning Bronze/ZrO₂ Vernier Rotor & Birefringent Quartz Waveplate (Press F for Full Screen)

4. **Sellmeier Chromatic Dispersion & Fraunhofer Wavelength Metrology**:
   UV fused silica follows Malitson's 3-term dispersion law (:math:`n_C = 1.45637` at :math:`656.3\text{ nm}`, :math:`n_d = 1.45846` at :math:`587.6\text{ nm}`, :math:`n_F = 1.46313` at :math:`486.1\text{ nm}`, Abbe number :math:`V_d \approx 67.82`). Seating an equilateral :math:`60^\circ` fused-silica prism (*Euclid I.1* apex constructed directly from ``Plate 0``) on the ``Z2`` stage disperses broadband solar light around minimum deviation :math:`\delta_{\min}(\lambda) = 2\arcsin(n(\lambda)/2) - 60^\circ \approx 33.61^\circ`, projecting dark Fraunhofer solar absorption lines (:math:`C, D, E, F, G`) onto ``S4`` as an invariant nanometer calibration ruler:

   .. elementarium-3d:: prism_60
      :mode: prismatic_spectrum
      :compact:
      :height: 430px
      :title: Euclid I.1 • 60° Fused-Silica Dispersion Prism & Fraunhofer Solar Spectrum (Press F for Full Screen)

Engineering Bill of Materials (Mark I)
--------------------------------------

.. list-table::
   :header-rows: 1
   :widths: 10 16 24 6 44

   * - Part ID
     - Station
     - Component
     - Qty
     - Material, Dimensions & Optical Tolerance
   * - ``MK1-01``
     - Base
     - Golden Kinematic Optical Rail
     - 1
     - Black basalt or hard-anodized 6061-T6 Al, ``180 × 80 × 24 mm``, :math:`90^\circ` V-groove, ``±0.02 mm`` detents.
   * - ``MK1-02``
     - ``Z0``
     - ``Plate 0`` Vesica Keystone
     - 1
     - UV fused silica (JGS1 / Corning 7980) + etched brass/Cr mask, ``50 × 50 × 2.0 mm``, ``±5 um`` pinhole pitch.
   * - ``MK1-03``
     - ``Z1``
     - Collimator Singlet ``L1``
     - 1
     - Uncoated UV fused silica, ``Ø38.1 mm``, :math:`f = 32.36\text{ mm}`, ``40-20`` scratch-dig.
   * - ``MK1-04``
     - ``Z2``
     - Rotary Reticle Stage
     - 1
     - Phosphor bronze housing + dry full-complement :math:`\text{ZrO}_2` ceramic bearing, :math:`22.5^\circ` detents.
   * - ``MK1-05``
     - ``Z2`` (``T1``)
     - Primer Reticles ``P1``–``P3``
     - 3
     - Low-reflective :math:`\text{CrO}_x/\text{Cr}` on fused silica, ``50 × 50 × 1.5 mm``, ``OD >= 4.0``, ``1.5 um`` line resolution.
   * - ``MK1-06``
     - ``Z2`` (``T2``)
     - ``Plate 4`` Birefringent Canon
     - 1
     - Patterned quartz/mica retarder or fs-laser :math:`\text{SiO}_2` nanograting, ``50 × 50 × 2.0 mm``, Ch-A ``280 nm`` / Ch-B ``560 nm``.
   * - ``MK1-07``
     - ``Z2`` (``T3``)
     - ``Plate 5`` DAG & Vernier Pair
     - 1
     - Dual counter-rotating chrome-on-quartz masks, ``50 × 50 × 3.0 mm``, 7-node graph + 49-bit perimeter ring.
   * - ``MK1-08``
     - ``Z3``
     - Brewster Flats ``B3a``, ``B3b``
     - 2
     - Uncoated fused silica, ``50 × 70 × 3.0 mm``, :math:`\lambda/4` flatness, inclined at :math:`55.564^\circ`.
   * - ``MK1-09``
     - ``Z3``
     - Orthogonal Analyzer Cradle
     - 1
     - Anodized Al / brass flexure rotating ``B3b`` incidence plane :math:`\alpha_A \in [0^\circ, 90^\circ]`.
   * - ``MK1-10``
     - ``Z4``
     - Ground-Silica Screen ``S4``
     - 1
     - 220-grit diamond-lapped fused silica diffuser, ``75 × 75 × 2.0 mm``, rear/front viewable.
   * - ``MK1-11``
     - External
     - Solar Heliostat / LED Source
     - 1
     - External broadband light input along :math:`Z`-axis; zero electrical components inside Mark I.

Benchtop Fabrication Tracks
---------------------------

- **Track I — Rapid Studio Benchtop Build**: Machines ``MK1-01`` in black-anodized 6061-T6 aluminum, fabricates ``P0``–``P3`` and ``P5`` via standard ``50 × 50 mm`` photomask lithography, and laminates laser-cut ``280 nm`` / ``560 nm`` zero-order retarder film between two optical fused-silica slides for ``P4`` to validate human and camera cold-boot physics immediately.
- **Track II — Archival All-Inorganic Build**: Replaces laminated retarders in ``P4`` with direct femtosecond-laser-written form-birefringent nanogratings in monolithic Corning 7980 fused silica and machines ``MK1-01`` from annealed fine-grain basalt, eliminating all organic materials for :math:`10^5`-year thermal and chemical permanence.
