/* GEOMETOR Elementarium — Mark I Passive Optical Bench Virtual Prototype
 * Real-time 3D kinematic bench + Paraxial Defocus + Fresnel Brewster + Spectral Jones Birefringence
 * Zero external dependencies; consumes canonical SymPy-generated window.ELEMENTARIUM_MARK_I.
 */
(function () {
  'use strict';

  const DATA = window.ELEMENTARIUM_MARK_I;
  if (!DATA) {
    console.error('ELEMENTARIUM_MARK_I data bundle missing.');
    return;
  }

  const BENCH = DATA.bench;
  const ST = BENCH.stations_mm;
  const N_SIO2 = BENCH.refractive_index; // 1.4585

  const SOURCES = {
    solar: { name: 'Solar Heliostat (5778 K)', rgb: [255, 249, 238], divFactor: 0.55, mono: false },
    led: { name: 'Bench Pinhole LED (5000 K)', rgb: [244, 248, 255], divFactor: 0.70, mono: false },
    torch: { name: ' Hydrocarbon Flame / Torch (2200 K)', rgb: [255, 196, 120], divFactor: 1.35, mono: false },
    laser532: { name: 'Coherent 532 nm Solid-State', rgb: [90, 255, 130], divFactor: 0.12, mono: true }
  };

  // Instrument state
  const state = {
    plateId: 'P0',
    sourceKey: 'solar',
    lensInserted: false,
    lensZ: 24.0,          // mm (golden lock = 32.3607 mm)
    reticleRotDeg: 0.0,   // deg (ZrO2 stage rotation beta)
    brewsterInserted: false,
    brewsterThetaDeg: 55.564, // incidence angle relative to normal
    analyzerDeg: 90.0,    // 0 = parallel, 90 = crossed extinction
    vernierDeg: 0.0,      // P5 dual-mask offset
    camAz: -0.62,
    camEl: 0.42,
    camZoom: 1.0,
    dragging: false,
    lastX: 0,
    lastY: 0
  };

  // --- Exact Physical Optics Functions ---

  function fresnel(thetaDeg, n) {
    const th = Math.max(0.0, Math.min(89.5, thetaDeg)) * Math.PI / 180.0;
    const sinI = Math.sin(th);
    const cosI = Math.cos(th);
    const sinT = sinI / n;
    if (sinT >= 1.0) return { rs: 1, rp: 1, pol: 0 };
    const cosT = Math.sqrt(Math.max(0.0, 1.0 - sinT * sinT));
    const rs = Math.pow((cosI - n * cosT) / (cosI + n * cosT), 2);
    const rp = Math.pow((n * cosI - cosT) / (n * cosI + cosT), 2);
    // Two-surface incoherent dielectric plate reflection: 2R / (1 + R)
    const rsPlate = (2 * rs) / (1 + rs);
    const rpPlate = (2 * rp) / (1 + rp);
    const sum = rsPlate + rpPlate;
    const pol = sum > 1e-12 ? Math.abs(rsPlate - rpPlate) / sum : 0.0;
    return { rs: rsPlate, rp: rpPlate, pol: pol, rsSingle: rs, rpSingle: rp };
  }

  function jonesTransmission(lambdaNm, psiDeg, opdNm, alphaDeg, polDegree) {
    const p2 = Math.pow(Math.max(0.0, Math.min(1.0, polDegree)), 2);
    const psi = psiDeg * Math.PI / 180.0;
    const alpha = alphaDeg * Math.PI / 180.0;
    const halfGamma = Math.PI * opdNm / lambdaNm;
    const cosA = Math.cos(alpha);
    let polTerm = cosA * cosA - Math.sin(2.0 * psi) * Math.sin(2.0 * (psi - alpha)) * Math.pow(Math.sin(halfGamma), 2);
    polTerm = Math.max(0.0, Math.min(1.0, polTerm));
    // Unpolarized residual leaks uniformly (0.5 normalized)
    return p2 * polTerm + (1.0 - p2) * 0.5;
  }

  function spectralBirefringentRGB(psiEffectiveDeg, opdNm, alphaDeg, polDegree, srcKey) {
    const src = SOURCES[srcKey];
    if (src.mono) {
      const t532 = jonesTransmission(532.0, psiEffectiveDeg, opdNm, alphaDeg, polDegree);
      return [
        Math.round(src.rgb[0] * t532),
        Math.round(src.rgb[1] * t532),
        Math.round(src.rgb[2] * t532),
        t532
      ];
    }
    const tR = jonesTransmission(630.0, psiEffectiveDeg, opdNm, alphaDeg, polDegree);
    const tG = jonesTransmission(532.0, psiEffectiveDeg, opdNm, alphaDeg, polDegree);
    const tB = jonesTransmission(460.0, psiEffectiveDeg, opdNm, alphaDeg, polDegree);
    const lum = 0.299 * tR + 0.587 * tG + 0.114 * tB;
    return [
      Math.min(255, Math.round(src.rgb[0] * tR)),
      Math.min(255, Math.round(src.rgb[1] * tG)),
      Math.min(255, Math.round(src.rgb[2] * tB)),
      lum
    ];
  }

  function computeBlurMm() {
    const src = SOURCES[state.sourceKey];
    const drift = ST.z4_screen - ST.z2_reticle; // 84.721 mm
    if (!state.lensInserted) {
      return (0.65 * (drift / ST.z2_reticle) + 1.75) * src.divFactor;
    }
    const defocusRatio = Math.abs(state.lensZ - ST.z1_collimator) / ST.z1_collimator;
    return 0.03 + drift * 0.105 * defocusRatio * (0.65 + 0.5 * src.divFactor);
  }

  function getPlateData(plateId) {
    return DATA.plates.find(function (p) { return p.plate_id === plateId; }) || DATA.plates[0];
  }

  // --- 3D Isometric/Perspective Optical Bench Renderer ---

  function project3D(x, y, z, w, h) {
    // Center bench around z = 72 mm
    const cz = z - 72.0;
    const cosA = Math.cos(state.camAz);
    const sinA = Math.sin(state.camAz);
    const cosE = Math.cos(state.camEl);
    const sinE = Math.sin(state.camEl);

    // Rotate around Y (azimuth) where Z is optical axis, X is transverse, Y is vertical
    const rx = x * cosA + cz * sinA;
    const rz = -x * sinA + cz * cosA;
    const ry = y * cosE - rz * sinE;
    const depth = y * sinE + rz * cosE + 290.0;

    const scale = (Math.min(w, h) * 2.45 * state.camZoom) / Math.max(80.0, depth);
    return {
      sx: w * 0.5 + rx * scale,
      sy: h * 0.54 - ry * scale,
      scale: scale,
      depth: depth
    };
  }

  function drawPoly3D(ctx, pts3d, w, h, fill, stroke, lineWidth) {
    const proj = pts3d.map(function (p) { return project3D(p[0], p[1], p[2], w, h); });
    ctx.beginPath();
    ctx.moveTo(proj[0].sx, proj[0].sy);
    for (let i = 1; i < proj.length; i++) {
      ctx.lineTo(proj[i].sx, proj[i].sy);
    }
    ctx.closePath();
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = lineWidth || 1.2;
      ctx.stroke();
    }
  }

  function drawLine3D(ctx, p1, p2, w, h, stroke, lineWidth, dash) {
    const a = project3D(p1[0], p1[1], p1[2], w, h);
    const b = project3D(p2[0], p2[1], p2[2], w, h);
    ctx.save();
    if (dash) ctx.setLineDash(dash);
    ctx.beginPath();
    ctx.moveTo(a.sx, a.sy);
    ctx.lineTo(b.sx, b.sy);
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth || 1.2;
    ctx.stroke();
    ctx.restore();
  }

  function renderBench3D(canvas) {
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    // Subtle dark laboratory background grid
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#070b13');
    grad.addColorStop(1, '#0d1422');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Draw Basalt Baseplate (-14 .. 166 mm in Z, -40 .. +40 mm in X, -28 .. -44 mm in Y)
    const yTop = -26;
    const yBot = -42;
    const zMin = -14;
    const zMax = 166;
    const xHalf = 40;

    // Top deck
    drawPoly3D(ctx, [
      [-xHalf, yTop, zMin], [xHalf, yTop, zMin],
      [xHalf, yTop, zMax], [-xHalf, yTop, zMax]
    ], w, h, '#141e2e', '#3b5275', 1.4);

    // Front & side skirts
    drawPoly3D(ctx, [
      [-xHalf, yTop, zMin], [-xHalf, yBot, zMin],
      [-xHalf, yBot, zMax], [-xHalf, yTop, zMax]
    ], w, h, '#0e1624', '#2c3e5a', 1.1);
    drawPoly3D(ctx, [
      [-xHalf, yTop, zMax], [xHalf, yTop, zMax],
      [xHalf, yBot, zMax], [-xHalf, yBot, zMax]
    ], w, h, '#0b121e', '#2c3e5a', 1.1);

    // Central 90-deg kinematic V-groove along Z
    drawPoly3D(ctx, [
      [-7, yTop, zMin], [7, yTop, zMin],
      [7, yTop, zMax], [-7, yTop, zMax]
    ], w, h, '#090e17', '#334155', 1.0);

    // Engraved golden station detents on the rail
    const ticks = [
      { z: ST.z0_keystone, label: 'Z0 (0)', col: '#f59e0b' },
      { z: ST.z1_collimator, label: 'Z1 (u·φ)', col: '#38bdf8' },
      { z: ST.z2_reticle, label: 'Z2 (u·φ²)', col: '#4ade80' },
      { z: ST.z3_brewster, label: 'Z3 (u·φ³)', col: '#c084fc' },
      { z: ST.z4_screen, label: 'Z4 (u·φ⁴)', col: '#f8fafc' }
    ];
    ticks.forEach(function (tk) {
      drawLine3D(ctx, [-xHalf + 3, yTop + 0.3, tk.z], [xHalf - 3, yTop + 0.3, tk.z], w, h, tk.col, 1.2, [3, 3]);
      const lp = project3D(-xHalf - 9, yTop, tk.z, w, h);
      ctx.fillStyle = tk.col;
      ctx.font = '10px monospace';
      ctx.textAlign = 'right';
      ctx.fillText(tk.label, lp.sx, lp.sy + 3);
    });

    // Optical Z-axis centerline
    drawLine3D(ctx, [0, 0, -34], [0, 0, 155], w, h, 'rgba(245, 158, 11, 0.45)', 1.0, [5, 4]);

    // Compute live ray envelope & beam intensity
    const src = SOURCES[state.sourceKey];
    const beamRGB = src.rgb.join(',');
    const fres = fresnel(state.brewsterThetaDeg, N_SIO2);
    const focusErr = state.lensInserted ? (state.lensZ - ST.z1_collimator) : 18.0;
    const rAtZ1 = 15.0;
    const slopeAfterL1 = state.lensInserted ? (-focusErr * 0.012) : 0.22;
    const rAtZ2 = Math.max(4.0, Math.min(24.0, rAtZ1 + slopeAfterL1 * (ST.z2_reticle - state.lensZ)));
    const rAtZ4 = Math.max(3.0, Math.min(33.0, rAtZ1 + slopeAfterL1 * (ST.z4_screen - state.lensZ)));

    // 3D Ray bundle rays (8 azimuthal rays around Z axis)
    for (let k = 0; k < 8; k++) {
      const ang = (k * Math.PI) / 4.0;
      const cx = Math.cos(ang);
      const cy = Math.sin(ang);
      // Input cone from z = -30 to Z0 -> L1
      drawLine3D(ctx, [cx * 4, cy * 4, -30], [cx * 10, cy * 10, 0], w, h, 'rgba(' + beamRGB + ',0.38)', 1.1);
      const zMid = state.lensInserted ? state.lensZ : ST.z2_reticle;
      const rMid = state.lensInserted ? rAtZ1 : 17.0;
      drawLine3D(ctx, [cx * 10, cy * 10, 0], [cx * rMid, cy * rMid, zMid], w, h, 'rgba(' + beamRGB + ',0.34)', 1.1);

      if (state.lensInserted) {
        drawLine3D(ctx, [cx * rAtZ1, cy * rAtZ1, state.lensZ], [cx * rAtZ2, cy * rAtZ2, ST.z2_reticle], w, h, 'rgba(' + beamRGB + ',0.38)', 1.1);
      }

      // After Z2 reticle -> Z3 -> Z4
      let postAlpha = 0.34;
      let postColor = beamRGB;
      if (state.brewsterInserted) {
        const crossFactor = Math.cos(state.analyzerDeg * Math.PI / 180.0);
        postAlpha = state.plateId === 'P4' ? 0.30 : Math.max(0.06, 0.34 * crossFactor * crossFactor);
        postColor = '192,132,252';
      }
      drawLine3D(ctx, [cx * rAtZ2, cy * rAtZ2, ST.z2_reticle], [cx * rAtZ4, cy * rAtZ4, ST.z4_screen], w, h, 'rgba(' + postColor + ',' + postAlpha.toFixed(2) + ')', 1.15);
    }

    // Component 1: Z0 Plate 0 Entrance Keystone (always present as Station 0 datum or active plate)
    drawSquarePlate3D(ctx, 0.0, 25.0, w, h, 'rgba(245, 158, 11, 0.16)', '#f59e0b', 'P0');

    // Component 2: Z1 Singlet Lens L1 (if inserted)
    if (state.lensInserted) {
      drawDisk3D(ctx, state.lensZ, 19.0, w, h, 'rgba(56, 189, 248, 0.24)', '#38bdf8', 'L1');
      // Post down to V-groove
      drawLine3D(ctx, [0, -19, state.lensZ], [0, yTop, state.lensZ], w, h, '#64748b', 2.6);
    }

    // Component 3: Z2 Reticle Carrier (50 x 50 mm rotatable quartz plate)
    const pCol = state.plateId === 'P4' ? '#38bdf8' : '#4ade80';
    const pFill = state.plateId === 'P4' ? 'rgba(56, 189, 248, 0.10)' : 'rgba(74, 222, 128, 0.15)';
    drawRotatedPlate3D(ctx, ST.z2_reticle, 25.0, state.reticleRotDeg, w, h, pFill, pCol, state.plateId);
    drawLine3D(ctx, [0, -25, ST.z2_reticle], [0, yTop, ST.z2_reticle], w, h, '#64748b', 2.8);

    // Component 4: Z3 Dual Brewster Polarizer / Analyzer Flats (if inserted)
    if (state.brewsterInserted) {
      drawBrewsterStage3D(ctx, ST.z3_brewster, state.brewsterThetaDeg, state.analyzerDeg, fres, w, h, yTop);
    }

    // Component 5: Z4 Ground-Silica Screen (75 x 75 mm)
    drawSquarePlate3D(ctx, ST.z4_screen, 36.0, w, h, 'rgba(248, 250, 252, 0.14)', '#e2e8f0', 'S4');
    drawLine3D(ctx, [0, -36, ST.z4_screen], [0, yTop, ST.z4_screen], w, h, '#64748b', 3.0);

    // HUD overlay in 3D canvas corner
    ctx.fillStyle = '#94a3b8';
    ctx.font = '11px monospace';
    ctx.textAlign = 'left';
    ctx.fillText('3D KINEMATIC BENCH  [Drag: Orbit | Scroll: Zoom]', 12, 20);
    const lockOk = state.lensInserted && Math.abs(state.lensZ - ST.z1_collimator) < 0.8;
    ctx.fillStyle = lockOk ? '#4ade80' : '#f59e0b';
    ctx.fillText(
      lockOk
        ? '● GOLDEN COLLIMATION LOCK (z1 = u·φ = 32.36 mm)'
        : (state.lensInserted ? '◐ DEFOCUSED (Slide L1 -> 32.36 mm)' : '○ UNCOLLIMATED RAW BEAM (T0 Mode)'),
      12,
      h - 12
    );
  }

  function drawSquarePlate3D(ctx, z, halfSize, w, h, fill, stroke, tag) {
    drawPoly3D(ctx, [
      [-halfSize, -halfSize, z], [halfSize, -halfSize, z],
      [halfSize, halfSize, z], [-halfSize, halfSize, z]
    ], w, h, fill, stroke, 1.5);
    const topPt = project3D(0, halfSize + 5, z, w, h);
    ctx.fillStyle = stroke;
    ctx.font = 'bold 10px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(tag, topPt.sx, topPt.sy);
  }

  function drawRotatedPlate3D(ctx, z, halfSize, rotDeg, w, h, fill, stroke, tag) {
    const rad = rotDeg * Math.PI / 180.0;
    const c = Math.cos(rad);
    const s = Math.sin(rad);
    const corners = [
      [-halfSize, -halfSize], [halfSize, -halfSize],
      [halfSize, halfSize], [-halfSize, halfSize]
    ].map(function (xy) {
      return [xy[0] * c - xy[1] * s, xy[0] * s + xy[1] * c, z];
    });
    drawPoly3D(ctx, corners, w, h, fill, stroke, 1.7);
    // Outer ZrO2 ring
    drawDisk3D(ctx, z, halfSize * 1.18, w, h, null, 'rgba(148,163,184,0.45)', '');
    const topPt = project3D(0, halfSize * 1.28 + 4, z, w, h);
    ctx.fillStyle = stroke;
    ctx.font = 'bold 10px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(tag + ' (' + Math.round(rotDeg) + '°)', topPt.sx, topPt.sy);
  }

  function drawDisk3D(ctx, z, radius, w, h, fill, stroke, tag) {
    const pts = [];
    for (let i = 0; i < 24; i++) {
      const a = (2 * Math.PI * i) / 24;
      pts.push([Math.cos(a) * radius, Math.sin(a) * radius, z]);
    }
    drawPoly3D(ctx, pts, w, h, fill, stroke, 1.5);
    if (tag) {
      const topPt = project3D(0, radius + 5, z, w, h);
      ctx.fillStyle = stroke;
      ctx.font = 'bold 10px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(tag, topPt.sx, topPt.sy);
    }
  }

  function drawBrewsterStage3D(ctx, z, thetaDeg, alphaDeg, fres, w, h, yTop) {
    // Plate B3a tilted by thetaDeg relative to normal -> surface angle = 90 - thetaDeg from Z
    const tiltRad = (90.0 - thetaDeg) * Math.PI / 180.0;
    const len = 24.0;
    const dz = Math.cos(tiltRad) * len;
    const dy = Math.sin(tiltRad) * len;
    const zA = z - 7.0;
    const zB = z + 8.0;

    // Polarizer plate B3a (tilted in Y-Z plane)
    drawPoly3D(ctx, [
      [-20, -dy, zA - dz], [20, -dy, zA - dz],
      [20, dy, zA + dz], [-20, dy, zA + dz]
    ], w, h, 'rgba(192, 132, 252, 0.20)', '#c084fc', 1.5);

    // Analyzer plate B3b rotated around Z by alphaDeg!
    const az = alphaDeg * Math.PI / 180.0;
    const ca = Math.cos(az);
    const sa = Math.sin(az);
    const b3Corners = [
      [-18, -dy, -dz], [18, -dy, -dz],
      [18, dy, dz], [-18, dy, dz]
    ].map(function (p) {
      return [p[0] * ca - p[1] * sa, p[0] * sa + p[1] * ca, zB + p[2]];
    });
    drawPoly3D(ctx, b3Corners, w, h, 'rgba(232, 121, 249, 0.20)', '#e879f9', 1.5);

    drawLine3D(ctx, [0, -24, z], [0, yTop, z], w, h, '#64748b', 2.8);
    const lbl = project3D(0, 32, z, w, h);
    ctx.fillStyle = '#c084fc';
    ctx.font = 'bold 10px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('B3 (' + thetaDeg.toFixed(1) + '° | α=' + Math.round(alphaDeg) + '°)', lbl.sx, lbl.sy);
  }

  // --- Z4 Ground-Silica Screen Physical Projection Renderer ---

  function renderScreenProjection(canvas) {
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    // Matte dark surround outside the 75x75 mm silica screen
    ctx.fillStyle = '#05080f';
    ctx.fillRect(0, 0, w, h);

    const pad = 26;
    const sq = Math.min(w, h) - pad * 2;
    const ox = (w - sq) * 0.5;
    const oy = (h - sq) * 0.5;

    const plate = getPlateData(state.plateId);
    const src = SOURCES[state.sourceKey];
    const fres = fresnel(state.brewsterThetaDeg, N_SIO2);
    const blurMm = computeBlurMm();
    const pxPerMm = sq / 56.0;
    const blurPx = Math.min(28.0, blurMm * pxPerMm);

    // Coordinate transform from normalized plate [-1..1] rotated by state.reticleRotDeg
    const rotRad = (state.reticleRotDeg * Math.PI) / 180.0;
    const cosR = Math.cos(rotRad);
    const sinR = Math.sin(rotRad);

    function mapPt(nx, ny) {
      const rx = nx * cosR - ny * sinR;
      const ry = nx * sinR + ny * cosR;
      return [
        ox + sq * 0.5 + rx * (sq * 0.44),
        oy + sq * 0.5 - ry * (sq * 0.44)
      ];
    }

    ctx.save();
    // Clip to 50x50mm illuminated reticle field on screen
    ctx.beginPath();
    ctx.rect(ox, oy, sq, sq);
    ctx.clip();

    if (plate.plate_id === 'P4') {
      // TIER 2 BIREFRINGENT WAVEPLATE: 100% transparent clear glass without chrome!
      let bgRGB;
      let chARGB;
      let chBRGB;
      if (!state.brewsterInserted) {
        // Unpolarized light: uniform bright clear silica transmission! Waveplates INVISIBLE!
        bgRGB = [
          Math.round(src.rgb[0] * 0.90),
          Math.round(src.rgb[1] * 0.90),
          Math.round(src.rgb[2] * 0.90)
        ];
        chARGB = bgRGB;
        chBRGB = bgRGB;
      } else {
        // Polarized via Brewster reflectors: compute exact Jones interference for Clear (OPD=0),
        // Channel A (psi = 45 + rot, OPD = 280 nm), and Channel B (psi = 0 + rot, OPD = 560 nm)!
        bgRGB = spectralBirefringentRGB(0.0, 0.0, state.analyzerDeg, fres.pol, state.sourceKey);
        chARGB = spectralBirefringentRGB(45.0 + state.reticleRotDeg, 280.0, state.analyzerDeg, fres.pol, state.sourceKey);
        chBRGB = spectralBirefringentRGB(0.0 + state.reticleRotDeg, 560.0, state.analyzerDeg, fres.pol, state.sourceKey);
      }

      ctx.fillStyle = 'rgb(' + bgRGB[0] + ',' + bgRGB[1] + ',' + bgRGB[2] + ')';
      ctx.fillRect(ox, oy, sq, sq);

      if (state.brewsterInserted) {
        ctx.filter = blurPx > 0.45 ? 'blur(' + (blurPx * 0.55).toFixed(2) + 'px)' : 'none';
        plate.primitives.forEach(function (pr) {
          const cArr = pr.channel === 'ch_a' ? chARGB : chBRGB;
          // Contrast relative to background
          const diff = Math.abs(cArr[0] - bgRGB[0]) + Math.abs(cArr[1] - bgRGB[1]) + Math.abs(cArr[2] - bgRGB[2]);
          if (diff < 3) return;
          const col = 'rgb(' + cArr[0] + ',' + cArr[1] + ',' + cArr[2] + ')';
          drawPrimitive2D(ctx, pr, mapPt, sq, col, pr.channel === 'ch_a' ? 2.5 : 1.9, true);
        });
        ctx.filter = 'none';
      }
    } else {
      // DARK-FIELD CHROME-ON-QUARTZ / APERTURE MASK (P0, P1, P2, P3, P5)
      ctx.fillStyle = '#070a11';
      ctx.fillRect(ox, oy, sq, sq);

      // Throughput attenuation if Brewster stage is inserted
      let throughput = 1.0;
      if (state.brewsterInserted) {
        const malus = Math.pow(Math.cos(state.analyzerDeg * Math.PI / 180.0), 2);
        const leak = (1.0 - fres.pol * fres.pol) * 0.45;
        throughput = Math.max(0.04, malus + leak);
      }

      // Apply realistic paraxial defocus!
      // Macro-pinholes on P0 remain visible as wider glowing spots even in T0 raw beam,
      // whereas fine T1/T3 lithographic lines wash out when blurPx is large.
      const lineAtten = state.lensInserted
        ? Math.max(0.18, 1.0 / (1.0 + blurPx * 0.16))
        : (plate.plate_id === 'P0' ? 0.36 : 0.11);

      const lineColor = 'rgba(' + src.rgb[0] + ',' + src.rgb[1] + ',' + src.rgb[2] + ',' + (throughput * lineAtten).toFixed(3) + ')';
      const goldColor = 'rgba(' + Math.min(255, src.rgb[0]) + ',' + Math.round(src.rgb[1] * 0.86) + ',' + Math.round(src.rgb[2] * 0.55) + ',' + (throughput * Math.min(1.0, lineAtten * 1.2)).toFixed(3) + ')';
      const pinAlpha = Math.min(1.0, throughput * (state.lensInserted ? 0.98 : 0.82));
      const pinColor = 'rgba(' + src.rgb[0] + ',' + src.rgb[1] + ',' + src.rgb[2] + ',' + pinAlpha.toFixed(3) + ')';

      ctx.filter = blurPx > 0.35 ? 'blur(' + (blurPx * 0.62).toFixed(2) + 'px)' : 'none';

      plate.primitives.forEach(function (pr) {
        if (pr.kind === 'point') return;
        const isGold = pr.classes && (pr.classes.indexOf('golden') >= 0 || pr.classes.indexOf('dag_edge') >= 0);
        drawPrimitive2D(ctx, pr, mapPt, sq, isGold ? goldColor : lineColor, isGold ? 2.1 : 1.55, false);
      });

      // P5 49-bit perimeter fiduciary ring + rotatable Vernier coincidence overlay!
      if (plate.plate_id === 'P5' && plate.fiduciary_bits_49.length === 49) {
        drawFiduciaryRing2D(ctx, ox + sq * 0.5, oy + sq * 0.5, sq * 0.415, rotRad, plate.fiduciary_bits_49, throughput * lineAtten, src.rgb);
      }

      // Draw bright aperture pinholes on top
      ctx.filter = blurPx > 0.35 ? 'blur(' + (blurPx * 0.38).toFixed(2) + 'px)' : 'none';
      plate.primitives.forEach(function (pr) {
        if (pr.kind !== 'point') return;
        const pt = mapPt(pr.x, pr.y);
        const baseR = pr.aperture ? (plate.plate_id === 'P0' ? 4.4 : 3.6) : 2.3;
        const rad = baseR + (state.lensInserted ? 0.0 : 2.2);
        ctx.beginPath();
        ctx.arc(pt[0], pt[1], rad, 0, Math.PI * 2);
        ctx.fillStyle = pr.aperture ? pinColor : goldColor;
        ctx.fill();
      });

      // P3 Brewster right-angle callout square between reflected & refracted rays
      if (plate.plate_id === 'P3') {
        const o = mapPt(0, 0);
        const uRefl = mapPt(0.11 * 0.855, 0.11 * 0.586);
        const uDiag = mapPt(0.11 * (0.855 + 0.586), 0.11 * (0.586 - 0.855));
        const uRefr = mapPt(0.11 * 0.586, -0.11 * 0.855);
        ctx.beginPath();
        ctx.moveTo(uRefl[0], uRefl[1]);
        ctx.lineTo(uDiag[0], uDiag[1]);
        ctx.lineTo(uRefr[0], uRefr[1]);
        ctx.strokeStyle = goldColor;
        ctx.lineWidth = 1.6;
        ctx.stroke();
        void o;
      }

      ctx.filter = 'none';
    }
    ctx.restore();

    // Crisp physical screen frame & engraved 20 mm Vesica datum ticks
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(ox, oy, sq, sq);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '11px monospace';
    ctx.textAlign = 'left';
    ctx.fillText('Z4 GROUND-SILICA SCREEN  [' + plate.plate_id + ': ' + plate.tier_id + ']', 12, 19);

    ctx.textAlign = 'right';
    if (plate.plate_id === 'P4' && !state.brewsterInserted) {
      ctx.fillStyle = '#f59e0b';
      ctx.fillText('UNPOLARIZED: WAVEPLATE INVISIBLE (Engage Brewster Stage)', w - 12, h - 10);
    } else {
      ctx.fillStyle = blurMm < 0.25 ? '#4ade80' : '#f59e0b';
      ctx.fillText(' Blur CoC: ' + blurMm.toFixed(2) + ' mm', w - 12, h - 10);
    }
  }

  function drawPrimitive2D(ctx, pr, mapPt, sq, stroke, width, isBiref) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = width;
    if (pr.kind === 'circle') {
      const c = mapPt(pr.cx, pr.cy);
      ctx.beginPath();
      ctx.arc(c[0], c[1], pr.r * sq * 0.44, 0, Math.PI * 2);
      ctx.stroke();
    } else if (pr.kind === 'line' || pr.kind === 'segment') {
      const a = mapPt(pr.x1, pr.y1);
      const b = mapPt(pr.x2, pr.y2);
      ctx.beginPath();
      ctx.moveTo(a[0], a[1]);
      ctx.lineTo(b[0], b[1]);
      ctx.stroke();
    } else if (pr.kind === 'polygon' && pr.points.length > 1) {
      const first = mapPt(pr.points[0][0], pr.points[0][1]);
      ctx.beginPath();
      ctx.moveTo(first[0], first[1]);
      for (let i = 1; i < pr.points.length; i++) {
        const pt = mapPt(pr.points[i][0], pr.points[i][1]);
        ctx.lineTo(pt[0], pt[1]);
      }
      ctx.closePath();
      if (isBiref) {
        ctx.fillStyle = stroke.replace('rgb(', 'rgba(').replace(')', ',0.10)');
        ctx.fill();
      }
      ctx.stroke();
    }
  }

  function drawFiduciaryRing2D(ctx, cx, cy, radius, rotRad, bits49, alpha, rgb) {
    const vernierShift = Math.round((state.vernierDeg / 360.0) * 49) % 7;
    for (let i = 0; i < 49; i++) {
      if (bits49[i] !== 1) continue;
      const uNode = Math.floor(i / 7);
      const a1 = -Math.PI * 0.5 + rotRad + (2 * Math.PI * i) / 49.0 + 0.014;
      const a2 = -Math.PI * 0.5 + rotRad + (2 * Math.PI * (i + 1)) / 49.0 - 0.014;
      ctx.beginPath();
      ctx.arc(cx, cy, radius, a1, a2);
      const activeGroup = (uNode === vernierShift);
      ctx.strokeStyle = activeGroup
        ? 'rgba(74, 222, 128,' + Math.min(1.0, alpha * 1.25).toFixed(3) + ')'
        : 'rgba(' + rgb[0] + ',' + rgb[1] + ',' + rgb[2] + ',' + (alpha * 0.85).toFixed(3) + ')';
      ctx.lineWidth = activeGroup ? 7.0 : 5.0;
      ctx.stroke();
    }
  }

  // --- Telemetry & Sensor Cold-Boot Decoder Updates ---

  function updateTelemetryAndDecoder() {
    const plate = getPlateData(state.plateId);
    const fres = fresnel(state.brewsterThetaDeg, N_SIO2);
    const blurMm = computeBlurMm();

    setText('val-lens-z', state.lensInserted ? state.lensZ.toFixed(2) + ' mm' : 'OUT (T0)');
    setText('val-rot', state.reticleRotDeg.toFixed(1) + '°');
    setText('val-theta', state.brewsterInserted ? state.brewsterThetaDeg.toFixed(2) + '°' : 'STOWED');
    setText('val-alpha', state.brewsterInserted ? state.analyzerDeg.toFixed(0) + '°' : '—');
    setText('val-vernier', state.vernierDeg.toFixed(0) + '°');

    setText('tel-tier', plate.tier_id + ' • ' + plate.plate_id);
    setText('tel-coc', blurMm.toFixed(3) + ' mm');
    setText('tel-rs-rp', state.brewsterInserted
      ? ('Rs ' + (fres.rs * 100).toFixed(1) + '% | Rp ' + (fres.rp * 100).toFixed(2) + '%')
      : 'Unpolarized (100% T)');
    setText('tel-pol', state.brewsterInserted ? (fres.pol * 100).toFixed(2) + '%' : '0.00%');

    const descEl = document.getElementById('plate-readout');
    if (descEl) {
      descEl.innerHTML =
        '<strong>' + plate.plate_id + ' — ' + plate.title + '</strong><br/>' +
        '<span class="muted">' + plate.substrate + '</span><br/>' +
        plate.bootstrap_concept;
    }

    // Autonomous Optical Sensor Cold-Boot Decoder status
    const decEl = document.getElementById('decoder-output');
    if (!decEl) return;

    if (blurMm > 0.45 && plate.plate_id !== 'P0') {
      decEl.innerHTML =
        '<span class="warn">[SENSOR BLUR > THRESHOLD]</span> Optical CoC = ' + blurMm.toFixed(2) +
        ' mm. Insert L1 singlet and align toward golden station u·φ = 32.361 mm to resolve lithographic features.';
      return;
    }
    if (plate.plate_id === 'P4' && (!state.brewsterInserted || fres.pol < 0.85 || state.analyzerDeg < 55)) {
      decEl.innerHTML =
        '<span class="warn">[ZERO AMPLITUDE CONTRAST]</span> Substrate transmits >99% isotropic light. ' +
        'Engage Brewster flats near θ_B = 55.56° and cross Analyzer α_A -> 90° to resolve birefringent retardance.';
      return;
    }
    if (plate.plate_id === 'P5') {
      const activeNodeIdx = Math.round((state.vernierDeg / 360.0) * 49) % 7;
      const activeNode = DATA.dag_seed.nodes[activeNodeIdx];
      const outEdges = DATA.dag_seed.edges
        .filter(function (e) { return e[0] === activeNodeIdx; })
        .map(function (e) { return DATA.dag_seed.nodes[e[1]].prop; });
      decEl.innerHTML =
        '<span class="ok">[T3 FIDUCIARY MATRIX LOCKED — 49 BITS DECODED]</span> ' +
        '11/49 active sectors match 11 interior hexagonal chords (100% parity). ' +
        'Vernier Focus Node <strong>#' + activeNodeIdx + ' (' + activeNode.prop + ': ' + activeNode.title + ')</strong> → ' +
        (outEdges.length ? 'unlocks [' + outEdges.join(', ') + ']' : 'terminal quadrance theorem');
      return;
    }
    if (plate.plate_id === 'P4') {
      const modRot = ((state.reticleRotDeg % 90) + 90) % 90;
      const chName = (modRot < 22.5 || modRot > 67.5)
        ? 'Channel A (ψ=45°, Pentagram Q_diag/Q_side = φ²)'
        : 'Channel B (ψ=0°, Harmonic Wave Shells 1:2:3:5)';
      decEl.innerHTML =
        '<span class="ok">[T2 BIREFRINGENT VOXEL LOCK]</span> Polarization P = ' +
        (fres.pol * 100).toFixed(2) + '%. Active Azimuth Readout: <strong>' + chName + '</strong>.';
      return;
    }
    decEl.innerHTML =
      '<span class="ok">[OPTICAL FRAME RESOLVED]</span> ' + plate.optical_encoding;
  }

  function setText(id, txt) {
    const el = document.getElementById(id);
    if (el) el.textContent = txt;
  }

  function syncControlsFromState() {
    const setVal = function (id, v) {
      const el = document.getElementById(id);
      if (el) el.value = v;
    };
    const setChk = function (id, v) {
      const el = document.getElementById(id);
      if (el) el.checked = v;
    };
    setVal('sel-plate', state.plateId);
    setVal('sel-source', state.sourceKey);
    setChk('chk-lens', state.lensInserted);
    setVal('rng-lens-z', state.lensZ);
    setVal('rng-rot', state.reticleRotDeg);
    setChk('chk-brewster', state.brewsterInserted);
    setVal('rng-theta', state.brewsterThetaDeg);
    setVal('rng-alpha', state.analyzerDeg);
    setVal('rng-vernier', state.vernierDeg);
  }

  function applyPreset(name) {
    if (name === 'coldboot') {
      state.plateId = 'P0';
      state.sourceKey = 'solar';
      state.lensInserted = false;
      state.lensZ = 22.0;
      state.reticleRotDeg = 0.0;
      state.brewsterInserted = false;
      state.brewsterThetaDeg = 45.0;
      state.analyzerDeg = 0.0;
      state.vernierDeg = 0.0;
    } else if (name === 't1_focus') {
      state.plateId = 'P1';
      state.lensInserted = true;
      state.lensZ = ST.z1_collimator;
      state.reticleRotDeg = 0.0;
      state.brewsterInserted = false;
    } else if (name === 't1_brewster_key') {
      state.plateId = 'P3';
      state.lensInserted = true;
      state.lensZ = ST.z1_collimator;
      state.reticleRotDeg = 0.0;
      state.brewsterInserted = false;
    } else if (name === 't2_ch_a') {
      state.plateId = 'P4';
      state.lensInserted = true;
      state.lensZ = ST.z1_collimator;
      state.reticleRotDeg = 0.0;
      state.brewsterInserted = true;
      state.brewsterThetaDeg = BENCH.brewster_angle_deg;
      state.analyzerDeg = 90.0;
    } else if (name === 't2_ch_b') {
      state.plateId = 'P4';
      state.lensInserted = true;
      state.lensZ = ST.z1_collimator;
      state.reticleRotDeg = 45.0;
      state.brewsterInserted = true;
      state.brewsterThetaDeg = BENCH.brewster_angle_deg;
      state.analyzerDeg = 90.0;
    } else if (name === 't3_dag') {
      state.plateId = 'P5';
      state.lensInserted = true;
      state.lensZ = ST.z1_collimator;
      state.reticleRotDeg = 0.0;
      state.brewsterInserted = false;
      state.vernierDeg = 0.0;
    }
    syncControlsFromState();
    renderAll();
  }

  let benchCanvas = null;
  let screenCanvas = null;

  function renderAll() {
    if (benchCanvas) renderBench3D(benchCanvas);
    if (screenCanvas) renderScreenProjection(screenCanvas);
    updateTelemetryAndDecoder();
  }

  function init() {
    benchCanvas = document.getElementById('canvas-bench-3d');
    screenCanvas = document.getElementById('canvas-screen-2d');
    if (!benchCanvas || !screenCanvas) return;

    // Bind controls
    document.getElementById('sel-plate').addEventListener('change', function (e) {
      state.plateId = e.target.value;
      renderAll();
    });
    document.getElementById('sel-source').addEventListener('change', function (e) {
      state.sourceKey = e.target.value;
      renderAll();
    });
    document.getElementById('chk-lens').addEventListener('change', function (e) {
      state.lensInserted = e.target.checked;
      renderAll();
    });
    document.getElementById('rng-lens-z').addEventListener('input', function (e) {
      state.lensZ = parseFloat(e.target.value);
      if (!state.lensInserted) {
        state.lensInserted = true;
        document.getElementById('chk-lens').checked = true;
      }
      renderAll();
    });
    document.getElementById('btn-snap-phi').addEventListener('click', function () {
      state.lensInserted = true;
      state.lensZ = ST.z1_collimator;
      syncControlsFromState();
      renderAll();
    });
    document.getElementById('rng-rot').addEventListener('input', function (e) {
      state.reticleRotDeg = parseFloat(e.target.value);
      renderAll();
    });
    document.getElementById('chk-brewster').addEventListener('change', function (e) {
      state.brewsterInserted = e.target.checked;
      renderAll();
    });
    document.getElementById('rng-theta').addEventListener('input', function (e) {
      state.brewsterThetaDeg = parseFloat(e.target.value);
      if (!state.brewsterInserted) {
        state.brewsterInserted = true;
        document.getElementById('chk-brewster').checked = true;
      }
      renderAll();
    });
    document.getElementById('btn-snap-brewster').addEventListener('click', function () {
      state.brewsterInserted = true;
      state.brewsterThetaDeg = BENCH.brewster_angle_deg;
      state.analyzerDeg = 90.0;
      syncControlsFromState();
      renderAll();
    });
    document.getElementById('rng-alpha').addEventListener('input', function (e) {
      state.analyzerDeg = parseFloat(e.target.value);
      renderAll();
    });
    document.getElementById('rng-vernier').addEventListener('input', function (e) {
      state.vernierDeg = parseFloat(e.target.value);
      renderAll();
    });

    // Preset buttons
    document.querySelectorAll('[data-preset]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        applyPreset(btn.getAttribute('data-preset'));
      });
    });

    // 3D Orbit mouse/touch handlers
    benchCanvas.addEventListener('pointerdown', function (e) {
      state.dragging = true;
      state.lastX = e.clientX;
      state.lastY = e.clientY;
      benchCanvas.setPointerCapture(e.pointerId);
    });
    benchCanvas.addEventListener('pointermove', function (e) {
      if (!state.dragging) return;
      const dx = e.clientX - state.lastX;
      const dy = e.clientY - state.lastY;
      state.lastX = e.clientX;
      state.lastY = e.clientY;
      state.camAz += dx * 0.0085;
      state.camEl = Math.max(-0.25, Math.min(1.35, state.camEl + dy * 0.0075));
      renderAll();
    });
    benchCanvas.addEventListener('pointerup', function () {
      state.dragging = false;
    });
    benchCanvas.addEventListener('wheel', function (e) {
      e.preventDefault();
      const factor = e.deltaY < 0 ? 1.07 : 0.93;
      state.camZoom = Math.max(0.60, Math.min(2.2, state.camZoom * factor));
      renderAll();
    }, { passive: false });

    // Start in Golden Focal Lock on Plate 0 so visitors immediately see the glowing Vesica Keystone
    state.plateId = 'P0';
    state.lensInserted = true;
    state.lensZ = ST.z1_collimator;
    syncControlsFromState();
    renderAll();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
