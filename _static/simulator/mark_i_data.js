/* Auto-generated from exact geometor.elementarium SymPy models — DO NOT EDIT */
window.ELEMENTARIUM_MARK_I = {
  "bench": {
    "rail_length_mm": 180.0,
    "reticle_size_mm": 50.0,
    "unit_chord_mm": 20.0,
    "refractive_index": 1.4585,
    "refractive_index_exact": "2917/2000",
    "brewster_spread_exact": "8508889/12508889",
    "brewster_angle_deg": 55.5641,
    "r_s_single_exact": "20330080014321/156472304014321",
    "r_s_plate_pct": 22.998,
    "stations_mm": {
      "z0_keystone": 0.0,
      "z1_collimator": 32.3607,
      "z2_reticle": 52.3607,
      "z3_brewster": 84.7214,
      "z4_screen": 137.082
    }
  },
  "tiers": [
    {
      "tier_id": "T0",
      "name": "Raw Light & Aperture Projection",
      "illumination": "Uncollimated sunlight, starlight, or broadband point source",
      "mechanism": "Precision macro-apertures and pinhole/caustic shadow geometry",
      "role": "Establishes unit chord, Vesica symmetry, golden proportion, and visual ray-alignment instructions for two-stage beam collimation."
    },
    {
      "tier_id": "T1",
      "name": "Collimated Reticle & Diffractive Primer",
      "illumination": "Collimated broadband or monochromatic optical beam",
      "mechanism": "Micro-lithographic fused-silica reticles and phase gratings",
      "role": "Encodes glyph-free constructive geometry, visual deduction syntax, rational quadrance/spread invariants, and the Brewster polarization key."
    },
    {
      "tier_id": "T2",
      "name": "Brewster-Angle Birefringent Library",
      "illumination": "Cross-polarized light via dual fused-silica Brewster reflectors",
      "mechanism": "Form-birefringent slow-axis azimuth and retardance voxels in SiO2",
      "role": "Reveals high-density scientific, metrological, chemical, biological, and structural canons invisible under unpolarized illumination."
    },
    {
      "tier_id": "T3",
      "name": "Interferometric Logic & Cold-Boot Machine Layer",
      "illumination": "Coherent / Vernier-aligned optical input or camera sensor array",
      "mechanism": "Superimposed Moire/Vernier masks and self-describing fiduciary matrices",
      "role": "Provides passive optical nomography alongside a self-bootstrapping symbolic DAG engine (G.1-G.601) operable by optical sensors or machines."
    }
  ],
  "plates": [
    {
      "plate_id": "P0",
      "slug": "plate_0_keystone",
      "tier_id": "T0",
      "title": "Vesica Keystone & Rail Proportion Gauge",
      "substrate": "50 mm x 50 mm fused silica / precision aperture mask",
      "optical_encoding": "Pinholes A, B, C, D, M, PhiInv, Phi + micro-slit locus",
      "bootstrap_concept": "Unit chord 1, equilateral spread 3/4, right angle spread 1, golden section phi, and two-stage beam collimation spacing.",
      "primitives": [
        {
          "kind": "point",
          "id": "A",
          "x": -0.44,
          "y": 0.0,
          "aperture": true,
          "classes": [
            "given",
            "aperture"
          ],
          "channel": "clear"
        },
        {
          "kind": "point",
          "id": "B",
          "x": 0.36,
          "y": 0.0,
          "aperture": true,
          "classes": [
            "given",
            "aperture"
          ],
          "channel": "clear"
        },
        {
          "kind": "line",
          "id": "[ A B ]",
          "x1": -0.92,
          "y1": 0.0,
          "x2": 0.92,
          "y2": 0.0,
          "classes": [
            "axis"
          ],
          "channel": "clear"
        },
        {
          "kind": "circle",
          "id": "( A B )",
          "cx": -0.44,
          "cy": 0.0,
          "r": 0.8,
          "classes": [
            "vesica"
          ],
          "channel": "clear"
        },
        {
          "kind": "circle",
          "id": "( B A )",
          "cx": 0.36,
          "cy": 0.0,
          "r": 0.8,
          "classes": [
            "vesica"
          ],
          "channel": "clear"
        },
        {
          "kind": "point",
          "id": "C",
          "x": -0.04,
          "y": 0.69282,
          "aperture": false,
          "classes": [
            "keystone"
          ],
          "channel": "clear"
        },
        {
          "kind": "point",
          "id": "D",
          "x": -0.04,
          "y": -0.69282,
          "aperture": false,
          "classes": [
            "keystone"
          ],
          "channel": "clear"
        },
        {
          "kind": "line",
          "id": "[ C D ]",
          "x1": -0.04,
          "y1": 0.92,
          "x2": -0.04,
          "y2": -0.90718,
          "classes": [
            "bisector"
          ],
          "channel": "clear"
        },
        {
          "kind": "point",
          "id": "M",
          "x": -0.04,
          "y": 0.0,
          "aperture": false,
          "classes": [
            "midpoint"
          ],
          "channel": "clear"
        },
        {
          "kind": "polygon",
          "id": "< A B C >",
          "points": [
            [
              -0.44,
              0.0
            ],
            [
              0.36,
              0.0
            ],
            [
              -0.04,
              0.69282
            ]
          ],
          "classes": [
            "equilateral"
          ],
          "channel": "clear"
        },
        {
          "kind": "point",
          "id": "P",
          "x": 0.36,
          "y": 0.4,
          "aperture": false,
          "classes": [
            "golden_aux"
          ],
          "channel": "clear"
        },
        {
          "kind": "circle",
          "id": "( A phi_inv )",
          "cx": -0.44,
          "cy": 0.0,
          "r": 0.49443,
          "classes": [
            "golden"
          ],
          "channel": "clear"
        },
        {
          "kind": "circle",
          "id": "( A phi )",
          "cx": -0.44,
          "cy": 0.0,
          "r": 1.29443,
          "classes": [
            "golden"
          ],
          "channel": "clear"
        },
        {
          "kind": "point",
          "id": "PhiInv",
          "x": 0.05443,
          "y": 0.0,
          "aperture": true,
          "classes": [
            "golden_stop"
          ],
          "channel": "clear"
        },
        {
          "kind": "point",
          "id": "Phi",
          "x": 0.85443,
          "y": 0.0,
          "aperture": true,
          "classes": [
            "golden_stop"
          ],
          "channel": "clear"
        }
      ],
      "fiduciary_bits_49": []
    },
    {
      "plate_id": "P1",
      "slug": "plate_1_harmonic",
      "tier_id": "T1",
      "title": "Collimation & Harmonic Cross-Ratio Lock",
      "substrate": "50 mm x 50 mm chrome-on-quartz reticle",
      "optical_encoding": "Complete quadrangle harmonic conjugate (A,B;C,D) = -1 + Vernier rings",
      "bootstrap_concept": "Confirms paraxial focus at station u * phi^2 and establishes projective incidence, collinearity, and harmonic invariance.",
      "primitives": [
        {
          "kind": "point",
          "id": "A",
          "x": -0.36,
          "y": 0.0,
          "aperture": true,
          "classes": [
            "given",
            "aperture"
          ],
          "channel": "clear"
        },
        {
          "kind": "point",
          "id": "C",
          "x": 0.0,
          "y": 0.0,
          "aperture": true,
          "classes": [
            "given",
            "aperture"
          ],
          "channel": "clear"
        },
        {
          "kind": "point",
          "id": "B",
          "x": 0.18,
          "y": 0.0,
          "aperture": true,
          "classes": [
            "given",
            "aperture"
          ],
          "channel": "clear"
        },
        {
          "kind": "point",
          "id": "P",
          "x": 0.0,
          "y": 0.72,
          "aperture": false,
          "classes": [
            "given"
          ],
          "channel": "clear"
        },
        {
          "kind": "point",
          "id": "Q",
          "x": 0.0,
          "y": 0.36,
          "aperture": false,
          "classes": [
            "given"
          ],
          "channel": "clear"
        },
        {
          "kind": "line",
          "id": "[ A B ]",
          "x1": -0.92,
          "y1": 0.0,
          "x2": 0.92,
          "y2": 0.0,
          "classes": [
            "axis"
          ],
          "channel": "clear"
        },
        {
          "kind": "line",
          "id": "[ C P ]",
          "x1": 0.0,
          "y1": -0.92,
          "x2": 0.0,
          "y2": 0.92,
          "classes": [
            "bisector"
          ],
          "channel": "clear"
        },
        {
          "kind": "line",
          "id": "[ A P ]",
          "x1": -0.92,
          "y1": -0.92,
          "x2": 0.35554,
          "y2": 0.92,
          "classes": [
            "quadrangle"
          ],
          "channel": "clear"
        },
        {
          "kind": "line",
          "id": "[ B Q ]",
          "x1": 0.89554,
          "y1": -0.92,
          "x2": -0.53554,
          "y2": 0.92,
          "classes": [
            "quadrangle"
          ],
          "channel": "clear"
        },
        {
          "kind": "point",
          "id": "U",
          "x": -0.09,
          "y": 0.54,
          "aperture": false,
          "classes": [
            "keystone"
          ],
          "channel": "clear"
        },
        {
          "kind": "line",
          "id": "[ A Q ]",
          "x1": -0.92,
          "y1": -0.92,
          "x2": 0.77137,
          "y2": 0.92,
          "classes": [
            "quadrangle"
          ],
          "channel": "clear"
        },
        {
          "kind": "line",
          "id": "[ B P ]",
          "x1": 0.56806,
          "y1": -0.92,
          "x2": -0.20806,
          "y2": 0.92,
          "classes": [
            "quadrangle"
          ],
          "channel": "clear"
        },
        {
          "kind": "point",
          "id": "V",
          "x": 0.072,
          "y": 0.432,
          "aperture": false,
          "classes": [
            "keystone"
          ],
          "channel": "clear"
        },
        {
          "kind": "line",
          "id": "[ U V ]",
          "x1": -0.92,
          "y1": 0.92,
          "x2": 0.92,
          "y2": -0.34752,
          "classes": [
            "golden"
          ],
          "channel": "clear"
        },
        {
          "kind": "point",
          "id": "D",
          "x": 0.72,
          "y": 0.0,
          "aperture": true,
          "classes": [
            "golden_stop"
          ],
          "channel": "clear"
        },
        {
          "kind": "circle",
          "id": "( C B )",
          "cx": 0.0,
          "cy": 0.0,
          "r": 0.18,
          "classes": [
            "vesica"
          ],
          "channel": "clear"
        },
        {
          "kind": "circle",
          "id": "( C Q )",
          "cx": 0.0,
          "cy": 0.0,
          "r": 0.36,
          "classes": [
            "vesica"
          ],
          "channel": "clear"
        },
        {
          "kind": "circle",
          "id": "( C D )",
          "cx": 0.0,
          "cy": 0.0,
          "r": 0.72,
          "classes": [
            "golden"
          ],
          "channel": "clear"
        }
      ],
      "fiduciary_bits_49": []
    },
    {
      "plate_id": "P2",
      "slug": "plate_2_quadrance",
      "tier_id": "T1",
      "title": "Quadrance, Spread & Deductive Implication",
      "substrate": "50 mm x 50 mm chrome-on-quartz reticle",
      "optical_encoding": "Orthogonal (3,4,5) triangle + altitude quadrance partition (9:16:25)",
      "bootstrap_concept": "Defines Given -> Construct -> Invariant visual syntax, natural integers 1..5, rational ratios, and orthogonal quadrance addition Q1 + Q2 = Q3.",
      "primitives": [
        {
          "kind": "point",
          "id": "O",
          "x": -0.288,
          "y": -0.288,
          "aperture": true,
          "classes": [
            "given",
            "aperture"
          ],
          "channel": "clear"
        },
        {
          "kind": "point",
          "id": "X3",
          "x": 0.252,
          "y": -0.288,
          "aperture": true,
          "classes": [
            "given",
            "aperture"
          ],
          "channel": "clear"
        },
        {
          "kind": "point",
          "id": "Y4",
          "x": -0.288,
          "y": 0.432,
          "aperture": true,
          "classes": [
            "given",
            "aperture"
          ],
          "channel": "clear"
        },
        {
          "kind": "line",
          "id": "[ O X3 ]",
          "x1": -0.92,
          "y1": -0.288,
          "x2": 0.92,
          "y2": -0.288,
          "classes": [
            "axis"
          ],
          "channel": "clear"
        },
        {
          "kind": "line",
          "id": "[ O Y4 ]",
          "x1": -0.288,
          "y1": -0.92,
          "x2": -0.288,
          "y2": 0.92,
          "classes": [
            "bisector"
          ],
          "channel": "clear"
        },
        {
          "kind": "line",
          "id": "[ X3 Y4 ]",
          "x1": 0.92,
          "y1": -0.92,
          "x2": -0.708,
          "y2": 0.92,
          "classes": [
            "vesica"
          ],
          "channel": "clear"
        },
        {
          "kind": "polygon",
          "id": "< O X3 Y4 >",
          "points": [
            [
              -0.288,
              -0.288
            ],
            [
              0.252,
              -0.288
            ],
            [
              -0.288,
              0.432
            ]
          ],
          "classes": [
            "equilateral"
          ],
          "channel": "clear"
        },
        {
          "kind": "line",
          "id": "[ O H ]",
          "x1": -0.92,
          "y1": -0.92,
          "x2": 0.92,
          "y2": 0.672,
          "classes": [
            "golden"
          ],
          "channel": "clear"
        },
        {
          "kind": "point",
          "id": "H",
          "x": 0.0576,
          "y": -0.0288,
          "aperture": true,
          "classes": [
            "golden_stop"
          ],
          "channel": "clear"
        },
        {
          "kind": "point",
          "id": "T_x1",
          "x": -0.108,
          "y": -0.288,
          "aperture": false,
          "classes": [
            "keystone"
          ],
          "channel": "clear"
        },
        {
          "kind": "point",
          "id": "T_x2",
          "x": 0.072,
          "y": -0.288,
          "aperture": false,
          "classes": [
            "keystone"
          ],
          "channel": "clear"
        },
        {
          "kind": "point",
          "id": "T_y1",
          "x": -0.288,
          "y": -0.108,
          "aperture": false,
          "classes": [
            "keystone"
          ],
          "channel": "clear"
        },
        {
          "kind": "point",
          "id": "T_y2",
          "x": -0.288,
          "y": 0.072,
          "aperture": false,
          "classes": [
            "keystone"
          ],
          "channel": "clear"
        },
        {
          "kind": "point",
          "id": "T_y3",
          "x": -0.288,
          "y": 0.252,
          "aperture": false,
          "classes": [
            "keystone"
          ],
          "channel": "clear"
        },
        {
          "kind": "point",
          "id": "T_h1",
          "x": 0.144,
          "y": -0.144,
          "aperture": false,
          "classes": [
            "keystone"
          ],
          "channel": "clear"
        },
        {
          "kind": "point",
          "id": "T_h2",
          "x": 0.036,
          "y": 0.0,
          "aperture": false,
          "classes": [
            "keystone"
          ],
          "channel": "clear"
        },
        {
          "kind": "point",
          "id": "T_h3",
          "x": -0.072,
          "y": 0.144,
          "aperture": false,
          "classes": [
            "keystone"
          ],
          "channel": "clear"
        },
        {
          "kind": "point",
          "id": "T_h4",
          "x": -0.18,
          "y": 0.288,
          "aperture": false,
          "classes": [
            "keystone"
          ],
          "channel": "clear"
        }
      ],
      "fiduciary_bits_49": []
    },
    {
      "plate_id": "P3",
      "slug": "plate_3_brewster",
      "tier_id": "T1",
      "title": "The Brewster Polarization Key",
      "substrate": "50 mm x 50 mm chrome-on-quartz reticle",
      "optical_encoding": "Orthogonal reflected/refracted ray construction at spread s_B",
      "bootstrap_concept": "Shows reflected and refracted rays forming a strict 90-deg angle (spread 1) at 55.564 deg in SiO2, instructing crossed-glass polarization setup.",
      "primitives": [
        {
          "kind": "point",
          "id": "O",
          "x": 0.0,
          "y": 0.0,
          "aperture": true,
          "classes": [
            "given",
            "aperture"
          ],
          "channel": "clear"
        },
        {
          "kind": "point",
          "id": "S_L",
          "x": -0.72,
          "y": 0.0,
          "aperture": false,
          "classes": [
            "given"
          ],
          "channel": "clear"
        },
        {
          "kind": "point",
          "id": "S_R",
          "x": 0.72,
          "y": 0.0,
          "aperture": false,
          "classes": [
            "given"
          ],
          "channel": "clear"
        },
        {
          "kind": "point",
          "id": "N_top",
          "x": 0.0,
          "y": 0.72,
          "aperture": false,
          "classes": [
            "given"
          ],
          "channel": "clear"
        },
        {
          "kind": "point",
          "id": "N_bot",
          "x": 0.0,
          "y": -0.72,
          "aperture": false,
          "classes": [
            "given"
          ],
          "channel": "clear"
        },
        {
          "kind": "line",
          "id": "SiO2_Surface",
          "x1": -0.92,
          "y1": 0.0,
          "x2": 0.88,
          "y2": 0.0,
          "classes": [
            "axis"
          ],
          "channel": "clear"
        },
        {
          "kind": "line",
          "id": "Normal",
          "x1": 0.0,
          "y1": -0.92,
          "x2": 0.0,
          "y2": 0.88,
          "classes": [
            "bisector"
          ],
          "channel": "clear"
        },
        {
          "kind": "point",
          "id": "RayIn",
          "x": -0.70008,
          "y": 0.48,
          "aperture": true,
          "classes": [
            "aperture"
          ],
          "channel": "clear"
        },
        {
          "kind": "point",
          "id": "RayRefl",
          "x": 0.70008,
          "y": 0.48,
          "aperture": true,
          "classes": [
            "golden_stop"
          ],
          "channel": "clear"
        },
        {
          "kind": "point",
          "id": "RayRefr",
          "x": 0.48,
          "y": -0.70008,
          "aperture": false,
          "classes": [
            "keystone"
          ],
          "channel": "clear"
        },
        {
          "kind": "line",
          "id": "[ In O ]",
          "x1": -0.92,
          "y1": 0.92,
          "x2": 0.61953,
          "y2": -0.42478,
          "classes": [
            "vesica"
          ],
          "channel": "clear"
        },
        {
          "kind": "line",
          "id": "[ O Refl ]",
          "x1": -0.92,
          "y1": -0.90478,
          "x2": 0.92,
          "y2": 0.90478,
          "classes": [
            "golden"
          ],
          "channel": "clear"
        },
        {
          "kind": "line",
          "id": "[ O Refr ]",
          "x1": -0.90478,
          "y1": 0.92,
          "x2": 0.90478,
          "y2": -0.92,
          "classes": [
            "vesica"
          ],
          "channel": "clear"
        },
        {
          "kind": "circle",
          "id": "( O 1 )",
          "cx": 0.0,
          "cy": 0.0,
          "r": 0.72,
          "classes": [
            "vesica"
          ],
          "channel": "clear"
        },
        {
          "kind": "point",
          "id": "Slab_L",
          "x": -0.72,
          "y": -0.432,
          "aperture": false,
          "classes": [
            "keystone"
          ],
          "channel": "clear"
        },
        {
          "kind": "point",
          "id": "Slab_R",
          "x": 0.72,
          "y": -0.432,
          "aperture": false,
          "classes": [
            "keystone"
          ],
          "channel": "clear"
        },
        {
          "kind": "line",
          "id": "SiO2_Base",
          "x1": -0.92,
          "y1": -0.432,
          "x2": 0.88,
          "y2": -0.432,
          "classes": [
            "axis"
          ],
          "channel": "clear"
        }
      ],
      "fiduciary_bits_49": []
    },
    {
      "plate_id": "P4",
      "slug": "plate_4_birefringent",
      "tier_id": "T2",
      "title": "Dual-Azimuth Birefringent Canon",
      "substrate": "50 mm x 50 mm patterned form-birefringent waveplate in SiO2",
      "optical_encoding": "Ch-A (psi=45 deg, 280 nm): Pentagram; Ch-B (psi=0 deg, 560 nm): Shells",
      "bootstrap_concept": "100% transparent in unpolarized light; crossed Brewster analyzers reveal azimuth-multiplexed pentagram symmetry and harmonic shell ratios.",
      "primitives": [
        {
          "kind": "point",
          "id": "O",
          "x": 0.0,
          "y": 0.0,
          "aperture": false,
          "classes": [
            "given",
            "biref_ch_b"
          ],
          "channel": "ch_b"
        },
        {
          "kind": "point",
          "id": "V0",
          "x": 0.0,
          "y": 0.72,
          "aperture": false,
          "classes": [
            "given",
            "biref_ch_a"
          ],
          "channel": "ch_a"
        },
        {
          "kind": "point",
          "id": "X_pos",
          "x": 0.72,
          "y": 0.0,
          "aperture": false,
          "classes": [
            "biref_ch_b"
          ],
          "channel": "ch_b"
        },
        {
          "kind": "point",
          "id": "X_neg",
          "x": -0.72,
          "y": 0.0,
          "aperture": false,
          "classes": [
            "biref_ch_b"
          ],
          "channel": "ch_b"
        },
        {
          "kind": "line",
          "id": "Axis_X",
          "x1": -0.92,
          "y1": 0.0,
          "x2": 0.88,
          "y2": 0.0,
          "classes": [
            "biref_ch_b"
          ],
          "channel": "ch_b"
        },
        {
          "kind": "line",
          "id": "Axis_Y",
          "x1": 0.0,
          "y1": -0.92,
          "x2": 0.0,
          "y2": 0.92,
          "classes": [
            "biref_ch_b"
          ],
          "channel": "ch_b"
        },
        {
          "kind": "circle",
          "id": "( O 1 )",
          "cx": 0.0,
          "cy": 0.0,
          "r": 0.72,
          "classes": [
            "biref_ch_b"
          ],
          "channel": "ch_b"
        },
        {
          "kind": "point",
          "id": "V1",
          "x": 0.68476,
          "y": 0.22249,
          "aperture": false,
          "classes": [
            "biref_ch_a"
          ],
          "channel": "ch_a"
        },
        {
          "kind": "point",
          "id": "V4",
          "x": -0.68476,
          "y": 0.22249,
          "aperture": false,
          "classes": [
            "biref_ch_a"
          ],
          "channel": "ch_a"
        },
        {
          "kind": "point",
          "id": "V2",
          "x": 0.42321,
          "y": -0.58249,
          "aperture": false,
          "classes": [
            "biref_ch_a"
          ],
          "channel": "ch_a"
        },
        {
          "kind": "point",
          "id": "V3",
          "x": -0.42321,
          "y": -0.58249,
          "aperture": false,
          "classes": [
            "biref_ch_a"
          ],
          "channel": "ch_a"
        },
        {
          "kind": "polygon",
          "id": "Pentagon",
          "points": [
            [
              0.0,
              0.72
            ],
            [
              0.68476,
              0.22249
            ],
            [
              0.42321,
              -0.58249
            ],
            [
              -0.42321,
              -0.58249
            ],
            [
              -0.68476,
              0.22249
            ]
          ],
          "classes": [
            "biref_ch_a",
            "pentagon"
          ],
          "channel": "ch_a"
        },
        {
          "kind": "polygon",
          "id": "Pentagram",
          "points": [
            [
              0.0,
              0.72
            ],
            [
              0.42321,
              -0.58249
            ],
            [
              -0.68476,
              0.22249
            ],
            [
              0.68476,
              0.22249
            ],
            [
              -0.42321,
              -0.58249
            ]
          ],
          "classes": [
            "biref_ch_a",
            "pentagram"
          ],
          "channel": "ch_a"
        },
        {
          "kind": "point",
          "id": "R_1",
          "x": 0.144,
          "y": 0.0,
          "aperture": false,
          "classes": [
            "biref_ch_b"
          ],
          "channel": "ch_b"
        },
        {
          "kind": "circle",
          "id": "Shell_1",
          "cx": 0.0,
          "cy": 0.0,
          "r": 0.144,
          "classes": [
            "biref_ch_b"
          ],
          "channel": "ch_b"
        },
        {
          "kind": "point",
          "id": "R_2",
          "x": 0.288,
          "y": 0.0,
          "aperture": false,
          "classes": [
            "biref_ch_b"
          ],
          "channel": "ch_b"
        },
        {
          "kind": "circle",
          "id": "Shell_2",
          "cx": 0.0,
          "cy": 0.0,
          "r": 0.288,
          "classes": [
            "biref_ch_b"
          ],
          "channel": "ch_b"
        },
        {
          "kind": "point",
          "id": "R_3",
          "x": 0.432,
          "y": 0.0,
          "aperture": false,
          "classes": [
            "biref_ch_b"
          ],
          "channel": "ch_b"
        },
        {
          "kind": "circle",
          "id": "Shell_3",
          "cx": 0.0,
          "cy": 0.0,
          "r": 0.432,
          "classes": [
            "biref_ch_b"
          ],
          "channel": "ch_b"
        }
      ],
      "fiduciary_bits_49": []
    },
    {
      "plate_id": "P5",
      "slug": "plate_5_dag_seed",
      "tier_id": "T3",
      "title": "Hexagonal DAG Seed & 49-Bit Fiduciary Matrix",
      "substrate": "50 mm x 50 mm dual-layer Vernier reticle + fiduciary frame",
      "optical_encoding": "7-node Euclidean DAG (I.1..I.47) + 7x7 radial adjacency ring",
      "bootstrap_concept": "Correlates visual directed graph edges 1:1 with a 49-bit perimeter ring, bootstrapping binary matrix serialization for optical sensors and machines.",
      "primitives": [
        {
          "kind": "point",
          "id": "N0_I1",
          "x": 0.0,
          "y": 0.0,
          "aperture": true,
          "classes": [
            "given",
            "aperture",
            "dag_node"
          ],
          "channel": "clear"
        },
        {
          "kind": "point",
          "id": "N1_I2",
          "x": 0.576,
          "y": 0.0,
          "aperture": true,
          "classes": [
            "given",
            "aperture",
            "dag_node"
          ],
          "channel": "clear"
        },
        {
          "kind": "circle",
          "id": "Hex_Ring",
          "cx": 0.0,
          "cy": 0.0,
          "r": 0.576,
          "classes": [
            "vesica"
          ],
          "channel": "clear"
        },
        {
          "kind": "point",
          "id": "N4_I10",
          "x": -0.576,
          "y": 0.0,
          "aperture": true,
          "classes": [
            "aperture",
            "dag_node"
          ],
          "channel": "clear"
        },
        {
          "kind": "point",
          "id": "N2_I3",
          "x": 0.288,
          "y": 0.49883,
          "aperture": true,
          "classes": [
            "aperture",
            "dag_node"
          ],
          "channel": "clear"
        },
        {
          "kind": "point",
          "id": "N6_I47",
          "x": 0.288,
          "y": -0.49883,
          "aperture": true,
          "classes": [
            "aperture",
            "dag_node"
          ],
          "channel": "clear"
        },
        {
          "kind": "point",
          "id": "N3_I9",
          "x": -0.288,
          "y": 0.49883,
          "aperture": true,
          "classes": [
            "aperture",
            "dag_node"
          ],
          "channel": "clear"
        },
        {
          "kind": "point",
          "id": "N5_I11",
          "x": -0.288,
          "y": -0.49883,
          "aperture": true,
          "classes": [
            "aperture",
            "dag_node"
          ],
          "channel": "clear"
        },
        {
          "kind": "segment",
          "id": "E_0_1",
          "x1": 0.0,
          "y1": 0.0,
          "x2": 0.576,
          "y2": 0.0,
          "classes": [
            "dag_edge",
            "golden"
          ],
          "channel": "clear"
        },
        {
          "kind": "segment",
          "id": "E_1_2",
          "x1": 0.576,
          "y1": 0.0,
          "x2": 0.288,
          "y2": 0.49883,
          "classes": [
            "dag_edge",
            "golden"
          ],
          "channel": "clear"
        },
        {
          "kind": "segment",
          "id": "E_0_3",
          "x1": 0.0,
          "y1": 0.0,
          "x2": -0.288,
          "y2": 0.49883,
          "classes": [
            "dag_edge",
            "golden"
          ],
          "channel": "clear"
        },
        {
          "kind": "segment",
          "id": "E_2_3",
          "x1": 0.288,
          "y1": 0.49883,
          "x2": -0.288,
          "y2": 0.49883,
          "classes": [
            "dag_edge",
            "golden"
          ],
          "channel": "clear"
        },
        {
          "kind": "segment",
          "id": "E_0_4",
          "x1": 0.0,
          "y1": 0.0,
          "x2": -0.576,
          "y2": 0.0,
          "classes": [
            "dag_edge",
            "golden"
          ],
          "channel": "clear"
        },
        {
          "kind": "segment",
          "id": "E_3_4",
          "x1": -0.288,
          "y1": 0.49883,
          "x2": -0.576,
          "y2": 0.0,
          "classes": [
            "dag_edge",
            "golden"
          ],
          "channel": "clear"
        },
        {
          "kind": "segment",
          "id": "E_0_5",
          "x1": 0.0,
          "y1": 0.0,
          "x2": -0.288,
          "y2": -0.49883,
          "classes": [
            "dag_edge",
            "golden"
          ],
          "channel": "clear"
        },
        {
          "kind": "segment",
          "id": "E_2_5",
          "x1": 0.288,
          "y1": 0.49883,
          "x2": -0.288,
          "y2": -0.49883,
          "classes": [
            "dag_edge",
            "golden"
          ],
          "channel": "clear"
        },
        {
          "kind": "segment",
          "id": "E_4_5",
          "x1": -0.576,
          "y1": 0.0,
          "x2": -0.288,
          "y2": -0.49883,
          "classes": [
            "dag_edge",
            "golden"
          ],
          "channel": "clear"
        },
        {
          "kind": "segment",
          "id": "E_0_6",
          "x1": 0.0,
          "y1": 0.0,
          "x2": 0.288,
          "y2": -0.49883,
          "classes": [
            "dag_edge",
            "golden"
          ],
          "channel": "clear"
        },
        {
          "kind": "segment",
          "id": "E_5_6",
          "x1": -0.288,
          "y1": -0.49883,
          "x2": 0.288,
          "y2": -0.49883,
          "classes": [
            "dag_edge",
            "golden"
          ],
          "channel": "clear"
        },
        {
          "kind": "circle",
          "id": "Fiduciary_Inner",
          "cx": 0.0,
          "cy": 0.0,
          "r": 0.72,
          "classes": [
            "vesica"
          ],
          "channel": "clear"
        },
        {
          "kind": "circle",
          "id": "Fiduciary_Outer",
          "cx": 0.0,
          "cy": 0.0,
          "r": 0.828,
          "classes": [
            "golden"
          ],
          "channel": "clear"
        }
      ],
      "fiduciary_bits_49": [
        0,
        1,
        0,
        1,
        1,
        1,
        1,
        0,
        0,
        1,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        1,
        0,
        1,
        0,
        0,
        0,
        0,
        0,
        1,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        1,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        1,
        0,
        0,
        0,
        0,
        0,
        0,
        0
      ]
    }
  ],
  "dag_seed": {
    "nodes": [
      {
        "index": 0,
        "prop": "I.1",
        "title": "Equilateral Triangle & Vesica Locus"
      },
      {
        "index": 1,
        "prop": "I.2",
        "title": "Transfer of Equal Segment"
      },
      {
        "index": 2,
        "prop": "I.3",
        "title": "Subtraction of Greater/Lesser Segment"
      },
      {
        "index": 3,
        "prop": "I.9",
        "title": "Rectilinear Angle Bisection"
      },
      {
        "index": 4,
        "prop": "I.10",
        "title": "Bisection of Finite Segment"
      },
      {
        "index": 5,
        "prop": "I.11",
        "title": "Orthogonal Line Erection"
      },
      {
        "index": 6,
        "prop": "I.47",
        "title": "Orthogonal Quadrance Theorem"
      }
    ],
    "edges": [
      [
        0,
        1
      ],
      [
        1,
        2
      ],
      [
        0,
        3
      ],
      [
        2,
        3
      ],
      [
        0,
        4
      ],
      [
        3,
        4
      ],
      [
        0,
        5
      ],
      [
        2,
        5
      ],
      [
        4,
        5
      ],
      [
        0,
        6
      ],
      [
        5,
        6
      ]
    ]
  },
  "bom": [
    {
      "part_id": "MK1-01",
      "station": "Base",
      "name": "Golden Kinematic Optical Rail",
      "qty": 1,
      "material": "Fine-grain black basalt or hard-anodized 6061-T6 aluminum",
      "dimensions": "180.0 x 80.0 x 24.0 mm",
      "specification": "90-deg central V-groove, +/-0.02 mm station detents at z_k = u * phi^k"
    },
    {
      "part_id": "MK1-02",
      "station": "Z0 (0.000 mm)",
      "name": "Plate 0 \u2014 Vesica Keystone Aperture Mask",
      "qty": 1,
      "material": "UV-grade fused silica (JGS1 / Corning 7980) + etched brass/Cr mask",
      "dimensions": "50.0 x 50.0 x 2.0 mm",
      "specification": "Pinholes A, B (20.00 mm chord), C, D, M, PhiInv, Phi (+/-5 um)"
    },
    {
      "part_id": "MK1-03",
      "station": "Z1 (32.361 mm)",
      "name": "Collimator / Condenser Singlet L1",
      "qty": 1,
      "material": "Uncoated UV fused silica (n_D = 1.4585)",
      "dimensions": "Dia 38.1 mm, f = 32.36 mm",
      "specification": "Planoconvex singlet in kinematic slip-ring; 40-20 scratch-dig"
    },
    {
      "part_id": "MK1-04",
      "station": "Z2 (52.361 mm)",
      "name": "Rotary Reticle Stage & ZrO2 Bearing",
      "qty": 1,
      "material": "Phosphor bronze / full-complement zirconia (ZrO2) dry race",
      "dimensions": "OD 72.0 mm, ID 50.2 mm square seat",
      "specification": "Lubricant-free passive 360-deg azimuth rotation with 22.5-deg detents"
    },
    {
      "part_id": "MK1-05",
      "station": "Z2 (T1 Set)",
      "name": "Primer Reticles P1-P3 (Chrome-on-Quartz)",
      "qty": 3,
      "material": "Low-reflective CrOx/Cr on fused silica",
      "dimensions": "50.0 x 50.0 x 1.5 mm",
      "specification": "OD >= 4.0 optical density, 1.5 um minimum line feature resolution"
    },
    {
      "part_id": "MK1-06",
      "station": "Z2 (T2 Layer)",
      "name": "Plate 4 \u2014 Dual-Azimuth Birefringent Waveplate",
      "qty": 1,
      "material": "Patterned quartz / mica retarder or fs-laser nanograting in SiO2",
      "dimensions": "50.0 x 50.0 x 2.0 mm",
      "specification": "Ch-A psi=45 deg (OPD 280 nm); Ch-B psi=0 deg (OPD 560 nm); >99% clear T"
    },
    {
      "part_id": "MK1-07",
      "station": "Z2 (T3 Layer)",
      "name": "Plate 5 \u2014 Hexagonal DAG Seed & Vernier Pair",
      "qty": 1,
      "material": "Dual counter-rotating chrome-on-quartz masks",
      "dimensions": "50.0 x 50.0 x 3.0 mm assembly",
      "specification": "7-node I.1..I.47 graph + 49-sector radial adjacency fiduciary ring"
    },
    {
      "part_id": "MK1-08",
      "station": "Z3 (84.721 mm)",
      "name": "Brewster Polarizer & Analyzer Flats (B3a, B3b)",
      "qty": 2,
      "material": "Uncoated optical fused silica, wedged/blackened rear trap",
      "dimensions": "50.0 x 70.0 x 3.0 mm",
      "specification": "lambda/4 flatness; kinematic cradle fixed at theta_B = 55.564 deg"
    },
    {
      "part_id": "MK1-09",
      "station": "Z3 Cradle",
      "name": "Orthogonal Brewster Periscope / Analyzer Mount",
      "qty": 1,
      "material": "Anodized aluminum / brass flexure",
      "dimensions": "64.0 x 64.0 x 68.0 mm",
      "specification": "Rotates analyzer plane from alpha_A = 0 deg (parallel) to 90 deg (crossed)"
    },
    {
      "part_id": "MK1-10",
      "station": "Z4 (137.082 mm)",
      "name": "Ground-Silica Translucent Projection Screen",
      "qty": 1,
      "material": "220-grit diamond-lapped fused silica diffuser plate",
      "dimensions": "75.0 x 75.0 x 2.0 mm",
      "specification": "Front/rear viewable Lambertian matte screen with engraved 20 mm datum"
    },
    {
      "part_id": "MK1-11",
      "station": "Accessory",
      "name": "Passive Solar Heliostat / Bench LED Pinhole Source",
      "qty": 1,
      "material": "First-surface SiO2/Al mirror or 5000K 1mm-emitter bench lamp",
      "dimensions": "External input along Z-axis",
      "specification": "Provides broadband unpolarized beam; zero power inside archive chassis"
    }
  ]
};
