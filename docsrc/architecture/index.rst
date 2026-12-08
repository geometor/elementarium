:navigation: header
:order: 10
:nav_title: Architecture

====================
Optical Architecture
====================

To guarantee readability across :math:`10^5` years without surviving electronics or linguistic continuity, the Elementarium stratifies information across four passive optical regimes in fused silica (:math:`\text{SiO}_2`).

Four-Tier Optical Stack
-----------------------

.. list-table::
   :header-rows: 1
   :widths: 8 24 28 40

   * - Tier
     - Name
     - Illumination Condition
     - Epistemic & Optical Function
   * - ``T0``
     - Raw Light & Aperture Projection
     - Uncollimated sunlight, starlight, or point source
     - Casts ``Plate 0`` (*Vesica Keystone*), establishing unit chord, symmetry, :math:`\phi` rail spacing, and two-stage ray collimation.
   * - ``T1``
     - Collimated Reticle & Diffractive Primer
     - Collimated beam focused onto matte screen
     - Projects micro-lithographic constructive proofs, rational quadrance/spread syntax, and the Brewster polarization diagram.
   * - ``T2``
     - Brewster-Angle Birefringent Library
     - Crossed dielectric reflectors at :math:`\theta_B \approx 55.56^\circ`
     - Illuminates form-birefringent slow-axis azimuth and retardance voxels hidden invisibly inside clear quartz.
   * - ``T3``
     - Interferometric Logic & Cold-Boot Layer
     - Vernier mask alignment or optical sensor array
     - Performs passive optical nomography and exposes self-describing symbolic DAG frames (``G.1``–``G.601``) for machine execution.

Rational Brewster Spread & Orthogonality Theorem
------------------------------------------------

Under Rational Trigonometry, Brewster's law :math:`\tan\theta_B = n` avoids transcendental functions entirely. The exact incidence spread :math:`s_B = \sin^2\theta_B` for fused silica (:math:`n_D = \frac{2917}{2000}`) is strictly rational:

.. math::

   s_B = \frac{n_D^2}{1 + n_D^2} = \frac{8\,508\,889}{12\,508\,889} \approx 0.6802274

Furthermore, by Snell's law (:math:`\sin\theta_i = n_D\sin\theta_t`), the Brewster condition :math:`\frac{\sin\theta_B}{\cos\theta_B} = n_D` implies :math:`\sin\theta_t = \cos\theta_B`, so **the reflected ray and the refracted ray inside the silica plate form an exact Euclidean right angle** (line spread :math:`S = 1`). ``Plate 3`` leverages this geometric invariant to communicate the exact polarization angle without angular units or numerals.
