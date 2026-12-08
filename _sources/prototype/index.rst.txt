:navigation: header
:order: 20
:nav_title: Prototype

========================
Mark I Virtual Prototype
========================

The interactive **Mark I Virtual Optical Bench** below executes real-time 3D ray geometry, paraxial defocus convolution, two-surface dielectric Fresnel reflection, and spectral Jones-matrix birefringence over the exact ``geometor.model`` coordinates exported in ``mark_i_data.js``.

.. raw:: html

   <div style="margin: 0 0 12px 0; display: flex; justify-content: flex-end;">
     <a href="../_static/simulator/index.html" target="_blank" rel="noopener"
        style="background:#111b2d; color:#38bdf8; border:1px solid #38bdf8; padding:6px 12px;
               border-radius:4px; font-family:monospace; font-size:0.82rem; text-decoration:none;">
       ↗ Open Full-Screen Optical Bench Console
     </a>
   </div>
   <div style="border: 1px solid #243552; border-radius: 8px; overflow: hidden; background: #05080f; margin-bottom: 24px;">
     <iframe src="../_static/simulator/index.html"
             title="Elementarium Mark I Virtual Optical Bench"
             style="width: 100%; height: 870px; border: 0; display: block;"
             loading="lazy"></iframe>
   </div>

Benchtop Verification Walkthrough
---------------------------------

1. **Cold-Boot Start (``T0`` Raw Beam)**:
   Click **Cold-Boot Reset (T0)**. With ``L1`` removed and Brewster flats stowed, ``Plate 0`` casts soft pinhole spots establishing the Vesica chord and golden rail ratios, while switching prematurely to ``P1``–``P3`` yields an unresolved blur (:math:`\text{CoC} > 1.5\text{ mm}`).
2. **Golden Collimation Lock (``T0 -> T1``)**:
   Check **Insert L1 Singlet** and slide ``z_1`` toward :math:`u\phi = 32.36\text{ mm}` (or click **Snap u·φ**). Watch the 3D ray cone flatten into a parallel bundle and ``P1``–``P3`` snap into sharp focus.
3. **Right-Angle Brewster Key (``P3``)**:
   Select ``P3 (T1): Brewster 90° Ray Key`` (or click **T1: Brewster Key**). Observe the Euclidean right-angle square between the reflected and refracted rays inside :math:`\text{SiO}_2`, demonstrating visually why dielectric flats must be inclined at :math:`\theta_B = 55.564^\circ`.
4. **Unlocking Invisible Silica Strata (``T1 -> T2``)**:
   Mount ``P4 (T2): Dual-Azimuth Waveplate`` *with Brewster flats unchecked*—the screen shows a uniform blank bright square because ``P4`` contains zero chrome. Now check **Insert SiO₂ Brewster Flats**, lock :math:`\theta_i = 55.56^\circ` and :math:`\alpha_A = 90^\circ` (**T2: Biref Ch-A**): clear glass extinguishes to black and the **Golden Pentagram** (:math:`\psi = 45^\circ`) blazes out of transparent quartz.
5. **Azimuth Multiplexing (``Ch-A -> Ch-B``)**:
   Rotate **ZrO₂ Stage Azimuth β** from ``0°`` to ``45°`` (or click **T2: Biref Ch-B**). The Pentagram extinguishes as its slow axis aligns with the polarizer, while **Channel B** (concentric harmonic shells, :math:`\psi = 0^\circ`, ``560 nm``) illuminates in first-order interference color.
6. **Optical Sensor Cold-Boot (``T3``)**:
   Click **T3: DAG Cold-Boot (P5)** and sweep the **P5 Vernier Node Selector** across nodes ``0..6`` to verify 1:1 parity between the 49-sector perimeter bit-ring and the 7-node Euclidean constructive DAG (``I.1`` :math:`\rightarrow \dots \rightarrow` ``I.47``).
