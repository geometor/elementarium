GEOMETOR • elementarium
=======================

**Visit the Online Archive:** https://geometor.github.io/elementarium/

.. image:: docsrc/_static/plates/plate_0_keystone.svg
   :alt: GEOMETOR • elementarium featured geometric construction
   :target: https://geometor.github.io/elementarium/
   :align: center

**Elementarium • Zero-context optical bootstrap & 100,000-year geometric archive**

Mission
-------

``geometor/elementarium`` is part of the interconnected `GEOMETOR <https://geometor.com>`_ semantic digital archive. It designs, prototypes, and formalizes a monolithic, unpowered optical archive in fused silica (:math:`\text{SiO}_2`) engineered for a 100,000-year deep-time preservation horizon. By encoding foundational constructive geometry (*Euclid I.1* Vesica Piscis, Rational Trigonometry, and invariant proportion) as a zero-context primer before natural language, it liberates human knowledge from electrical power grids and fragile digital infrastructure into permanent optical geometry.

Capabilities & Interactive Docs
-------------------------------

- `Elementarium <https://geometor.github.io/elementarium/>`_ — Comprehensive technical specification and deep-time optical archive architecture.
- `Four-Tier Optical Stack <https://geometor.github.io/elementarium/architecture/>`_ — Concentric optical escalation from raw pinhole shadow projection (T0) to interferometric cold-boot machine layers (T3).
- `Engineering Design & BOM <https://geometor.github.io/elementarium/design/>`_ — Golden kinematic datum (:math:`z_k = u\phi^k`), Fresnel/Jones dielectric physics, and 11-item Mark I Bill of Materials.
- `Mark I Virtual Prototype <https://geometor.github.io/elementarium/prototype/>`_ — Interactive optical bench simulator and fused-silica reticle projection console.
- `3D CAD & Fabrication <https://geometor.github.io/elementarium/fabrication/>`_ — Interactive 3D component studio, watertight binary ``.stl`` kit, and IngeTrazo/FreeCAD builders.
- `Zero-Context Geometric Primer <https://geometor.github.io/elementarium/primer/>`_ — Formal deductive primer establishing logic, equivalence, arithmetic, and proof from constructive geometry.
- `Dual-Observer Recovery Protocols <https://geometor.github.io/elementarium/recovery/>`_ — Systematic decoding procedures for biological observers and autonomous machine vision.

Repository Contents
-------------------

- ``docsrc/`` — RST technical specifications, interactive 3D component viewers, and plate manifests compiled by `PHOTON publish <https://github.com/photon-platform/publish>`_.
- ``src/geometor/elementarium/`` — CLI tools, optical tier specifications, exact plate generators, watertight 3D CAD/STL builders, and Sphinx directives.
- ``model_3d/`` — Live parametric CAD scripts for IngeTrazo 0.6.0 and FreeCAD Maker.

Local Build & Verification
--------------------------

.. code-block:: bash

   publish build
   uv run --no-sync pytest
   python -m geometor.elementarium build-cad

Part of the GEOMETOR Knowledge Archive
--------------------------------------

Explore all **74 Book Codices** and **11 Mathematical Catalogs** at https://geometor.com/books/.
