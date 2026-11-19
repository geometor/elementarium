/**
 * GEOMETOR • elementarium — Interactive 3D Device Component & Optical Activity Studio
 *
 * Zero-dependency WebGL 3D studio mounting onto `.elementarium-3d-studio` blocks emitted
 * by the `.. elementarium-3d::` Sphinx RST directive.
 *
 * Features:
 * - Press `F` (or click `Theater (F)`) to pop out full-screen 100vw × 100vh like phyllotaxis
 * - Component isolation presets (`Full Bench`, `MK1-01 Rail`, `Z0`..`Z4` optical stations)
 * - Live 60 FPS animated mechanical & optical activity:
 *     • Sliding Z1 planoconvex singlet collimator locking at golden station u·φ = 32.361 mm
 *     • Spinning Z2 phosphor-bronze / ZrO2 Vernier rotor + birefringent quartz waveplate
 *     • Inclined 55.564° Brewster flats ejecting 90° s-polarized wave + twisting B3b analyzer
 *     • Streaming photon pulses, E-field polarization ribbons, and live Z4 screen projection
 */
(function (window, document) {
  'use strict';

  const PRESETS = {
    full_bench: {
      label: 'Full Bench',
      short: '1: Full Bench',
      group: 'all',
      target: [0.0, 66.0, 50.0],
      dist: 245.0,
      yaw: 0.96,
      pitch: 0.42,
    },
    rail_mk1_01: {
      label: 'MK1-01 Rail',
      short: '2: MK1-01 Rail',
      group: 'rail',
      target: [0.0, 68.0, 14.0],
      dist: 205.0,
      yaw: 0.86,
      pitch: 0.52,
    },
    station_z0: {
      label: 'Z0 Keystone',
      short: '3: Z0 Keystone',
      group: 'z0',
      target: [0.0, 0.0, 54.0],
      dist: 128.0,
      yaw: 0.68,
      pitch: 0.34,
    },
    station_z1: {
      label: 'Z1 Collimator',
      short: '4: Z1 Collimator',
      group: 'z1',
      target: [0.0, 32.361, 56.0],
      dist: 112.0,
      yaw: 0.82,
      pitch: 0.32,
    },
    station_z2: {
      label: 'Z2 Rotary Stage',
      short: '5: Z2 Rotary',
      group: 'z2',
      target: [0.0, 52.361, 58.0],
      dist: 135.0,
      yaw: 0.72,
      pitch: 0.32,
    },
    station_z3: {
      label: 'Z3 Brewster',
      short: '6: Z3 Brewster',
      group: 'z3',
      target: [0.0, 84.721, 56.0],
      dist: 138.0,
      yaw: 1.02,
      pitch: 0.44,
    },
    station_z4: {
      label: 'Z4 Screen',
      short: '7: Z4 Screen',
      group: 'z4',
      target: [0.0, 137.082, 58.0],
      dist: 148.0,
      yaw: 0.62,
      pitch: 0.30,
    },
  };

  const PRESET_ORDER = [
    'full_bench',
    'rail_mk1_01',
    'station_z0',
    'station_z1',
    'station_z2',
    'station_z3',
    'station_z4',
  ];

  // Locate `_static/fabrication/` base URL dynamically from loaded script tag
  function resolveFabricationBase() {
    const scripts = document.querySelectorAll('script[src]');
    for (let i = 0; i < scripts.length; i++) {
      const src = scripts[i].getAttribute('src') || '';
      const idx = src.indexOf('mark_i_cad_mesh.js');
      if (idx !== -1) {
        return src.slice(0, idx);
      }
    }
    return '../_static/fabrication/';
  }

  // --- Column-major 4x4 Matrix Math ---
  function mat4Identity() {
    const m = new Float32Array(16);
    m[0] = 1; m[5] = 1; m[10] = 1; m[15] = 1;
    return m;
  }

  function mat4Mul(a, b) {
    const out = new Float32Array(16);
    for (let col = 0; col < 4; col++) {
      const b0 = b[col * 4], b1 = b[col * 4 + 1], b2 = b[col * 4 + 2], b3 = b[col * 4 + 3];
      out[col * 4]     = a[0] * b0 + a[4] * b1 + a[8]  * b2 + a[12] * b3;
      out[col * 4 + 1] = a[1] * b0 + a[5] * b1 + a[9]  * b2 + a[13] * b3;
      out[col * 4 + 2] = a[2] * b0 + a[6] * b1 + a[10] * b2 + a[14] * b3;
      out[col * 4 + 3] = a[3] * b0 + a[7] * b1 + a[11] * b2 + a[15] * b3;
    }
    return out;
  }

  function mat4Translate(tx, ty, tz) {
    const m = mat4Identity();
    m[12] = tx; m[13] = ty; m[14] = tz;
    return m;
  }

  function mat4RotateY(rad) {
    const m = mat4Identity();
    const c = Math.cos(rad), s = Math.sin(rad);
    m[0] = c;   m[8] = s;
    m[2] = -s;  m[10] = c;
    return m;
  }

  function mat4Perspective(fovRad, aspect, near, far) {
    const f = 1.0 / Math.tan(fovRad * 0.5);
    const nf = 1.0 / (near - far);
    const out = new Float32Array(16);
    out[0] = f / aspect;
    out[5] = f;
    out[10] = (far + near) * nf;
    out[11] = -1.0;
    out[14] = 2.0 * far * near * nf;
    return out;
  }

  function mat4LookAt(eye, target, up) {
    let zx = eye[0] - target[0], zy = eye[1] - target[1], zz = eye[2] - target[2];
    let zlen = Math.hypot(zx, zy, zz) || 1.0;
    zx /= zlen; zy /= zlen; zz /= zlen;

    let xx = up[1] * zz - up[2] * zy;
    let xy = up[2] * zx - up[0] * zz;
    let xz = up[0] * zy - up[1] * zx;
    let xlen = Math.hypot(xx, xy, xz) || 1.0;
    xx /= xlen; xy /= xlen; xz /= xlen;

    const yx = zy * xz - zz * xy;
    const yy = zz * xx - zx * xz;
    const yz = zx * xy - zy * xx;

    const out = new Float32Array(16);
    out[0] = xx; out[4] = xy; out[8]  = xz; out[12] = -(xx * eye[0] + xy * eye[1] + xz * eye[2]);
    out[1] = yx; out[5] = yy; out[9]  = yz; out[13] = -(yx * eye[0] + yy * eye[1] + yz * eye[2]);
    out[2] = zx; out[6] = zy; out[10] = zz; out[14] = -(zx * eye[0] + zy * eye[1] + zz * eye[2]);
    out[15] = 1.0;
    return out;
  }

  // --- WebGL Shader Compiler ---
  function createProgram(gl, vsSrc, fsSrc) {
    function compile(type, src) {
      const sh = gl.createShader(type);
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        gl.deleteShader(sh);
        return null;
      }
      return sh;
    }
    const vs = compile(gl.VERTEX_SHADER, vsSrc);
    const fs = compile(gl.FRAGMENT_SHADER, fsSrc);
    if (!vs || !fs) return null;
    const prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
    return prog;
  }

  const MESH_VS = `
    attribute vec3 aPos;
    attribute vec3 aNorm;
    uniform mat4 uMVP;
    uniform mat4 uModel;
    varying vec3 vWorldPos;
    varying vec3 vWorldNorm;
    void main() {
      vec4 wp = uModel * vec4(aPos, 1.0);
      vWorldPos = wp.xyz;
      vWorldNorm = mat3(uModel) * aNorm;
      gl_Position = uMVP * vec4(aPos, 1.0);
    }
  `;

  const MESH_FS = `
    precision mediump float;
    varying vec3 vWorldPos;
    varying vec3 vWorldNorm;
    uniform vec3 uColor;
    uniform float uAlpha;
    uniform float uIsGlass;
    uniform vec3 uEye;
    void main() {
      vec3 N = normalize(vWorldNorm);
      if (!gl_FrontFacing) N = -N;
      vec3 V = normalize(uEye - vWorldPos);
      vec3 L1 = normalize(vec3(0.55, -0.46, 0.70));
      vec3 L2 = normalize(vec3(-0.62, -0.24, 0.54));
      vec3 L3 = normalize(vec3(-0.18, 0.82, 0.54));

      float d1 = max(dot(N, L1), 0.0);
      float d2 = max(dot(N, L2), 0.0);
      float d3 = max(dot(N, L3), 0.0);

      vec3 H = normalize(L1 + V);
      float spec = pow(max(dot(N, H), 0.0), 34.0) * (uIsGlass > 0.5 ? 0.65 : 0.28);
      float ndotv = abs(dot(N, V));
      float fresnel = 0.035 + 0.965 * pow(1.0 - ndotv, 4.0);

      float shade = 0.26 + 0.58 * d1 + 0.20 * d2 + 0.16 * d3;
      vec3 col = uColor * shade + vec3(spec);
      float outAlpha = uAlpha;
      if (uIsGlass > 0.5) {
        col += vec3(0.38, 0.72, 0.95) * fresnel * 0.42;
        outAlpha = clamp(uAlpha + fresnel * 0.34, 0.12, 0.94);
      }
      gl_FragColor = vec4(col, outAlpha);
    }
  `;

  const LINE_VS = `
    attribute vec3 aPos;
    attribute vec4 aCol;
    uniform mat4 uVP;
    varying vec4 vCol;
    void main() {
      vCol = aCol;
      gl_Position = uVP * vec4(aPos, 1.0);
    }
  `;

  const LINE_FS = `
    precision mediump float;
    varying vec4 vCol;
    void main() {
      gl_FragColor = vCol;
    }
  `;

  // Extract flat-shaded triangle arrays + sharp feature crease segments from CAD part
  function buildPartBuffers(gl, part) {
    const verts = part.vertices;
    const tris = part.triangles;
    const posArr = new Float32Array(tris.length * 9);
    const nrmArr = new Float32Array(tris.length * 9);

    const triNorms = [];
    const edgeMap = new Map();

    for (let t = 0; t < tris.length; t++) {
      const i0 = tris[t][0], i1 = tris[t][1], i2 = tris[t][2];
      const p0 = verts[i0], p1 = verts[i1], p2 = verts[i2];
      const ux = p1[0] - p0[0], uy = p1[1] - p0[1], uz = p1[2] - p0[2];
      const vx = p2[0] - p0[0], vy = p2[1] - p0[1], vz = p2[2] - p0[2];
      let nx = uy * vz - uz * vy;
      let ny = uz * vx - ux * vz;
      let nz = ux * vy - uy * vx;
      const ln = Math.hypot(nx, ny, nz) || 1.0;
      nx /= ln; ny /= ln; nz /= ln;
      triNorms.push([nx, ny, nz]);

      const base = t * 9;
      posArr[base]     = p0[0]; posArr[base + 1] = p0[1]; posArr[base + 2] = p0[2];
      posArr[base + 3] = p1[0]; posArr[base + 4] = p1[1]; posArr[base + 5] = p1[2];
      posArr[base + 6] = p2[0]; posArr[base + 7] = p2[1]; posArr[base + 8] = p2[2];

      for (let k = 0; k < 3; k++) {
        nrmArr[base + k * 3]     = nx;
        nrmArr[base + k * 3 + 1] = ny;
        nrmArr[base + k * 3 + 2] = nz;
      }

      const pairs = [[i0, i1], [i1, i2], [i2, i0]];
      for (let e = 0; e < 3; e++) {
        const a = Math.min(pairs[e][0], pairs[e][1]);
        const b = Math.max(pairs[e][0], pairs[e][1]);
        const key = a + ':' + b;
        if (!edgeMap.has(key)) edgeMap.set(key, { a: a, b: b, t: [] });
        edgeMap.get(key).t.push(t);
      }
    }

    const creaseVerts = [];
    edgeMap.forEach(function (entry) {
      let sharp = entry.t.length === 1;
      if (entry.t.length >= 2) {
        const n0 = triNorms[entry.t[0]], n1 = triNorms[entry.t[1]];
        const dot = n0[0] * n1[0] + n0[1] * n1[1] + n0[2] * n1[2];
        sharp = dot < 0.88;
      }
      if (sharp) {
        const pa = verts[entry.a], pb = verts[entry.b];
        creaseVerts.push(pa[0], pa[1], pa[2], pb[0], pb[1], pb[2]);
      }
    });

    const vboPos = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vboPos);
    gl.bufferData(gl.ARRAY_BUFFER, posArr, gl.STATIC_DRAW);

    const vboNrm = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vboNrm);
    gl.bufferData(gl.ARRAY_BUFFER, nrmArr, gl.STATIC_DRAW);

    return {
      part: part,
      vboPos: vboPos,
      vboNrm: vboNrm,
      vertCount: tris.length * 3,
      creaseLocal: new Float32Array(creaseVerts),
    };
  }

  // Track active viewer for global keyboard shortcuts (`F`, `Space`, `T`, `0`, `1`-`7`)
  const viewers = [];
  let activeViewer = null;

  function setActiveViewer(v) {
    if (activeViewer === v) return;
    viewers.forEach(function (item) {
      item.root.classList.toggle('is-active-viewer', item === v);
    });
    activeViewer = v;
  }

  function createStudioViewer(rootEl, meshData, fabBase) {
    const initialPreset = rootEl.getAttribute('data-preset') || 'full_bench';
    const initialMode = rootEl.getAttribute('data-mode') || 'cold_boot';
    const initialHeight = rootEl.getAttribute('data-height') || '640px';
    const isCompact = rootEl.getAttribute('data-compact') === 'true';
    const initialExplode = parseFloat(rootEl.getAttribute('data-explode') || '0') / 100.0;
    const customTitle = rootEl.getAttribute('data-title') || '';

    rootEl.tabIndex = 0;

    // Build Preset Bar + Stage Wrapper + Left Drawer + Top-Right HUD
    const presetButtonsHtml = PRESET_ORDER.map(function (key) {
      const cls = key === initialPreset ? 'elem3d-preset-btn active' : 'elem3d-preset-btn';
      return '<button type="button" class="' + cls + '" data-preset="' + key + '">' + PRESETS[key].label + '</button>';
    }).join('');

    const mechParts = meshData.parts.filter(function (p) { return p.is_mechanical && p.stl_file; });
    const stlListHtml = mechParts.map(function (p) {
      return (
        '<div class="elem3d-stl-row">' +
        '<span>' + p.name.replace('MK1-', '').slice(0, 24) + '</span>' +
        '<a href="' + fabBase + p.stl_file + '" download>STL</a>' +
        '</div>'
      );
    }).join('');

    rootEl.innerHTML =
      '<div class="elem3d-preset-bar">' +
        (isCompact
          ? '<span class="elem3d-compact-title">' + customTitle + '</span>' +
            '<div class="elem3d-compact-actions">' +
              '<button type="button" class="elem3d-preset-btn" data-act="play-compact">Pause</button>' +
              '<button type="button" class="elem3d-preset-btn" data-act="explode-compact">Explode</button>' +
              '<button type="button" class="elem3d-preset-btn active" data-act="theater-compact" title="Pop out Full Screen (F)">Theater (F)</button>' +
            '</div>'
          : '<span class="preset-label">Component:</span>' + presetButtonsHtml
        ) +
      '</div>' +
      '<div class="elem3d-stage-wrapper" style="height:' + initialHeight + ';">' +
        '<div class="elem3d-controls-panel' + (isCompact ? ' collapsed' : '') + '">' +
          '<div class="elem3d-btn-row">' +
            '<button type="button" class="elem3d-btn elem3d-btn-secondary" data-act="play">Pause</button>' +
            '<button type="button" class="elem3d-btn elem3d-btn-secondary" data-act="reset">Reset</button>' +
            '<button type="button" class="elem3d-btn elem3d-btn-secondary" data-act="center" title="Recenter Camera (0)">Center (0)</button>' +
            '<button type="button" class="elem3d-btn elem3d-btn-primary" data-act="theater" title="Full Screen Popout (F)">Theater (F)</button>' +
          '</div>' +

          '<div class="elem3d-section-title">Component &amp; Activity Mode</div>' +
          '<div class="elem3d-control-group">' +
            '<label class="elem3d-input-label"><span>Inspect Station (1–7)</span></label>' +
            '<select class="elem3d-select" data-ctrl="preset">' +
              PRESET_ORDER.map(function (k) {
                return '<option value="' + k + '"' + (k === initialPreset ? ' selected' : '') + '>' + PRESETS[k].short + '</option>';
              }).join('') +
            '</select>' +
          '</div>' +
          '<div class="elem3d-control-group">' +
            '<label class="elem3d-input-label"><span>Activity Choreography</span></label>' +
            '<select class="elem3d-select" data-ctrl="mode">' +
              '<option value="cold_boot"' + (initialMode === 'cold_boot' ? ' selected' : '') + '>Cold-Boot Cycle (T0 → T3)</option>' +
              '<option value="wave_rotor"' + (initialMode === 'wave_rotor' ? ' selected' : '') + '>Wave &amp; ZrO₂ Rotor Multiplex</option>' +
              '<option value="kinematic_assembly"' + (initialMode === 'kinematic_assembly' ? ' selected' : '') + '>Kinematic V-Rail Assembly</option>' +
              '<option value="manual"' + (initialMode === 'manual' ? ' selected' : '') + '>Manual Bench Sliders</option>' +
            '</select>' +
          '</div>' +
          '<div class="elem3d-control-group">' +
            '<label class="elem3d-input-label"><span>Animation Speed</span><span class="elem3d-val-badge" data-badge="speed">1.0×</span></label>' +
            '<input type="range" class="elem3d-slider" data-ctrl="speed" min="0.2" max="2.5" step="0.1" value="1.0" />' +
          '</div>' +

          '<div class="elem3d-section-title">Mechanical Kinematics</div>' +
          '<div class="elem3d-control-group">' +
            '<label class="elem3d-input-label"><span>Explode Kit (X)</span><span class="elem3d-val-badge" data-badge="explode">0%</span></label>' +
            '<input type="range" class="elem3d-slider" data-ctrl="explode" min="0" max="100" step="1" value="' + Math.round(initialExplode * 100) + '" />' +
          '</div>' +
          '<div class="elem3d-control-group">' +
            '<label class="elem3d-input-label"><span>L1 Station y₁ (u·φ)</span><span class="elem3d-val-badge" data-badge="y1">32.4 mm</span></label>' +
            '<input type="range" class="elem3d-slider" data-ctrl="y1" min="14" max="44" step="0.2" value="32.4" />' +
          '</div>' +
          '<div class="elem3d-control-group">' +
            '<label class="elem3d-input-label"><span>ZrO₂ Rotor Azimuth β</span><span class="elem3d-val-badge" data-badge="beta">0°</span></label>' +
            '<input type="range" class="elem3d-slider" data-ctrl="beta" min="0" max="360" step="1" value="0" />' +
          '</div>' +
          '<div class="elem3d-control-group">' +
            '<label class="elem3d-input-label"><span>Brewster Cross α</span><span class="elem3d-val-badge" data-badge="alpha">90°</span></label>' +
            '<input type="range" class="elem3d-slider" data-ctrl="alpha" min="0" max="90" step="1" value="90" />' +
          '</div>' +

          '<div class="elem3d-section-title">Optical Layers &amp; Visibility</div>' +
          '<div class="elem3d-checkbox-grid">' +
            '<label class="elem3d-checkbox-label"><input type="checkbox" data-chk="photons" checked /><span>Photon Beam</span></label>' +
            '<label class="elem3d-checkbox-label"><input type="checkbox" data-chk="ewaves" checked /><span>E-Field Waves</span></label>' +
            '<label class="elem3d-checkbox-label"><input type="checkbox" data-chk="creases" checked /><span>CAD Creases</span></label>' +
            '<label class="elem3d-checkbox-label"><input type="checkbox" data-chk="contextRail" checked /><span>Rail Datum</span></label>' +
            '<label class="elem3d-checkbox-label"><input type="checkbox" data-chk="orbit" /><span>Auto-Orbit (O)</span></label>' +
            '<label class="elem3d-checkbox-label"><input type="checkbox" data-chk="wire" /><span>Wireframe</span></label>' +
          '</div>' +

          '<div class="elem3d-section-title">Watertight Binary STL Kit</div>' +
          '<div class="elem3d-stl-list">' + stlListHtml + '</div>' +

          '<div class="elem3d-keymap">' +
            '<h4>Keyboard Shortcuts</h4>' +
            '<ul>' +
              '<li><kbd>F</kbd> Full Screen</li>' +
              '<li><kbd>Space</kbd> Play/Pause</li>' +
              '<li><kbd>T</kbd> Toggle Panel</li>' +
              '<li><kbd>0</kbd> Center Cam</li>' +
              '<li><kbd>X</kbd> Explode Kit</li>' +
              '<li><kbd>O</kbd> Auto-Orbit</li>' +
              '<li><kbd>1–7</kbd> Stations</li>' +
              '<li><kbd>Esc</kbd> Exit Full</li>' +
            '</ul>' +
          '</div>' +
        '</div>' +
        '<button type="button" class="elem3d-controls-toggle" title="Toggle Controls (T)">' + (isCompact ? '›' : '‹') + '</button>' +

        '<div class="elem3d-hud">' +
          '<div class="hud-title">Optical &amp; Mechanical Telemetry</div>' +
          '<div class="hud-row"><span>Assembly:</span><span class="hud-val" data-hud="part">Full Bench</span></div>' +
          '<div class="hud-row"><span>Active Stratum:</span><span class="hud-val" data-hud="tier">T0 → T3</span></div>' +
          '<div class="hud-row"><span>Collimator y₁:</span><span class="hud-val" data-hud="y1">32.36 mm</span></div>' +
          '<div class="hud-row"><span>ZrO₂ Rotor β:</span><span class="hud-val" data-hud="beta">0.0°</span></div>' +
          '<div class="hud-row"><span>Brewster B3b α:</span><span class="hud-val" data-hud="alpha">90.0°</span></div>' +
          '<div class="hud-row"><span>Screen Output:</span><span class="hud-val" data-hud="out">Ch-A Pentagram</span></div>' +
        '</div>' +

        '<div class="elem3d-footer-hint">DRAG TO ORBIT • SCROLL TO ZOOM • PRESS [F] FOR FULL SCREEN</div>' +
        '<canvas class="elem3d-viewport"></canvas>' +
      '</div>';

    const presetBar = rootEl.querySelector('.elem3d-preset-bar');
    const stageWrapper = rootEl.querySelector('.elem3d-stage-wrapper');
    const controlsPanel = rootEl.querySelector('.elem3d-controls-panel');
    const controlsToggle = rootEl.querySelector('.elem3d-controls-toggle');
    const canvas = rootEl.querySelector('canvas.elem3d-viewport');

    const gl = canvas.getContext('webgl', { antialias: true, alpha: false });
    if (!gl) return null;

    const progMesh = createProgram(gl, MESH_VS, MESH_FS);
    const progLine = createProgram(gl, LINE_VS, LINE_FS);
    if (!progMesh || !progLine) return null;

    const meshLoc = {
      aPos: gl.getAttribLocation(progMesh, 'aPos'),
      aNorm: gl.getAttribLocation(progMesh, 'aNorm'),
      uMVP: gl.getUniformLocation(progMesh, 'uMVP'),
      uModel: gl.getUniformLocation(progMesh, 'uModel'),
      uColor: gl.getUniformLocation(progMesh, 'uColor'),
      uAlpha: gl.getUniformLocation(progMesh, 'uAlpha'),
      uIsGlass: gl.getUniformLocation(progMesh, 'uIsGlass'),
      uEye: gl.getUniformLocation(progMesh, 'uEye'),
    };
    const lineLoc = {
      aPos: gl.getAttribLocation(progLine, 'aPos'),
      aCol: gl.getAttribLocation(progLine, 'aCol'),
      uVP: gl.getUniformLocation(progLine, 'uVP'),
    };

    const gpuParts = meshData.parts.map(function (p) { return buildPartBuffers(gl, p); });
    const dynPosBuf = gl.createBuffer();
    const dynColBuf = gl.createBuffer();

    const pInit = PRESETS[initialPreset] || PRESETS.full_bench;
    const state = {
      preset: initialPreset,
      mode: initialMode,
      playing: true,
      speed: 1.0,
      phase: 0.0,
      explode: initialExplode,
      y1: 32.361,
      betaDeg: 0.0,
      alphaDeg: 90.0,
      b3Drop: 0.0,
      tierLabel: 'T2 • Biref Lock',
      screenLabel: 'Ch-A Pentagram',
      photons: true,
      ewaves: true,
      creases: true,
      contextRail: true,
      autoOrbit: isCompact,
      wire: false,
      cam: {
        target: pInit.target.slice(),
        goalTarget: pInit.target.slice(),
        dist: pInit.dist,
        goalDist: pInit.dist,
        yaw: pInit.yaw,
        goalYaw: pInit.yaw,
        pitch: pInit.pitch,
        goalPitch: pInit.pitch,
      },
      drag: false,
      lastX: 0,
      lastY: 0,
      visibleInDOM: true,
    };

    // UI References
    const btnPlay = rootEl.querySelector('[data-act="play"]');
    const btnPlayCompact = rootEl.querySelector('[data-act="play-compact"]');
    const btnTheater = rootEl.querySelector('[data-act="theater"]');
    const btnTheaterCompact = rootEl.querySelector('[data-act="theater-compact"]');
    const selPreset = rootEl.querySelector('[data-ctrl="preset"]');
    const selMode = rootEl.querySelector('[data-ctrl="mode"]');
    const sldSpeed = rootEl.querySelector('[data-ctrl="speed"]');
    const sldExplode = rootEl.querySelector('[data-ctrl="explode"]');
    const sldY1 = rootEl.querySelector('[data-ctrl="y1"]');
    const sldBeta = rootEl.querySelector('[data-ctrl="beta"]');
    const sldAlpha = rootEl.querySelector('[data-ctrl="alpha"]');

    const bdgSpeed = rootEl.querySelector('[data-badge="speed"]');
    const bdgExplode = rootEl.querySelector('[data-badge="explode"]');
    const bdgY1 = rootEl.querySelector('[data-badge="y1"]');
    const bdgBeta = rootEl.querySelector('[data-badge="beta"]');
    const bdgAlpha = rootEl.querySelector('[data-badge="alpha"]');

    const hudPart = rootEl.querySelector('[data-hud="part"]');
    const hudTier = rootEl.querySelector('[data-hud="tier"]');
    const hudY1 = rootEl.querySelector('[data-hud="y1"]');
    const hudBeta = rootEl.querySelector('[data-hud="beta"]');
    const hudAlpha = rootEl.querySelector('[data-hud="alpha"]');
    const hudOut = rootEl.querySelector('[data-hud="out"]');

    function resize() {
      const rect = stageWrapper.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(280, Math.floor(rect.width * dpr));
      const h = Math.max(240, Math.floor(rect.height * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
    }

    function applyPreset(key) {
      const pr = PRESETS[key];
      if (!pr) return;
      state.preset = key;
      state.cam.goalTarget = pr.target.slice();
      state.cam.goalDist = pr.dist;
      state.cam.goalYaw = pr.yaw;
      state.cam.goalPitch = pr.pitch;
      if (selPreset) selPreset.value = key;
      rootEl.querySelectorAll('.elem3d-preset-btn[data-preset]').forEach(function (b) {
        b.classList.toggle('active', b.getAttribute('data-preset') === key);
      });
    }

    function togglePlay() {
      state.playing = !state.playing;
      const lbl = state.playing ? 'Pause' : 'Play';
      if (btnPlay) btnPlay.textContent = lbl;
      if (btnPlayCompact) btnPlayCompact.textContent = lbl;
    }

    function toggleControlsDrawer() {
      controlsPanel.classList.toggle('collapsed');
      const isCol = controlsPanel.classList.contains('collapsed');
      controlsToggle.textContent = isCol ? '›' : '‹';
      presetBar.classList.toggle('controls-collapsed', isCol);
    }

    function setTheaterMode(enable) {
      const isTheater = enable !== undefined ? enable : !stageWrapper.classList.contains('theater-mode');
      stageWrapper.classList.toggle('theater-mode', isTheater);
      presetBar.classList.toggle('theater-mode', isTheater);
      if (isTheater && isCompact && controlsPanel.classList.contains('collapsed')) {
        controlsPanel.classList.remove('collapsed');
        controlsToggle.textContent = '‹';
        presetBar.classList.remove('controls-collapsed');
      } else if (!isTheater && isCompact && !controlsPanel.classList.contains('collapsed')) {
        controlsPanel.classList.add('collapsed');
        controlsToggle.textContent = '›';
      }
      if (btnTheater) btnTheater.textContent = isTheater ? 'Exit Full (F)' : 'Theater (F)';
      if (btnTheaterCompact) btnTheaterCompact.textContent = isTheater ? 'Exit Full (F)' : 'Theater (F)';
      document.body.style.overflow = isTheater ? 'hidden' : '';
      resize();
    }

    // Wire UI Events
    rootEl.addEventListener('pointerdown', function () { setActiveViewer(viewerApi); });
    rootEl.addEventListener('pointerenter', function () { setActiveViewer(viewerApi); });

    rootEl.querySelectorAll('.elem3d-preset-btn[data-preset]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        applyPreset(btn.getAttribute('data-preset'));
      });
    });

    if (btnPlay) btnPlay.addEventListener('click', togglePlay);
    if (btnPlayCompact) btnPlayCompact.addEventListener('click', togglePlay);
    if (btnTheater) btnTheater.addEventListener('click', function () { setTheaterMode(); });
    if (btnTheaterCompact) btnTheaterCompact.addEventListener('click', function () { setTheaterMode(); });

    const btnExplodeCompact = rootEl.querySelector('[data-act="explode-compact"]');
    if (btnExplodeCompact) {
      btnExplodeCompact.addEventListener('click', function () {
        state.mode = 'manual';
        if (selMode) selMode.value = 'manual';
        state.explode = state.explode > 0.2 ? 0.0 : 0.65;
        if (sldExplode) sldExplode.value = String(Math.round(state.explode * 100));
      });
    }

    const btnReset = rootEl.querySelector('[data-act="reset"]');
    if (btnReset) {
      btnReset.addEventListener('click', function () {
        state.phase = 0.0;
        state.explode = 0.0;
        state.y1 = 32.361;
        state.betaDeg = 0.0;
        state.alphaDeg = 90.0;
        applyPreset(state.preset);
      });
    }
    const btnCenter = rootEl.querySelector('[data-act="center"]');
    if (btnCenter) {
      btnCenter.addEventListener('click', function () { applyPreset(state.preset); });
    }
    controlsToggle.addEventListener('click', toggleControlsDrawer);

    if (selPreset) {
      selPreset.addEventListener('change', function () { applyPreset(selPreset.value); });
    }
    if (selMode) {
      selMode.addEventListener('change', function () { state.mode = selMode.value; });
    }
    if (sldSpeed) {
      sldSpeed.addEventListener('input', function () {
        state.speed = parseFloat(sldSpeed.value) || 1.0;
        bdgSpeed.textContent = state.speed.toFixed(1) + '×';
      });
    }

    function switchToManual() {
      if (state.mode !== 'manual') {
        state.mode = 'manual';
        if (selMode) selMode.value = 'manual';
      }
    }
    if (sldExplode) {
      sldExplode.addEventListener('input', function () {
        switchToManual();
        state.explode = (parseFloat(sldExplode.value) || 0) / 100.0;
      });
    }
    if (sldY1) {
      sldY1.addEventListener('input', function () {
        switchToManual();
        state.y1 = parseFloat(sldY1.value) || 32.361;
      });
    }
    if (sldBeta) {
      sldBeta.addEventListener('input', function () {
        switchToManual();
        state.betaDeg = parseFloat(sldBeta.value) || 0.0;
      });
    }
    if (sldAlpha) {
      sldAlpha.addEventListener('input', function () {
        switchToManual();
        state.alphaDeg = parseFloat(sldAlpha.value) || 90.0;
      });
    }

    rootEl.querySelectorAll('input[data-chk]').forEach(function (chk) {
      chk.addEventListener('change', function () {
        const k = chk.getAttribute('data-chk');
        if (k === 'photons') state.photons = chk.checked;
        else if (k === 'ewaves') state.ewaves = chk.checked;
        else if (k === 'creases') state.creases = chk.checked;
        else if (k === 'contextRail') state.contextRail = chk.checked;
        else if (k === 'orbit') state.autoOrbit = chk.checked;
        else if (k === 'wire') state.wire = chk.checked;
      });
    });

    // Pointer Orbit & Wheel Zoom
    canvas.addEventListener('pointerdown', function (e) {
      state.drag = true;
      state.lastX = e.clientX;
      state.lastY = e.clientY;
      canvas.setPointerCapture(e.pointerId);
    });
    canvas.addEventListener('pointermove', function (e) {
      if (!state.drag) return;
      const dx = e.clientX - state.lastX;
      const dy = e.clientY - state.lastY;
      state.lastX = e.clientX;
      state.lastY = e.clientY;
      state.cam.goalYaw -= dx * 0.0085;
      state.cam.yaw = state.cam.goalYaw;
      state.cam.goalPitch = Math.max(-1.25, Math.min(1.46, state.cam.goalPitch + dy * 0.0075));
      state.cam.pitch = state.cam.goalPitch;
    });
    canvas.addEventListener('pointerup', function () { state.drag = false; });
    canvas.addEventListener('wheel', function (e) {
      e.preventDefault();
      const factor = e.deltaY < 0 ? 0.91 : 1.09;
      state.cam.goalDist = Math.max(55.0, Math.min(540.0, state.cam.goalDist * factor));
    }, { passive: false });

    // Compute per-part 4x4 transform matrix for current kinematic state
    function partMatrix(part) {
      const ex = part.explode_offset[0] * state.explode;
      const ey = part.explode_offset[1] * state.explode;
      const ez = part.explode_offset[2] * state.explode;
      const px = part.pivot_mm[0], py = part.pivot_mm[1], pz = part.pivot_mm[2];

      if (part.kinematic_role === 'slide_z1') {
        const dy = state.y1 - 32.361;
        return mat4Translate(ex, ey + dy, ez);
      }
      if (part.kinematic_role === 'spin_z2') {
        const rad = (state.betaDeg * Math.PI) / 180.0;
        const tToOrigin = mat4Translate(-px, -py, -pz);
        const rot = mat4RotateY(rad);
        const tBack = mat4Translate(px + ex, py + ey, pz + ez);
        return mat4Mul(tBack, mat4Mul(rot, tToOrigin));
      }
      if (part.kinematic_role === 'drop_z3') {
        return mat4Translate(ex, ey, ez + state.b3Drop);
      }
      if (part.kinematic_role === 'twist_b3b') {
        const twistRad = ((state.alphaDeg - 90.0) * Math.PI) / 180.0;
        const tToOrigin = mat4Translate(-px, -py, -pz);
        const rot = mat4RotateY(twistRad);
        const tBack = mat4Translate(px + ex, py + ey, pz + ez + state.b3Drop);
        return mat4Mul(tBack, mat4Mul(rot, tToOrigin));
      }
      return mat4Translate(ex, ey, ez);
    }

    function transformPt(m, x, y, z) {
      return [
        m[0] * x + m[4] * y + m[8]  * z + m[12],
        m[1] * x + m[5] * y + m[9]  * z + m[13],
        m[2] * x + m[6] * y + m[10] * z + m[14],
      ];
    }

    // Update choreography state at dt seconds
    function stepActivity(dt) {
      if (state.playing) {
        state.phase += dt * state.speed;
        if (state.autoOrbit && !state.drag) {
          state.cam.goalYaw += dt * 0.28 * state.speed;
        }
      }

      // Smooth camera interpolation
      const lerp = Math.min(1.0, dt * 8.5);
      for (let i = 0; i < 3; i++) {
        state.cam.target[i] += (state.cam.goalTarget[i] - state.cam.target[i]) * lerp;
      }
      state.cam.dist += (state.cam.goalDist - state.cam.dist) * lerp;
      state.cam.yaw += (state.cam.goalYaw - state.cam.yaw) * lerp;
      state.cam.pitch += (state.cam.goalPitch - state.cam.pitch) * lerp;

      const t = state.phase;
      if (state.mode === 'cold_boot') {
        // 16-second 4-tier bootstrap cycle
        const cyc = t % 16.0;
        state.explode = 0.0;
        if (cyc < 3.5) {
          // T0: L1 displaced, Brewster flats lifted out of beam
          const u = cyc / 3.5;
          state.y1 = 16.5 + 3.0 * Math.sin(u * Math.PI);
          state.b3Drop = 52.0;
          state.betaDeg = 0.0;
          state.alphaDeg = 0.0;
          state.tierLabel = 'T0 • Raw Vesica Cone';
          state.screenLabel = 'Vesica Pinhole Spots';
        } else if (cyc < 7.5) {
          // T1: L1 slides smoothly into golden station u*phi = 32.361 mm
          const u = Math.min(1.0, (cyc - 3.5) / 2.2);
          const ease = u * u * (3.0 - 2.0 * u);
          state.y1 = 16.5 + (32.361 - 16.5) * ease;
          state.b3Drop = 52.0 * (1.0 - Math.max(0.0, (cyc - 5.8) / 1.7));
          state.betaDeg = 0.0;
          state.alphaDeg = 25.0;
          state.tierLabel = 'T1 • Golden u·φ Lock';
          state.screenLabel = 'Collimated Primer';
        } else if (cyc < 12.5) {
          // T2: Brewster flats seated & crossed (alpha=90°); ZrO2 rotor sweeps Ch-A (0°) -> Ch-B (45°)
          state.y1 = 32.361;
          state.b3Drop = 0.0;
          const uA = Math.min(1.0, (cyc - 7.5) / 1.2);
          state.alphaDeg = 25.0 + 65.0 * uA;
          const uB = Math.max(0.0, Math.min(1.0, (cyc - 9.2) / 2.2));
          const easeB = uB * uB * (3.0 - 2.0 * uB);
          state.betaDeg = 45.0 * easeB;
          state.tierLabel = state.betaDeg < 22.5 ? 'T2 • Biref Ch-A' : 'T2 • Biref Ch-B';
          state.screenLabel = state.betaDeg < 22.5 ? 'Golden Pentagram' : 'Harmonic Shells';
        } else {
          // T3: Continuous 49-bit DAG Vernier scan rotation
          state.y1 = 32.361;
          state.b3Drop = 0.0;
          state.alphaDeg = 90.0;
          const u3 = (cyc - 12.5) / 3.5;
          state.betaDeg = (45.0 + 315.0 * u3) % 360.0;
          state.tierLabel = 'T3 • 49-Bit DAG Scan';
          state.screenLabel = 'Node ' + (Math.floor(u3 * 7) % 7) + ' Verified';
        }
      } else if (state.mode === 'wave_rotor') {
        state.explode = 0.0;
        state.y1 = 32.361;
        state.b3Drop = 0.0;
        state.alphaDeg = 90.0;
        state.betaDeg = (t * 28.0) % 360.0;
        const mod90 = state.betaDeg % 90.0;
        const chA = Math.abs(Math.cos((2.0 * mod90 * Math.PI) / 180.0));
        state.tierLabel = 'T2 • Wave & Rotor';
        state.screenLabel = chA > 0.5 ? 'Ch-A Pentagram' : 'Ch-B Harmonic';
      } else if (state.mode === 'kinematic_assembly') {
        const wave = 0.5 - 0.5 * Math.cos((t * 0.65) % (2.0 * Math.PI));
        state.explode = Math.pow(wave, 1.4) * 0.88;
        state.y1 = 32.361 - 12.0 * state.explode;
        state.b3Drop = 0.0;
        state.betaDeg = (t * 18.0) % 360.0;
        state.alphaDeg = 90.0;
        state.tierLabel = state.explode < 0.08 ? 'Locked on V-Groove' : 'Kinematic Seating';
        state.screenLabel = state.explode < 0.08 ? 'Beam Aligned' : 'Assembling STL Kit';
      } else {
        state.b3Drop = 0.0;
        state.tierLabel = 'Manual Bench';
        const focusErr = Math.abs(state.y1 - 32.361);
        state.screenLabel = focusErr > 3.0 ? 'Defocused (' + focusErr.toFixed(1) + 'mm)' : 'Sharp Focus Lock';
      }

      // Sync sliders & HUD badges
      if (state.mode !== 'manual') {
        if (sldExplode) sldExplode.value = String(Math.round(state.explode * 100));
        if (sldY1) sldY1.value = state.y1.toFixed(1);
        if (sldBeta) sldBeta.value = String(Math.round(state.betaDeg));
        if (sldAlpha) sldAlpha.value = String(Math.round(state.alphaDeg));
      }
      if (bdgExplode) bdgExplode.textContent = Math.round(state.explode * 100) + '%';
      if (bdgY1) bdgY1.textContent = state.y1.toFixed(1) + ' mm';
      if (bdgBeta) bdgBeta.textContent = Math.round(state.betaDeg) + '°';
      if (bdgAlpha) bdgAlpha.textContent = Math.round(state.alphaDeg) + '°';

      if (hudPart) hudPart.textContent = PRESETS[state.preset].label;
      if (hudTier) hudTier.textContent = state.tierLabel;
      if (hudY1) hudY1.textContent = state.y1.toFixed(2) + ' mm';
      if (hudBeta) hudBeta.textContent = state.betaDeg.toFixed(1) + '°';
      if (hudAlpha) hudAlpha.textContent = state.alphaDeg.toFixed(1) + '°';
      if (hudOut) hudOut.textContent = state.screenLabel;
    }

    // Build dynamic line geometry (creases + optical rays + photon rings + E-waves + glowing reticles)
    function buildDynamicLines(partMats) {
      const pos = [];
      const col = [];
      function seg(ax, ay, az, bx, by, bz, r, g, b, a) {
        pos.push(ax, ay, az, bx, by, bz);
        col.push(r, g, b, a, r, g, b, a);
      }

      const zOpt = 64.0;
      const focusFactor = Math.max(0.0, 1.0 - Math.abs(state.y1 - 32.361) / 14.0);
      const activeGroup = PRESETS[state.preset].group;

      // 1. CAD Creases (or full triangle wireframe)
      if (state.creases || state.wire) {
        for (let i = 0; i < gpuParts.length; i++) {
          const gp = gpuParts[i];
          const vis = partVisibility(gp.part, activeGroup);
          if (vis <= 0.02) continue;
          const m = partMats[i];
          const isGlass = gp.part.opacity < 0.95;
          const cr = isGlass ? 0.72 : Math.min(1.0, gp.part.color_rgb[0] + 0.25);
          const cg = isGlass ? 0.88 : Math.min(1.0, gp.part.color_rgb[1] + 0.28);
          const cb = isGlass ? 0.98 : Math.min(1.0, gp.part.color_rgb[2] + 0.32);
          const ca = (isGlass ? 0.48 : 0.42) * vis;

          if (state.wire) {
            const v = gp.part.vertices;
            const tr = gp.part.triangles;
            for (let t = 0; t < tr.length; t++) {
              const p0 = transformPt(m, v[tr[t][0]][0], v[tr[t][0]][1], v[tr[t][0]][2]);
              const p1 = transformPt(m, v[tr[t][1]][0], v[tr[t][1]][1], v[tr[t][1]][2]);
              const p2 = transformPt(m, v[tr[t][2]][0], v[tr[t][2]][1], v[tr[t][2]][2]);
              seg(p0[0], p0[1], p0[2], p1[0], p1[1], p1[2], cr, cg, cb, ca);
              seg(p1[0], p1[1], p1[2], p2[0], p2[1], p2[2], cr, cg, cb, ca);
              seg(p2[0], p2[1], p2[2], p0[0], p0[1], p0[2], cr, cg, cb, ca);
            }
          } else {
            const cl = gp.creaseLocal;
            for (let k = 0; k < cl.length; k += 6) {
              const pa = transformPt(m, cl[k], cl[k + 1], cl[k + 2]);
              const pb = transformPt(m, cl[k + 3], cl[k + 4], cl[k + 5]);
              seg(pa[0], pa[1], pa[2], pb[0], pb[1], pb[2], cr, cg, cb, ca);
            }
          }
        }
      }

      // Exploded kinematic drop vectors onto V-groove rail
      if (state.explode > 0.04) {
        meshData.parts.forEach(function (p, idx) {
          if (p.part_id === 'mk1_01_golden_rail') return;
          if (partVisibility(p, activeGroup) < 0.2) return;
          const cyM = 0.5 * (p.bounds_mm[0][1] + p.bounds_mm[1][1]);
          const bot = transformPt(partMats[idx], 0.0, cyM, p.bounds_mm[0][2]);
          seg(bot[0], bot[1], bot[2], 0.0, cyM, 24.0, 0.22, 0.78, 0.98, 0.62);
        });
      }

      // 2. Optical Ray Bundle & Propagating Photon Wavefront Rings
      if (state.photons && state.explode < 0.35) {
        const y1 = state.y1;
        const rIn = 5.0;
        const rL1 = 13.5;
        // Slope after L1: 0 when y1 == 32.361 (collimated!), diverges/converges otherwise
        const slopeAfter = (32.361 - y1) * 0.011;
        const rScreen = Math.max(3.0, rL1 + slopeAfter * (137.082 - y1));

        // Chief axis + 8 peripheral rays
        seg(0.0, -42.0, zOpt, 0.0, 137.082, zOpt, 0.98, 0.68, 0.16, 0.85);
        for (let k = 0; k < 8; k++) {
          const ang = (2.0 * Math.PI * k) / 8.0;
          const ca = Math.cos(ang), sa = Math.sin(ang);
          seg(ca * rIn, -40.0, zOpt + sa * rIn, ca * rIn, 0.0, zOpt + sa * rIn, 0.98, 0.72, 0.22, 0.42);
          seg(ca * rIn, 0.0, zOpt + sa * rIn, ca * rL1, y1, zOpt + sa * rL1, 0.98, 0.72, 0.22, 0.52);
          seg(ca * rL1, y1, zOpt + sa * rL1, ca * rScreen, 137.082, zOpt + sa * rScreen, 0.24, 0.84, 0.96, 0.46);
        }

        // 7 Traveling Photon Wavefront Rings streaming along +Y
        const nRings = 7;
        for (let p = 0; p < nRings; p++) {
          const u = ((state.phase * 0.42 + p / nRings) % 1.0);
          const yPos = -36.0 + u * (137.082 + 36.0);
          let rad = rIn;
          if (yPos > 0.0 && yPos <= y1) {
            rad = rIn + ((rL1 - rIn) * yPos) / Math.max(1.0, y1);
          } else if (yPos > y1) {
            rad = Math.max(2.5, rL1 + slopeAfter * (yPos - y1));
          }
          let wr = 0.98, wg = 0.76, wb = 0.24;
          if (yPos > 52.361 && yPos <= 84.721) {
            wr = 0.25; wg = 0.92; wb = 0.64;
          } else if (yPos > 84.721) {
            wr = 0.76; wg = 0.56; wb = 0.98;
          }
          const segs = 20;
          for (let s = 0; s < segs; s++) {
            const a0 = (2.0 * Math.PI * s) / segs;
            const a1 = (2.0 * Math.PI * (s + 1)) / segs;
            seg(
              Math.cos(a0) * rad, yPos, zOpt + Math.sin(a0) * rad,
              Math.cos(a1) * rad, yPos, zOpt + Math.sin(a1) * rad,
              wr, wg, wb, 0.82
            );
          }
        }
      }

      // 3. Transverse Electric-Field Waves (E_s & E_p) + 90-deg Brewster s-Wave Reflection!
      if (state.ewaves && state.explode < 0.25) {
        const kWave = 0.34;
        const omega = state.phase * 9.5;
        const amp = 6.2;
        const yB3a = 84.721 - 12.4;
        const yB3b = 84.721 + 12.4;
        const brewsterSeated = state.b3Drop < 12.0;
        const endBeforeB3 = brewsterSeated ? yB3a : 137.0;

        // Unpolarized dual E_x (cyan s-wave) and E_z (amber p-wave) from Z1 to B3a
        let prevY = 0.0;
        for (let y = 2.0; y <= endBeforeB3; y += 2.0) {
          const s0 = Math.sin(kWave * prevY - omega) * amp;
          const s1 = Math.sin(kWave * y - omega) * amp;
          const c0 = Math.cos(kWave * prevY - omega) * amp;
          const c1 = Math.cos(kWave * y - omega) * amp;
          // Rotate wave azimuth after Z2 (y > 52.361) by 2*beta!
          const rot = y > 52.361 ? (state.betaDeg * Math.PI) / 90.0 : 0.0;
          const cr = Math.cos(rot), sr = Math.sin(rot);
          seg(s0 * cr, prevY, zOpt + s0 * sr, s1 * cr, y, zOpt + s1 * sr, 0.22, 0.85, 0.98, 0.78);
          seg(-c0 * sr, prevY, zOpt + c0 * cr, -c1 * sr, y, zOpt + c1 * cr, 0.98, 0.72, 0.18, 0.75);
          prevY = y;
        }

        // At B3a (55.564 deg): eject cyan s-polarized beam upward out of open U-cradle at ~90 deg to refracted ray!
        if (brewsterSeated) {
          const reflAngle = ((180.0 - 2.0 * 55.564) * Math.PI) / 180.0; // ~68.87 deg above +Y
          const dyR = Math.cos(reflAngle), dzR = Math.sin(reflAngle);
          for (let s = 0.0; s < 42.0; s += 2.0) {
            const sNext = s + 2.0;
            const w0 = Math.sin(kWave * s - omega) * 5.0;
            const w1 = Math.sin(kWave * sNext - omega) * 5.0;
            seg(
              w0, yB3a + dyR * s, zOpt + dzR * s,
              w1, yB3a + dyR * sNext, zOpt + dzR * sNext,
              0.22, 0.92, 0.98, 0.90
            );
          }
          // Transmitted pure p-wave between B3a and B3b, then modulated after B3b onto screen!
          const transAmp = amp * (0.25 + 0.75 * Math.abs(Math.sin((2.0 * state.betaDeg * Math.PI) / 180.0 + 0.35)));
          for (let y = yB3a; y < 136.0; y += 2.2) {
            const yn = y + 2.2;
            const aEff = y > yB3b && state.alphaDeg > 60.0 ? transAmp : amp * 0.85;
            const p0 = Math.cos(kWave * y - omega) * aEff;
            const p1 = Math.cos(kWave * yn - omega) * aEff;
            seg(0.0, y, zOpt + p0, 0.0, yn, zOpt + p1, 0.96, 0.62, 0.98, 0.82);
          }
        }
      }

      // 4. Glowing Geometric Figures on P0 (Z0), Rotating R2 (Z2), and Projected S4 Screen (Z4)!
      if (state.explode < 0.35) {
        // P0 Vesica Piscis at Y = 1.2 mm
        const rV = 9.5;
        for (let s = 0; s < 24; s++) {
          const a0 = (2.0 * Math.PI * s) / 24, a1 = (2.0 * Math.PI * (s + 1)) / 24;
          seg(-4.8 + Math.cos(a0) * rV, 1.2, zOpt + Math.sin(a0) * rV, -4.8 + Math.cos(a1) * rV, 1.2, zOpt + Math.sin(a1) * rV, 0.98, 0.76, 0.24, 0.85);
          seg(4.8 + Math.cos(a0) * rV, 1.2, zOpt + Math.sin(a0) * rV, 4.8 + Math.cos(a1) * rV, 1.2, zOpt + Math.sin(a1) * rV, 0.98, 0.76, 0.24, 0.85);
        }

        // R2 Rotating Pentagram & Harmonic Ring at Y = 53.5 mm (rotates mechanically with betaDeg!)
        const betaR = (state.betaDeg * Math.PI) / 180.0;
        const rPent = 15.5;
        const starOrder = [0, 2, 4, 1, 3, 0];
        for (let k = 0; k < 5; k++) {
          const a0 = betaR + (2.0 * Math.PI * starOrder[k]) / 5.0 + Math.PI * 0.5;
          const a1 = betaR + (2.0 * Math.PI * starOrder[k + 1]) / 5.0 + Math.PI * 0.5;
          seg(
            Math.cos(a0) * rPent, 53.5, zOpt + Math.sin(a0) * rPent,
            Math.cos(a1) * rPent, 53.5, zOpt + Math.sin(a1) * rPent,
            0.25, 0.95, 0.66, 0.88
          );
        }

        // S4 Ground-Silica Screen Live Projection at Y = 135.8 mm!
        const yScr = 135.8;
        const spreadScale = 1.0 + (1.0 - focusFactor) * 0.35;
        const alphaVis = 0.35 + 0.60 * focusFactor;
        const chAWeight = Math.abs(Math.cos((2.0 * state.betaDeg * Math.PI) / 180.0));

        // IlluminatedGolden Pentagram on Screen (modulates with rotor angle beta!)
        const rSP = 22.0 * spreadScale;
        for (let k = 0; k < 5; k++) {
          const a0 = betaR + (2.0 * Math.PI * starOrder[k]) / 5.0 + Math.PI * 0.5;
          const a1 = betaR + (2.0 * Math.PI * starOrder[k + 1]) / 5.0 + Math.PI * 0.5;
          seg(
            Math.cos(a0) * rSP, yScr, zOpt + Math.sin(a0) * rSP,
            Math.cos(a1) * rSP, yScr, zOpt + Math.sin(a1) * rSP,
            0.24, 0.88, 0.98, alphaVis * (0.25 + 0.75 * chAWeight)
          );
        }
        // Harmonic Concentric Shells (Ch-B peaks when beta ~ 45 deg!)
        const chBWeight = 1.0 - chAWeight;
        const radii = [10.5, 17.0, 27.5];
        for (let rIdx = 0; rIdx < radii.length; rIdx++) {
          const rr = radii[rIdx] * spreadScale;
          for (let s = 0; s < 28; s++) {
            const a0 = (2.0 * Math.PI * s) / 28, a1 = (2.0 * Math.PI * (s + 1)) / 28;
            seg(
              Math.cos(a0) * rr, yScr, zOpt + Math.sin(a0) * rr,
              Math.cos(a1) * rr, yScr, zOpt + Math.sin(a1) * rr,
              0.88, 0.56, 0.98, alphaVis * (0.22 + 0.78 * chBWeight)
            );
          }
        }
      }

      return {
        pos: new Float32Array(pos),
        col: new Float32Array(col),
        count: pos.length / 3,
      };
    }

    function partVisibility(part, activeGroup) {
      if (activeGroup === 'all') return 1.0;
      if (part.station_group === activeGroup) return 1.0;
      if (part.station_group === 'rail' && state.contextRail) return 0.17;
      return 0.0;
    }

    let lastTime = performance.now();
    function renderFrame(now) {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) * 0.001));
      lastTime = now;

      if (state.visibleInDOM || stageWrapper.classList.contains('theater-mode')) {
        resize();
        stepActivity(dt);

        const w = canvas.width, h = canvas.height;
        gl.viewport(0, 0, w, h);
        gl.clearColor(0.022, 0.032, 0.052, 1.0);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        gl.enable(gl.DEPTH_TEST);

        const cp = Math.cos(state.cam.pitch), sp = Math.sin(state.cam.pitch);
        const cy = Math.cos(state.cam.yaw), sy = Math.sin(state.cam.yaw);
        const eye = [
          state.cam.target[0] + state.cam.dist * cp * sy,
          state.cam.target[1] - state.cam.dist * cp * cy,
          state.cam.target[2] + state.cam.dist * sp,
        ];

        const proj = mat4Perspective((40.0 * Math.PI) / 180.0, w / h, 8.0, 1400.0);
        const view = mat4LookAt(eye, state.cam.target, [0.0, 0.0, 1.0]);
        const vp = mat4Mul(proj, view);

        const activeGroup = PRESETS[state.preset].group;
        const partMats = gpuParts.map(function (gp) { return partMatrix(gp.part); });

        // Split parts into opaque vs translucent (including ghosted context rail)
        const opaqueList = [];
        const transList = [];
        for (let i = 0; i < gpuParts.length; i++) {
          const gp = gpuParts[i];
          const vis = partVisibility(gp.part, activeGroup);
          if (vis <= 0.01) continue;
          const effOpacity = gp.part.opacity * vis;
          const c = gp.part.pivot_mm;
          const wc = transformPt(partMats[i], c[0], c[1], c[2]);
          const dist2 =
            (wc[0] - eye[0]) * (wc[0] - eye[0]) +
            (wc[1] - eye[1]) * (wc[1] - eye[1]) +
            (wc[2] - eye[2]) * (wc[2] - eye[2]);
          const item = { gp: gp, m: partMats[i], alpha: effOpacity, dist2: dist2 };
          if (effOpacity >= 0.98 && !state.wire) opaqueList.push(item);
          else if (!state.wire) transList.push(item);
        }

        // Pass 1: Opaque mechanical mounts
        gl.useProgram(progMesh);
        gl.uniform3fv(meshLoc.uEye, eye);
        gl.depthMask(true);
        gl.disable(gl.BLEND);

        opaqueList.forEach(function (it) {
          const mvp = mat4Mul(vp, it.m);
          gl.uniformMatrix4fv(meshLoc.uMVP, false, mvp);
          gl.uniformMatrix4fv(meshLoc.uModel, false, it.m);
          gl.uniform3fv(meshLoc.uColor, it.gp.part.color_rgb);
          gl.uniform1f(meshLoc.uAlpha, 1.0);
          gl.uniform1f(meshLoc.uIsGlass, 0.0);

          gl.bindBuffer(gl.ARRAY_BUFFER, it.gp.vboPos);
          gl.enableVertexAttribArray(meshLoc.aPos);
          gl.vertexAttribPointer(meshLoc.aPos, 3, gl.FLOAT, false, 0, 0);

          gl.bindBuffer(gl.ARRAY_BUFFER, it.gp.vboNrm);
          gl.enableVertexAttribArray(meshLoc.aNorm);
          gl.vertexAttribPointer(meshLoc.aNorm, 3, gl.FLOAT, false, 0, 0);

          gl.drawArrays(gl.TRIANGLES, 0, it.gp.vertCount);
        });

        // Pass 2: Dynamic Creases, Photon Wavefronts, E-Field Ribbons, and Glowing Reticles
        const dyn = buildDynamicLines(partMats);
        if (dyn.count > 0) {
          gl.useProgram(progLine);
          gl.uniformMatrix4fv(lineLoc.uVP, false, vp);
          gl.enable(gl.BLEND);
          gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
          gl.depthMask(false);

          gl.bindBuffer(gl.ARRAY_BUFFER, dynPosBuf);
          gl.bufferData(gl.ARRAY_BUFFER, dyn.pos, gl.DYNAMIC_DRAW);
          gl.enableVertexAttribArray(lineLoc.aPos);
          gl.vertexAttribPointer(lineLoc.aPos, 3, gl.FLOAT, false, 0, 0);

          gl.bindBuffer(gl.ARRAY_BUFFER, dynColBuf);
          gl.bufferData(gl.ARRAY_BUFFER, dyn.col, gl.DYNAMIC_DRAW);
          gl.enableVertexAttribArray(lineLoc.aCol);
          gl.vertexAttribPointer(lineLoc.aCol, 4, gl.FLOAT, false, 0, 0);

          gl.drawArrays(gl.LINES, 0, dyn.count);
        }

        // Pass 3: Translucent Fused-Silica Optics (sorted back-to-front)
        transList.sort(function (a, b) { return b.dist2 - a.dist2; });
        if (transList.length > 0) {
          gl.useProgram(progMesh);
          gl.uniform3fv(meshLoc.uEye, eye);
          gl.enable(gl.BLEND);
          gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
          gl.depthMask(false);

          transList.forEach(function (it) {
            const mvp = mat4Mul(vp, it.m);
            gl.uniformMatrix4fv(meshLoc.uMVP, false, mvp);
            gl.uniformMatrix4fv(meshLoc.uModel, false, it.m);
            gl.uniform3fv(meshLoc.uColor, it.gp.part.color_rgb);
            gl.uniform1f(meshLoc.uAlpha, it.alpha);
            gl.uniform1f(meshLoc.uIsGlass, it.gp.part.opacity < 0.95 ? 1.0 : 0.0);

            gl.bindBuffer(gl.ARRAY_BUFFER, it.gp.vboPos);
            gl.enableVertexAttribArray(meshLoc.aPos);
            gl.vertexAttribPointer(meshLoc.aPos, 3, gl.FLOAT, false, 0, 0);

            gl.bindBuffer(gl.ARRAY_BUFFER, it.gp.vboNrm);
            gl.enableVertexAttribArray(meshLoc.aNorm);
            gl.vertexAttribPointer(meshLoc.aNorm, 3, gl.FLOAT, false, 0, 0);

            gl.drawArrays(gl.TRIANGLES, 0, it.gp.vertCount);
          });
        }
        gl.depthMask(true);
      }
      window.requestAnimationFrame(renderFrame);
    }

    if ('IntersectionObserver' in window) {
      const obs = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          state.visibleInDOM = entry.isIntersecting;
        });
      }, { threshold: 0.05 });
      obs.observe(rootEl);
    }

    window.addEventListener('resize', resize);
    resize();
    window.requestAnimationFrame(renderFrame);

    const viewerApi = {
      root: rootEl,
      stageWrapper: stageWrapper,
      isTheater: function () { return stageWrapper.classList.contains('theater-mode'); },
      setTheaterMode: setTheaterMode,
      togglePlay: togglePlay,
      toggleControlsDrawer: toggleControlsDrawer,
      applyPreset: applyPreset,
      centerCamera: function () { applyPreset(state.preset); },
      toggleOrbit: function () {
        state.autoOrbit = !state.autoOrbit;
        const chk = rootEl.querySelector('input[data-chk="orbit"]');
        if (chk) chk.checked = state.autoOrbit;
      },
      toggleExplode: function () {
        switchToManual();
        state.explode = state.explode > 0.2 ? 0.0 : 0.68;
        if (sldExplode) sldExplode.value = String(Math.round(state.explode * 100));
      },
      reset: function () {
        if (btnReset) btnReset.click();
      },
    };
    return viewerApi;
  }

  function pickTargetViewer() {
    for (let i = 0; i < viewers.length; i++) {
      if (viewers[i].isTheater()) return viewers[i];
    }
    if (activeViewer) return activeViewer;
    // Otherwise choose viewer closest to viewport center
    let best = viewers[0] || null;
    let bestDist = Infinity;
    const midY = window.innerHeight * 0.5;
    viewers.forEach(function (v) {
      const r = v.root.getBoundingClientRect();
      const cy = 0.5 * (r.top + r.bottom);
      const d = Math.abs(cy - midY);
      if (d < bestDist) {
        bestDist = d;
        best = v;
      }
    });
    return best;
  }

  function initAllStudios() {
    const meshData = window.ELEMENTARIUM_CAD_MESH;
    if (!meshData) return;
    const fabBase = resolveFabricationBase();
    const mounts = document.querySelectorAll('.elementarium-3d-studio');
    mounts.forEach(function (el) {
      const v = createStudioViewer(el, meshData, fabBase);
      if (v) viewers.push(v);
    });
    if (viewers.length > 0) setActiveViewer(viewers[0]);

    // Global Keyboard Shortcuts (`F` Fullscreen Theater, `Space` Play/Pause, `T` Drawer, `1`–`7` Stations)
    document.addEventListener('keydown', function (event) {
      if (viewers.length === 0) return;
      const tag = event.target && event.target.tagName ? event.target.tagName : '';
      if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') {
        if (event.key !== 'Escape' && event.key.toLowerCase() !== 'f') return;
      }
      const v = pickTargetViewer();
      if (!v) return;

      switch (event.key) {
        case 'f':
        case 'F':
          event.preventDefault();
          v.setTheaterMode();
          break;
        case 'Escape':
          if (v.isTheater()) {
            event.preventDefault();
            v.setTheaterMode(false);
          }
          break;
        case ' ':
          // Trigger Space when in theater mode or viewer is hovered/focused
          if (v.isTheater() || document.activeElement === v.root || v.root.matches(':hover')) {
            event.preventDefault();
            v.togglePlay();
          }
          break;
        case 't':
        case 'T':
          if (v.isTheater() || v.root.matches(':hover')) {
            v.toggleControlsDrawer();
          }
          break;
        case '0':
          if (v.isTheater() || v.root.matches(':hover')) {
            v.centerCamera();
          }
          break;
        case 'o':
        case 'O':
          if (v.isTheater() || v.root.matches(':hover')) {
            v.toggleOrbit();
          }
          break;
        case 'x':
        case 'X':
          if (v.isTheater() || v.root.matches(':hover')) {
            v.toggleExplode();
          }
          break;
        case 'r':
        case 'R':
          if (v.isTheater() || v.root.matches(':hover')) {
            v.reset();
          }
          break;
        default:
          if (event.key >= '1' && event.key <= '7' && (v.isTheater() || v.root.matches(':hover'))) {
            const pKey = PRESET_ORDER[parseInt(event.key, 10) - 1];
            if (pKey) v.applyPreset(pKey);
          }
          break;
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initAllStudios);
  } else {
    initAllStudios();
  }
})(window, document);
