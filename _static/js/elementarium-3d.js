/**
 * GEOMETOR • elementarium — WebGL2 Prismatic Optical & 3D Component Studio
 *
 * Zero-dependency WebGL2 (`#version 300 es`) multipass optical engine mounting onto
 * `.elementarium-3d-studio` containers emitted by `.. elementarium-3d::`.
 *
 * Prismatic & Mechanical Capabilities:
 * - Multipass FBO screen-space chromatic refraction (Malitson 1965 SiO2 Sellmeier n_R, n_G, n_B)
 * - Grazing-angle Schlick Fresnel + spectral bevel iridescence (`spectralRGB` 400–700 nm)
 * - Additive volumetric Gaussian light ribbons (`gl.ONE, gl.ONE`) summing to white on-axis
 *   and dispersing into continuous rainbow fans through curved L1, Brewster flats, and
 *   the Euclid I.1 60° Equilateral Fused-Silica Prism (`prism_60` / key `P` or `8`)
 * - Procedural `#version 300 es` caustic & Fraunhofer / Michel-Lévy screen shader on Z4
 * - Press `F` (or click `Theater (F)`) to pop out full-screen 100vw × 100vh like phyllotaxis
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
    prism_60: {
      label: '60° Prism (P)',
      short: '8: Euclid 60° Prism',
      group: 'prism',
      target: [6.0, 76.0, 60.0],
      dist: 195.0,
      yaw: 0.88,
      pitch: 0.48,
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
    'prism_60',
  ];

  // Malitson (1965) 3-term UV Fused-Silica Sellmeier n(lambda_nm)
  function sellmeierSiO2(lambdaNm) {
    const u = Math.max(0.21, Math.min(3.7, lambdaNm * 1e-3));
    const u2 = u * u;
    const n2m1 =
      (0.6961663 * u2) / (u2 - 0.0684043 * 0.0684043) +
      (0.4079426 * u2) / (u2 - 0.1162414 * 0.1162414) +
      (0.8974794 * u2) / (u2 - 9.896161 * 9.896161);
    return Math.sqrt(1.0 + n2m1);
  }

  // Bruton / piecewise Gaussian visible wavelength (400..700 nm) -> linear RGB [0..1]
  function wavelengthToRGB(lambdaNm) {
    const w = Math.max(390.0, Math.min(705.0, lambdaNm));
    let r = 0.0, g = 0.0, b = 0.0;
    if (w < 440.0) {
      r = -(w - 440.0) / (440.0 - 390.0);
      b = 1.0;
    } else if (w < 490.0) {
      g = (w - 440.0) / (490.0 - 440.0);
      b = 1.0;
    } else if (w < 510.0) {
      g = 1.0;
      b = -(w - 510.0) / (510.0 - 490.0);
    } else if (w < 580.0) {
      r = (w - 510.0) / (580.0 - 510.0);
      g = 1.0;
    } else if (w < 645.0) {
      r = 1.0;
      g = -(w - 645.0) / (645.0 - 580.0);
    } else {
      r = 1.0;
    }
    let atten = 1.0;
    if (w < 420.0) atten = 0.35 + 0.65 * ((w - 390.0) / 30.0);
    else if (w > 650.0) atten = 0.35 + 0.65 * ((705.0 - w) / 55.0);
    return [r * atten, g * atten, b * atten];
  }

  // Precompute 14 spectral bands across [408 nm .. 678 nm] normalized so sum(rgb) == white
  const SPECTRAL_BANDS = (function () {
    const N = 14;
    const raw = [];
    let sumR = 0.0, sumG = 0.0, sumB = 0.0;
    for (let i = 0; i < N; i++) {
      const lam = 408.0 + (270.0 * i) / (N - 1);
      const rgb = wavelengthToRGB(lam);
      const n = sellmeierSiO2(lam);
      sumR += rgb[0]; sumG += rgb[1]; sumB += rgb[2];
      raw.push({ lambda: lam, n: n, rgb: rgb });
    }
    return raw.map(function (b) {
      return {
        lambda: b.lambda,
        n: b.n,
        // Normalized weights so overlapping additive ribbons sum to warm-white sunlight
        rgbNorm: [
          (b.rgb[0] / Math.max(0.01, sumR)) * 1.04,
          (b.rgb[1] / Math.max(0.01, sumG)) * 0.99,
          (b.rgb[2] / Math.max(0.01, sumB)) * 0.96,
        ],
        rgbVivid: b.rgb,
      };
    });
  })();

  function resolveFabricationBase() {
    const scripts = document.querySelectorAll('script[src]');
    for (let i = 0; i < scripts.length; i++) {
      const src = scripts[i].getAttribute('src') || '';
      const idx = src.indexOf('mark_i_cad_mesh.js');
      if (idx !== -1) return src.slice(0, idx);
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
    m[0] = c;  m[8] = s;
    m[2] = -s; m[10] = c;
    return m;
  }

  function mat4RotateZ(rad) {
    const m = mat4Identity();
    const c = Math.cos(rad), s = Math.sin(rad);
    m[0] = c; m[4] = -s;
    m[1] = s; m[5] = c;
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
    const zlen = Math.hypot(zx, zy, zz) || 1.0;
    zx /= zlen; zy /= zlen; zz /= zlen;

    let xx = up[1] * zz - up[2] * zy;
    let xy = up[2] * zx - up[0] * zz;
    let xz = up[0] * zy - up[1] * zx;
    const xlen = Math.hypot(xx, xy, xz) || 1.0;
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

  // Construct Euclid I.1 60-degree Equilateral Fused-Silica Dispersion Prism at y = 52.361 mm
  function createEquilateralPrismPart() {
    const side = 32.0;
    const hTri = (side * Math.sqrt(3.0)) * 0.5;
    const yc = 52.361;
    const z0 = 42.0, z1 = 86.0;
    // Triangle in XY plane centered around (0, yc): apex pointing -X so beam along +Y refracts toward +X!
    const pA = [-hTri * 0.55, yc, 0.0];
    const pB = [hTri * 0.45, yc - side * 0.5, 0.0];
    const pC = [hTri * 0.45, yc + side * 0.5, 0.0];
    const verts = [
      [pA[0], pA[1], z0], [pB[0], pB[1], z0], [pC[0], pC[1], z0],
      [pA[0], pA[1], z1], [pB[0], pB[1], z1], [pC[0], pC[1], z1],
    ];
    const tris = [
      [0, 2, 1], // bottom (-Z)
      [3, 4, 5], // top (+Z)
      [0, 1, 4], [0, 4, 3],
      [1, 2, 5], [1, 5, 4],
      [2, 0, 3], [2, 3, 5],
    ];
    return {
      part_id: 'optic_euclid_60_prism',
      name: 'Euclid I.1 60° Fused-Silica Dispersion Prism',
      material: 'silica',
      station_group: 'prism',
      kinematic_role: 'spin_prism',
      pivot_mm: [0.0, yc, 64.0],
      is_mechanical: false,
      stl_file: null,
      color_rgb: [0.76, 0.90, 1.0],
      opacity: 0.44,
      bounds_mm: [[-18.0, yc - 16.0, z0], [16.0, yc + 16.0, z1]],
      explode_offset: [0.0, 0.0, 56.0],
      vertices: verts,
      triangles: tris,
    };
  }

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

  // =========================================================================
  // WebGL2 (`#version 300 es`) Shaders — Chromatic Refraction & Volumetric Dispersion
  // =========================================================================

  const OPAQUE_VS_300 = '#version 300 es\n' +
    'in vec3 aPos;\n' +
    'in vec3 aNorm;\n' +
    'uniform mat4 uMVP;\n' +
    'uniform mat4 uModel;\n' +
    'out vec3 vWorldPos;\n' +
    'out vec3 vWorldNorm;\n' +
    'void main() {\n' +
    '  vec4 wp = uModel * vec4(aPos, 1.0);\n' +
    '  vWorldPos = wp.xyz;\n' +
    '  vWorldNorm = mat3(uModel) * aNorm;\n' +
    '  gl_Position = uMVP * vec4(aPos, 1.0);\n' +
    '}\n';

  const OPAQUE_FS_300 = '#version 300 es\n' +
    'precision highp float;\n' +
    'in vec3 vWorldPos;\n' +
    'in vec3 vWorldNorm;\n' +
    'uniform vec3 uColor;\n' +
    'uniform float uAlpha;\n' +
    'uniform vec3 uEye;\n' +
    'out vec4 fragColor;\n' +
    'void main() {\n' +
    '  vec3 N = normalize(vWorldNorm);\n' +
    '  if (!gl_FrontFacing) N = -N;\n' +
    '  vec3 V = normalize(uEye - vWorldPos);\n' +
    '  vec3 L1 = normalize(vec3(0.55, -0.46, 0.70));\n' +
    '  vec3 L2 = normalize(vec3(-0.62, -0.24, 0.54));\n' +
    '  vec3 L3 = normalize(vec3(-0.18, 0.82, 0.54));\n' +
    '  float d1 = max(dot(N, L1), 0.0);\n' +
    '  float d2 = max(dot(N, L2), 0.0);\n' +
    '  float d3 = max(dot(N, L3), 0.0);\n' +
    '  vec3 H = normalize(L1 + V);\n' +
    '  float spec = pow(max(dot(N, H), 0.0), 36.0) * 0.30;\n' +
    '  float shade = 0.25 + 0.58 * d1 + 0.20 * d2 + 0.16 * d3;\n' +
    '  fragColor = vec4(uColor * shade + vec3(spec), uAlpha);\n' +
    '}\n';

  // Multipass Chromatic Sellmeier Refraction + Prismatic Bevel Iridescence Shader
  const GLASS_VS_300 = '#version 300 es\n' +
    'in vec3 aPos;\n' +
    'in vec3 aNorm;\n' +
    'uniform mat4 uMVP;\n' +
    'uniform mat4 uModel;\n' +
    'uniform mat4 uView;\n' +
    'out vec3 vWorldPos;\n' +
    'out vec3 vWorldNorm;\n' +
    'out vec3 vViewNorm;\n' +
    'void main() {\n' +
    '  vec4 wp = uModel * vec4(aPos, 1.0);\n' +
    '  vWorldPos = wp.xyz;\n' +
    '  vec3 wn = normalize(mat3(uModel) * aNorm);\n' +
    '  vWorldNorm = wn;\n' +
    '  vViewNorm = normalize(mat3(uView) * wn);\n' +
    '  gl_Position = uMVP * vec4(aPos, 1.0);\n' +
    '}\n';

  const GLASS_FS_300 = '#version 300 es\n' +
    'precision highp float;\n' +
    'in vec3 vWorldPos;\n' +
    'in vec3 vWorldNorm;\n' +
    'in vec3 vViewNorm;\n' +
    'uniform sampler2D uSceneTex;\n' +
    'uniform vec2 uRes;\n' +
    'uniform vec3 uColor;\n' +
    'uniform float uAlpha;\n' +
    'uniform float uDispersion;\n' +
    'uniform float uTime;\n' +
    'uniform vec3 uEye;\n' +
    'out vec4 fragColor;\n' +
    'vec3 spectralRGB(float t) {\n' +
    '  float w = clamp(t, 0.0, 1.0);\n' +
    '  vec3 c = 0.5 + 0.5 * cos(6.28318 * (vec3(0.88, 0.88, 0.85) * w + vec3(0.0, 0.33, 0.67)));\n' +
    '  return pow(clamp(c, 0.0, 1.0), vec3(0.85));\n' +
    '}\n' +
    'void main() {\n' +
    '  vec3 N = normalize(vWorldNorm);\n' +
    '  vec3 VN = normalize(vViewNorm);\n' +
    '  if (!gl_FrontFacing) { N = -N; VN = -VN; }\n' +
    '  vec3 V = normalize(uEye - vWorldPos);\n' +
    '  float ndotv = clamp(abs(dot(N, V)), 0.0, 1.0);\n' +
    '  // Exact SiO2 normal reflectance R0 = ((1.4585-1)/(1.4585+1))^2 = 0.0348\n' +
    '  float fresnel = 0.035 + 0.965 * pow(1.0 - ndotv, 3.8);\n' +
    '  vec2 uv = gl_FragCoord.xy / max(uRes, vec2(1.0));\n' +
    '  // 3-wavelength Sellmeier screen-space refraction offset\n' +
    '  vec2 refrBase = -VN.xy * (0.022 + 0.0045 * uDispersion) * (1.15 - 0.55 * ndotv);\n' +
    '  float chroma = 0.085 * uDispersion;\n' +
    '  float rCh = texture(uSceneTex, clamp(uv + refrBase * (1.0 - chroma), 0.002, 0.998)).r;\n' +
    '  float gCh = texture(uSceneTex, clamp(uv + refrBase, 0.002, 0.998)).g;\n' +
    '  float bCh = texture(uSceneTex, clamp(uv + refrBase * (1.0 + chroma * 1.24), 0.002, 0.998)).b;\n' +
    '  vec3 refrCol = vec3(rCh, gCh, bCh);\n' +
    '  // Grazing-angle & bevel prismatic caustic dispersion\n' +
    '  vec3 beamDir = vec3(0.0, 1.0, 0.0);\n' +
    '  float phase = fract((1.0 - ndotv) * 1.45 + dot(N, beamDir) * 0.45 + vWorldPos.z * 0.006 - uTime * 0.08);\n' +
    '  vec3 prismRim = spectralRGB(phase) * fresnel * (0.35 + 0.16 * uDispersion);\n' +
    '  vec3 L1 = normalize(vec3(0.55, -0.46, 0.70));\n' +
    '  vec3 H = normalize(L1 + V);\n' +
    '  float spec = pow(max(dot(N, H), 0.0), 64.0) * 0.95;\n' +
    '  vec3 bodyTint = mix(vec3(1.0), uColor * 1.18, 0.34);\n' +
    '  vec3 combined = refrCol * bodyTint + prismRim + vec3(spec);\n' +
    '  fragColor = vec4(combined, clamp(uAlpha + 0.36 + fresnel * 0.25, 0.62, 0.96));\n' +
    '}\n';

  // Volumetric Gaussian Light Ribbon Shader (`gl.ONE, gl.ONE` additive spectral superposition)
  const RIBBON_VS_300 = '#version 300 es\n' +
    'in vec3 aPos;\n' +
    'in vec4 aCol;\n' +
    'in float aEdge;\n' +
    'uniform mat4 uVP;\n' +
    'out vec4 vCol;\n' +
    'out float vEdge;\n' +
    'void main() {\n' +
    '  vCol = aCol;\n' +
    '  vEdge = aEdge;\n' +
    '  gl_Position = uVP * vec4(aPos, 1.0);\n' +
    '}\n';

  const RIBBON_FS_300 = '#version 300 es\n' +
    'precision highp float;\n' +
    'in vec4 vCol;\n' +
    'in float vEdge;\n' +
    'out vec4 fragColor;\n' +
    'void main() {\n' +
    '  float gauss = exp(-vEdge * vEdge * 3.1);\n' +
    '  fragColor = vec4(vCol.rgb * (gauss * vCol.a), 1.0);\n' +
    '}\n';

  // Procedural Caustic, Chromatic-Aberration & Fraunhofer Spectrum Screen Shader on Z4
  const SCREEN_VS_300 = '#version 300 es\n' +
    'in vec3 aPos;\n' +
    'in vec2 aUV;\n' +
    'uniform mat4 uMVP;\n' +
    'out vec2 vUV;\n' +
    'void main() {\n' +
    '  vUV = aUV;\n' +
    '  gl_Position = uMVP * vec4(aPos, 1.0);\n' +
    '}\n';

  const SCREEN_FS_300 = '#version 300 es\n' +
    'precision highp float;\n' +
    'in vec2 vUV;\n' +
    'uniform float uModePrism;\n' +
    'uniform float uBetaRad;\n' +
    'uniform float uDefocus;\n' +
    'uniform float uDispersion;\n' +
    'uniform float uPrismSweep;\n' +
    'uniform float uTime;\n' +
    'out vec4 fragColor;\n' +
    'vec3 wavelengthRGB(float lam) {\n' +
    '  float u = clamp((lam - 405.0) / 275.0, 0.0, 1.0);\n' +
    '  float r = smoothstep(0.36, 0.62, u) + 0.38 * (1.0 - smoothstep(0.0, 0.22, u));\n' +
    '  float g = sin(clamp((u - 0.08) / 0.78, 0.0, 1.0) * 3.14159);\n' +
    '  float b = 1.0 - smoothstep(0.24, 0.52, u);\n' +
    '  return clamp(vec3(r, g * g, b), 0.0, 1.0);\n' +
    '}\n' +
    'float sdSegment(vec2 p, vec2 a, vec2 b) {\n' +
    '  vec2 pa = p - a, ba = b - a;\n' +
    '  float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);\n' +
    '  return length(pa - ba * h);\n' +
    '}\n' +
    'float pentagramSDF(vec2 p, float rad, float ang) {\n' +
    '  float d = 1e5;\n' +
    '  int idx[6] = int[6](0, 2, 4, 1, 3, 0);\n' +
    '  for (int k = 0; k < 5; k++) {\n' +
    '    float a0 = ang + 1.5708 + 6.28318 * float(idx[k]) / 5.0;\n' +
    '    float a1 = ang + 1.5708 + 6.28318 * float(idx[k + 1]) / 5.0;\n' +
    '    vec2 v0 = vec2(cos(a0), sin(a0)) * rad;\n' +
    '    vec2 v1 = vec2(cos(a1), sin(a1)) * rad;\n' +
    '    d = min(d, sdSegment(p, v0, v1));\n' +
    '  }\n' +
    '  return d;\n' +
    '}\n' +
    'float evalChannel(vec2 p, float sc, float lamC, float blurW, float chA, float chB, float betaR) {\n' +
    '  vec2 pc = p * sc;\n' +
    '  float dPent = pentagramSDF(pc, 0.62, betaR);\n' +
    '  float gPent = exp(-dPent / blurW) * (0.18 + 0.92 * chA);\n' +
    '  float r = length(pc);\n' +
    '  float dRings = min(abs(r - 0.30), min(abs(r - 0.48), abs(r - 0.76)));\n' +
    '  float gRings = exp(-dRings / blurW) * (0.16 + 0.88 * chB);\n' +
    '  float retardA = pow(sin(3.14159 * 280.0 / lamC), 2.0);\n' +
    '  float retardB = pow(sin(3.14159 * 560.0 / lamC), 2.0);\n' +
    '  return gPent * (0.35 + 0.85 * retardA) + gRings * (0.35 + 0.95 * retardB);\n' +
    '}\n' +
    'void main() {\n' +
    '  vec2 p = vUV;\n' +
    '  vec3 col = vec3(0.015, 0.022, 0.036);\n' +
    '  if (uModePrism > 0.5) {\n' +
    '    float bandX = p.x - (0.12 + uPrismSweep * 0.25);\n' +
    '    float span = 0.22 + 0.065 * uDispersion;\n' +
    '    float uSpec = (bandX + span * 0.5) / max(0.08, span);\n' +
    '    float envX = smoothstep(-0.06, 0.08, uSpec) * (1.0 - smoothstep(0.92, 1.06, uSpec));\n' +
    '    float envY = exp(-p.y * p.y * 5.2);\n' +
    '    float lam = mix(675.0, 405.0, clamp(uSpec, 0.0, 1.0));\n' +
    '    vec3 spec = wavelengthRGB(lam);\n' +
    '    float fLines = 1.0;\n' +
    '    fLines *= 1.0 - 0.72 * exp(-pow((lam - 656.3) / 1.8, 2.0));\n' +
    '    fLines *= 1.0 - 0.85 * exp(-pow((lam - 589.3) / 1.6, 2.0));\n' +
    '    fLines *= 1.0 - 0.60 * exp(-pow((lam - 527.0) / 1.5, 2.0));\n' +
    '    fLines *= 1.0 - 0.78 * exp(-pow((lam - 486.1) / 1.7, 2.0));\n' +
    '    fLines *= 1.0 - 0.75 * exp(-pow((lam - 430.8) / 1.9, 2.0));\n' +
    '    float caustic = 0.88 + 0.12 * sin(p.y * 28.0 + uTime * 3.2) * cos(uSpec * 22.0 - uTime * 2.0);\n' +
    '    col += spec * envX * envY * fLines * caustic * 1.45;\n' +
    '    fragColor = vec4(col, clamp(0.18 + envX * envY * 0.78, 0.18, 0.94));\n' +
    '    return;\n' +
    '  }\n' +
    '  float blurW = 0.012 + abs(uDefocus) * 0.055;\n' +
    '  float lca = uDefocus * 0.018 * uDispersion;\n' +
    '  float chA = abs(cos(2.0 * uBetaRad));\n' +
    '  float chB = 1.0 - chA;\n' +
    '  vec3 accum = vec3(\n' +
    '    evalChannel(p, 1.0 - lca, 635.0, blurW, chA, chB, uBetaRad),\n' +
    '    evalChannel(p, 1.0, 545.0, blurW, chA, chB, uBetaRad),\n' +
    '    evalChannel(p, 1.0 + lca * 1.2, 455.0, blurW, chA, chB, uBetaRad)\n' +
    '  );\n' +
    '  if (p.y < -0.78 && abs(p.x) < 0.72) {\n' +
    '    float uBar = (p.x + 0.72) / 1.44;\n' +
    '    accum += wavelengthRGB(mix(670.0, 415.0, uBar)) * exp(-pow((p.y + 0.85) * 18.0, 2.0)) * 0.65;\n' +
    '  }\n' +
    '  float lum = max(accum.r, max(accum.g, accum.b));\n' +
    '  fragColor = vec4(col + accum, clamp(0.14 + lum * 0.78, 0.14, 0.92));\n' +
    '}\n';

  const LINE_VS_300 = '#version 300 es\n' +
    'in vec3 aPos;\n' +
    'in vec4 aCol;\n' +
    'uniform mat4 uVP;\n' +
    'out vec4 vCol;\n' +
    'void main() {\n' +
    '  vCol = aCol;\n' +
    '  gl_Position = uVP * vec4(aPos, 1.0);\n' +
    '}\n';

  const LINE_FS_300 = '#version 300 es\n' +
    'precision highp float;\n' +
    'in vec4 vCol;\n' +
    'out vec4 fragColor;\n' +
    'void main() {\n' +
    '  fragColor = vCol;\n' +
    '}\n';

  // WebGL1 fallback shaders (if browser has WebGL2 disabled)
  const MESH_VS_100 = 'attribute vec3 aPos; attribute vec3 aNorm; uniform mat4 uMVP; uniform mat4 uModel; varying vec3 vN; void main(){ vN = mat3(uModel)*aNorm; gl_Position = uMVP*vec4(aPos,1.0); }';
  const MESH_FS_100 = 'precision mediump float; varying vec3 vN; uniform vec3 uColor; uniform float uAlpha; void main(){ vec3 N=normalize(vN); float d=max(dot(N,normalize(vec3(0.5,-0.4,0.7))),0.0); gl_FragColor=vec4(uColor*(0.3+0.7*d),uAlpha); }';
  const LINE_VS_100 = 'attribute vec3 aPos; attribute vec4 aCol; uniform mat4 uVP; varying vec4 vCol; void main(){ vCol=aCol; gl_Position=uVP*vec4(aPos,1.0); }';
  const LINE_FS_100 = 'precision mediump float; varying vec4 vCol; void main(){ gl_FragColor=vCol; }';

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
    const initialMode = rootEl.getAttribute('data-mode') || (initialPreset === 'prism_60' ? 'prismatic_spectrum' : 'cold_boot');
    const initialHeight = rootEl.getAttribute('data-height') || '640px';
    const isCompact = rootEl.getAttribute('data-compact') === 'true';
    const initialExplode = parseFloat(rootEl.getAttribute('data-explode') || '0') / 100.0;
    const customTitle = rootEl.getAttribute('data-title') || '';

    rootEl.tabIndex = 0;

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
              '<button type="button" class="elem3d-preset-btn" data-act="prism-compact" title="Toggle Prismatic Dispersion (P)">Prism (P)</button>' +
              '<button type="button" class="elem3d-preset-btn" data-act="play-compact">Pause</button>' +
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

          '<div class="elem3d-section-title">Component &amp; Prismatic Activity</div>' +
          '<div class="elem3d-control-group">' +
            '<label class="elem3d-input-label"><span>Inspect Station (1–8)</span></label>' +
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
              '<option value="prismatic_spectrum"' + (initialMode === 'prismatic_spectrum' ? ' selected' : '') + '>Prismatic Dispersion (Euclid 60°)</option>' +
              '<option value="wave_rotor"' + (initialMode === 'wave_rotor' ? ' selected' : '') + '>Wave &amp; ZrO₂ Rotor Multiplex</option>' +
              '<option value="kinematic_assembly"' + (initialMode === 'kinematic_assembly' ? ' selected' : '') + '>Kinematic V-Rail Assembly</option>' +
              '<option value="manual"' + (initialMode === 'manual' ? ' selected' : '') + '>Manual Bench Sliders</option>' +
            '</select>' +
          '</div>' +
          '<div class="elem3d-control-group">' +
            '<label class="elem3d-input-label"><span>Sellmeier Dispersion (P)</span><span class="elem3d-val-badge" data-badge="disp">3.5×</span></label>' +
            '<input type="range" class="elem3d-slider" data-ctrl="disp" min="0.5" max="10.0" step="0.5" value="3.5" />' +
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
            '<label class="elem3d-checkbox-label"><input type="checkbox" data-chk="photons" checked /><span>Prismatic Rays</span></label>' +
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
              '<li><kbd>P</kbd> Prism Mode</li>' +
              '<li><kbd>Space</kbd> Play/Pause</li>' +
              '<li><kbd>T</kbd> Toggle Panel</li>' +
              '<li><kbd>0</kbd> Center Cam</li>' +
              '<li><kbd>X</kbd> Explode Kit</li>' +
              '<li><kbd>1–8</kbd> Stations</li>' +
              '<li><kbd>Esc</kbd> Exit Full</li>' +
            '</ul>' +
          '</div>' +
        '</div>' +
        '<button type="button" class="elem3d-controls-toggle" title="Toggle Controls (T)">' + (isCompact ? '›' : '‹') + '</button>' +

        '<div class="elem3d-hud">' +
          '<div class="hud-title">WebGL2 Prismatic Telemetry</div>' +
          '<div class="hud-row"><span>Assembly:</span><span class="hud-val" data-hud="part">Full Bench</span></div>' +
          '<div class="hud-row"><span>Active Stratum:</span><span class="hud-val" data-hud="tier">T0 → T3</span></div>' +
          '<div class="hud-row"><span>SiO₂ Dispersion:</span><span class="hud-val" data-hud="disp">V_d = 67.8</span></div>' +
          '<div class="hud-row"><span>Collimator y₁:</span><span class="hud-val" data-hud="y1">32.36 mm</span></div>' +
          '<div class="hud-row"><span>ZrO₂ Rotor β:</span><span class="hud-val" data-hud="beta">0.0°</span></div>' +
          '<div class="hud-row"><span>Screen Output:</span><span class="hud-val" data-hud="out">Ch-A Pentagram</span></div>' +
        '</div>' +

        '<div class="elem3d-footer-hint">WEBGL2 CHROMATIC REFRACTION • PRESS [P] PRISM SPECTRUM • [F] FULL SCREEN</div>' +
        '<canvas class="elem3d-viewport"></canvas>' +
      '</div>';

    const presetBar = rootEl.querySelector('.elem3d-preset-bar');
    const stageWrapper = rootEl.querySelector('.elem3d-stage-wrapper');
    const controlsPanel = rootEl.querySelector('.elem3d-controls-panel');
    const controlsToggle = rootEl.querySelector('.elem3d-controls-toggle');
    const canvas = rootEl.querySelector('canvas.elem3d-viewport');

    const gl2 = canvas.getContext('webgl2', { antialias: true, alpha: false });
    const gl = gl2 || canvas.getContext('webgl', { antialias: true, alpha: false });
    if (!gl) return null;
    const isWebGL2 = !!gl2;

    const progOpaque = isWebGL2
      ? createProgram(gl, OPAQUE_VS_300, OPAQUE_FS_300)
      : createProgram(gl, MESH_VS_100, MESH_FS_100);
    const progGlass = isWebGL2 ? createProgram(gl, GLASS_VS_300, GLASS_FS_300) : progOpaque;
    const progRibbon = isWebGL2 ? createProgram(gl, RIBBON_VS_300, RIBBON_FS_300) : null;
    const progScreen = isWebGL2 ? createProgram(gl, SCREEN_VS_300, SCREEN_FS_300) : null;
    const progLine = isWebGL2
      ? createProgram(gl, LINE_VS_300, LINE_FS_300)
      : createProgram(gl, LINE_VS_100, LINE_FS_100);
    if (!progOpaque || !progLine) return null;

    const opLoc = {
      aPos: gl.getAttribLocation(progOpaque, 'aPos'),
      aNorm: gl.getAttribLocation(progOpaque, 'aNorm'),
      uMVP: gl.getUniformLocation(progOpaque, 'uMVP'),
      uModel: gl.getUniformLocation(progOpaque, 'uModel'),
      uColor: gl.getUniformLocation(progOpaque, 'uColor'),
      uAlpha: gl.getUniformLocation(progOpaque, 'uAlpha'),
      uEye: gl.getUniformLocation(progOpaque, 'uEye'),
    };
    const glsLoc = progGlass ? {
      aPos: gl.getAttribLocation(progGlass, 'aPos'),
      aNorm: gl.getAttribLocation(progGlass, 'aNorm'),
      uMVP: gl.getUniformLocation(progGlass, 'uMVP'),
      uModel: gl.getUniformLocation(progGlass, 'uModel'),
      uView: gl.getUniformLocation(progGlass, 'uView'),
      uSceneTex: gl.getUniformLocation(progGlass, 'uSceneTex'),
      uRes: gl.getUniformLocation(progGlass, 'uRes'),
      uColor: gl.getUniformLocation(progGlass, 'uColor'),
      uAlpha: gl.getUniformLocation(progGlass, 'uAlpha'),
      uDispersion: gl.getUniformLocation(progGlass, 'uDispersion'),
      uTime: gl.getUniformLocation(progGlass, 'uTime'),
      uEye: gl.getUniformLocation(progGlass, 'uEye'),
    } : opLoc;
    const ribLoc = progRibbon ? {
      aPos: gl.getAttribLocation(progRibbon, 'aPos'),
      aCol: gl.getAttribLocation(progRibbon, 'aCol'),
      aEdge: gl.getAttribLocation(progRibbon, 'aEdge'),
      uVP: gl.getUniformLocation(progRibbon, 'uVP'),
    } : null;
    const scrLoc = progScreen ? {
      aPos: gl.getAttribLocation(progScreen, 'aPos'),
      aUV: gl.getAttribLocation(progScreen, 'aUV'),
      uMVP: gl.getUniformLocation(progScreen, 'uMVP'),
      uModePrism: gl.getUniformLocation(progScreen, 'uModePrism'),
      uBetaRad: gl.getUniformLocation(progScreen, 'uBetaRad'),
      uDefocus: gl.getUniformLocation(progScreen, 'uDefocus'),
      uDispersion: gl.getUniformLocation(progScreen, 'uDispersion'),
      uPrismSweep: gl.getUniformLocation(progScreen, 'uPrismSweep'),
      uTime: gl.getUniformLocation(progScreen, 'uTime'),
    } : null;
    const lineLoc = {
      aPos: gl.getAttribLocation(progLine, 'aPos'),
      aCol: gl.getAttribLocation(progLine, 'aCol'),
      uVP: gl.getUniformLocation(progLine, 'uVP'),
    };

    // Build GPU buffers for all CAD parts + procedural Euclid I.1 60° Dispersion Prism
    const allParts = meshData.parts.concat([createEquilateralPrismPart()]);
    const gpuParts = allParts.map(function (p) { return buildPartBuffers(gl, p); });

    // Screen caustic quad on front face of S4 (`y = 135.85 mm`, `68 x 68 mm`)
    const scrQuadPos = new Float32Array([
      -34.0, 135.85, 64.0 - 34.0,   34.0, 135.85, 64.0 - 34.0,   34.0, 135.85, 64.0 + 34.0,
      -34.0, 135.85, 64.0 - 34.0,   34.0, 135.85, 64.0 + 34.0,  -34.0, 135.85, 64.0 + 34.0,
    ]);
    const scrQuadUV = new Float32Array([
      -1.0, -1.0,   1.0, -1.0,   1.0, 1.0,
      -1.0, -1.0,   1.0, 1.0,   -1.0, 1.0,
    ]);
    const scrPosBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, scrPosBuf);
    gl.bufferData(gl.ARRAY_BUFFER, scrQuadPos, gl.STATIC_DRAW);
    const scrUVBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, scrUVBuf);
    gl.bufferData(gl.ARRAY_BUFFER, scrQuadUV, gl.STATIC_DRAW);

    const dynLinePosBuf = gl.createBuffer();
    const dynLineColBuf = gl.createBuffer();
    const dynRibPosBuf = gl.createBuffer();
    const dynRibColBuf = gl.createBuffer();
    const dynRibEdgeBuf = gl.createBuffer();

    // Offscreen WebGL2 FBO for Multipass Chromatic Refraction (`texScene`)
    let fboScene = null, texScene = null, rboDepth = null, fboW = 0, fboH = 0;
    function ensureSceneFBO(w, h) {
      if (!isWebGL2) return;
      if (fboScene && fboW === w && fboH === h) return;
      if (fboScene) {
        gl.deleteFramebuffer(fboScene);
        gl.deleteTexture(texScene);
        gl.deleteRenderbuffer(rboDepth);
      }
      fboW = w; fboH = h;
      texScene = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, texScene);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

      rboDepth = gl.createRenderbuffer();
      gl.bindRenderbuffer(gl.RENDERBUFFER, rboDepth);
      gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h);

      fboScene = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, fboScene);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texScene, 0);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rboDepth);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    }

    const pInit = PRESETS[initialPreset] || PRESETS.full_bench;
    const state = {
      preset: initialPreset,
      mode: initialMode,
      playing: true,
      speed: 1.0,
      dispersion: initialMode === 'prismatic_spectrum' || initialPreset === 'prism_60' ? 6.0 : 3.5,
      phase: 0.0,
      explode: initialExplode,
      y1: 32.361,
      betaDeg: 0.0,
      alphaDeg: 90.0,
      b3Drop: 0.0,
      prismYawDeg: 0.0,
      prismSweep: 0.0,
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
    const btnPrismCompact = rootEl.querySelector('[data-act="prism-compact"]');
    const btnTheater = rootEl.querySelector('[data-act="theater"]');
    const btnTheaterCompact = rootEl.querySelector('[data-act="theater-compact"]');
    const selPreset = rootEl.querySelector('[data-ctrl="preset"]');
    const selMode = rootEl.querySelector('[data-ctrl="mode"]');
    const sldDisp = rootEl.querySelector('[data-ctrl="disp"]');
    const sldSpeed = rootEl.querySelector('[data-ctrl="speed"]');
    const sldExplode = rootEl.querySelector('[data-ctrl="explode"]');
    const sldY1 = rootEl.querySelector('[data-ctrl="y1"]');
    const sldBeta = rootEl.querySelector('[data-ctrl="beta"]');
    const sldAlpha = rootEl.querySelector('[data-ctrl="alpha"]');

    const bdgDisp = rootEl.querySelector('[data-badge="disp"]');
    const bdgSpeed = rootEl.querySelector('[data-badge="speed"]');
    const bdgExplode = rootEl.querySelector('[data-badge="explode"]');
    const bdgY1 = rootEl.querySelector('[data-badge="y1"]');
    const bdgBeta = rootEl.querySelector('[data-badge="beta"]');
    const bdgAlpha = rootEl.querySelector('[data-badge="alpha"]');

    const hudPart = rootEl.querySelector('[data-hud="part"]');
    const hudTier = rootEl.querySelector('[data-hud="tier"]');
    const hudDisp = rootEl.querySelector('[data-hud="disp"]');
    const hudY1 = rootEl.querySelector('[data-hud="y1"]');
    const hudBeta = rootEl.querySelector('[data-hud="beta"]');
    const hudOut = rootEl.querySelector('[data-hud="out"]');

    if (sldDisp) sldDisp.value = state.dispersion.toFixed(1);
    if (bdgDisp) bdgDisp.textContent = state.dispersion.toFixed(1) + '×';

    function resize() {
      const rect = stageWrapper.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(280, Math.floor(rect.width * dpr));
      const h = Math.max(240, Math.floor(rect.height * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      ensureSceneFBO(canvas.width, canvas.height);
    }

    function applyPreset(key) {
      const pr = PRESETS[key];
      if (!pr) return;
      state.preset = key;
      if (key === 'prism_60') {
        state.mode = 'prismatic_spectrum';
        if (selMode) selMode.value = 'prismatic_spectrum';
        if (state.dispersion < 5.0) {
          state.dispersion = 6.5;
          if (sldDisp) sldDisp.value = '6.5';
          if (bdgDisp) bdgDisp.textContent = '6.5×';
        }
      } else if (state.mode === 'prismatic_spectrum' && key !== 'full_bench') {
        state.mode = 'wave_rotor';
        if (selMode) selMode.value = 'wave_rotor';
      }
      state.cam.goalTarget = pr.target.slice();
      state.cam.goalDist = pr.dist;
      state.cam.goalYaw = pr.yaw;
      state.cam.goalPitch = pr.pitch;
      if (selPreset) selPreset.value = key;
      rootEl.querySelectorAll('.elem3d-preset-btn[data-preset]').forEach(function (b) {
        b.classList.toggle('active', b.getAttribute('data-preset') === key);
      });
    }

    function togglePrismaticMode() {
      if (state.mode === 'prismatic_spectrum') {
        applyPreset('full_bench');
        state.mode = 'cold_boot';
        if (selMode) selMode.value = 'cold_boot';
      } else {
        applyPreset('prism_60');
      }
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

    rootEl.addEventListener('pointerdown', function () { setActiveViewer(viewerApi); });
    rootEl.addEventListener('pointerenter', function () { setActiveViewer(viewerApi); });

    rootEl.querySelectorAll('.elem3d-preset-btn[data-preset]').forEach(function (btn) {
      btn.addEventListener('click', function () { applyPreset(btn.getAttribute('data-preset')); });
    });

    if (btnPlay) btnPlay.addEventListener('click', togglePlay);
    if (btnPlayCompact) btnPlayCompact.addEventListener('click', togglePlay);
    if (btnPrismCompact) btnPrismCompact.addEventListener('click', togglePrismaticMode);
    if (btnTheater) btnTheater.addEventListener('click', function () { setTheaterMode(); });
    if (btnTheaterCompact) btnTheaterCompact.addEventListener('click', function () { setTheaterMode(); });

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
    if (btnCenter) btnCenter.addEventListener('click', function () { applyPreset(state.preset); });
    controlsToggle.addEventListener('click', toggleControlsDrawer);

    if (selPreset) selPreset.addEventListener('change', function () { applyPreset(selPreset.value); });
    if (selMode) {
      selMode.addEventListener('change', function () {
        state.mode = selMode.value;
        if (state.mode === 'prismatic_spectrum' && state.dispersion < 5.0) {
          state.dispersion = 6.5;
          if (sldDisp) sldDisp.value = '6.5';
          if (bdgDisp) bdgDisp.textContent = '6.5×';
        }
      });
    }
    if (sldDisp) {
      sldDisp.addEventListener('input', function () {
        state.dispersion = parseFloat(sldDisp.value) || 3.5;
        if (bdgDisp) bdgDisp.textContent = state.dispersion.toFixed(1) + '×';
      });
    }
    if (sldSpeed) {
      sldSpeed.addEventListener('input', function () {
        state.speed = parseFloat(sldSpeed.value) || 1.0;
        bdgSpeed.textContent = state.speed.toFixed(1) + '×';
      });
    }

    function switchToManual() {
      if (state.mode !== 'manual' && state.mode !== 'prismatic_spectrum') {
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
      state.cam.goalDist = Math.max(52.0, Math.min(540.0, state.cam.goalDist * factor));
    }, { passive: false });

    function isPrismActive() {
      return state.mode === 'prismatic_spectrum' || state.preset === 'prism_60';
    }

    function partVisibility(part, activeGroup) {
      const prismOn = isPrismActive();
      if (part.part_id === 'optic_euclid_60_prism') {
        return prismOn ? 1.0 : 0.0;
      }
      if (prismOn) {
        // Show rail, Z0 entrance slit, Z1 singlet collimator, the 60° prism at Z2, and Z4 screen!
        if (part.station_group === 'z2' || part.station_group === 'z3') return 0.0;
        if (activeGroup === 'prism') {
          if (part.station_group === 'rail') return state.contextRail ? 0.35 : 0.0;
          return 1.0;
        }
        return 1.0;
      }
      if (activeGroup === 'all') return 1.0;
      if (part.station_group === activeGroup) return 1.0;
      if (part.station_group === 'rail' && state.contextRail) return 0.18;
      return 0.0;
    }

    function partMatrix(part) {
      const ex = part.explode_offset[0] * state.explode;
      const ey = part.explode_offset[1] * state.explode;
      const ez = part.explode_offset[2] * state.explode;
      const px = part.pivot_mm[0], py = part.pivot_mm[1], pz = part.pivot_mm[2];

      if (part.kinematic_role === 'slide_z1') {
        return mat4Translate(ex, ey + (state.y1 - 32.361), ez);
      }
      if (part.kinematic_role === 'spin_z2') {
        const rad = (state.betaDeg * Math.PI) / 180.0;
        return mat4Mul(mat4Translate(px + ex, py + ey, pz + ez), mat4Mul(mat4RotateY(rad), mat4Translate(-px, -py, -pz)));
      }
      if (part.kinematic_role === 'spin_prism') {
        const radZ = (state.prismYawDeg * Math.PI) / 180.0;
        return mat4Mul(mat4Translate(px + ex, py + ey, pz + ez), mat4Mul(mat4RotateZ(radZ), mat4Translate(-px, -py, -pz)));
      }
      if (part.kinematic_role === 'drop_z3') {
        return mat4Translate(ex, ey, ez + state.b3Drop);
      }
      if (part.kinematic_role === 'twist_b3b') {
        const twistRad = ((state.alphaDeg - 90.0) * Math.PI) / 180.0;
        return mat4Mul(
          mat4Translate(px + ex, py + ey, pz + ez + state.b3Drop),
          mat4Mul(mat4RotateY(twistRad), mat4Translate(-px, -py, -pz))
        );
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

    function stepActivity(dt) {
      if (state.playing) {
        state.phase += dt * state.speed;
        if (state.autoOrbit && !state.drag) {
          state.cam.goalYaw += dt * 0.25 * state.speed;
        }
      }

      const lerp = Math.min(1.0, dt * 8.5);
      for (let i = 0; i < 3; i++) {
        state.cam.target[i] += (state.cam.goalTarget[i] - state.cam.target[i]) * lerp;
      }
      state.cam.dist += (state.cam.goalDist - state.cam.dist) * lerp;
      state.cam.yaw += (state.cam.goalYaw - state.cam.yaw) * lerp;
      state.cam.pitch += (state.cam.goalPitch - state.cam.pitch) * lerp;

      const t = state.phase;
      if (isPrismActive()) {
        state.explode = 0.0;
        state.y1 = 32.361;
        state.prismSweep = Math.sin(t * 0.85);
        state.prismYawDeg = -14.0 + 7.5 * state.prismSweep;
        state.tierLabel = 'Euclid I.1 • 60° SiO₂';
        state.screenLabel = 'Fraunhofer Spectrum';
      } else if (state.mode === 'cold_boot') {
        const cyc = t % 16.0;
        state.explode = 0.0;
        if (cyc < 3.5) {
          const u = cyc / 3.5;
          state.y1 = 16.5 + 3.0 * Math.sin(u * Math.PI);
          state.b3Drop = 52.0;
          state.betaDeg = 0.0;
          state.alphaDeg = 0.0;
          state.tierLabel = 'T0 • Raw Vesica Cone';
          state.screenLabel = 'Chromatic Defocus';
        } else if (cyc < 7.5) {
          const u = Math.min(1.0, (cyc - 3.5) / 2.2);
          const ease = u * u * (3.0 - 2.0 * u);
          state.y1 = 16.5 + (32.361 - 16.5) * ease;
          state.b3Drop = 52.0 * (1.0 - Math.max(0.0, (cyc - 5.8) / 1.7));
          state.betaDeg = 0.0;
          state.alphaDeg = 25.0;
          state.tierLabel = 'T1 • Golden u·φ Lock';
          state.screenLabel = 'Collimated Primer';
        } else if (cyc < 12.5) {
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
        const chA = Math.abs(Math.cos((2.0 * (state.betaDeg % 90.0) * Math.PI) / 180.0));
        state.tierLabel = 'T2 • Michel-Lévy';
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
        state.screenLabel = focusErr > 3.0 ? 'LCA Fringe (' + focusErr.toFixed(1) + 'mm)' : 'Achromatic Lock';
      }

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
      if (hudDisp) hudDisp.textContent = 'V_d=67.8 (' + state.dispersion.toFixed(1) + '×)';
      if (hudY1) hudY1.textContent = state.y1.toFixed(2) + ' mm';
      if (hudBeta) hudBeta.textContent = state.betaDeg.toFixed(1) + '°';
      if (hudOut) hudOut.textContent = state.screenLabel;
    }

    // Build additive volumetric 3D spectral light ribbons (`gl.TRIANGLES`)
    function buildVolumetricRibbons(eye) {
      const pos = [];
      const col = [];
      const edg = [];

      // Camera-facing billboard quad strip from A to B with half-width `w0` -> `w1`
      function addBeamQuad(ax, ay, az, bx, by, bz, w0, w1, r, g, b, a0, a1) {
        const dx = bx - ax, dy = by - ay, dz = bz - az;
        const vx = eye[0] - ax, vy = eye[1] - ay, vz = eye[2] - az;
        let sx = dy * vz - dz * vy;
        let sy = dz * vx - dx * vz;
        let sz = dx * vy - dy * vx;
        const sl = Math.hypot(sx, sy, sz) || 1.0;
        sx /= sl; sy /= sl; sz /= sl;

        const aLx = ax - sx * w0, aLy = ay - sy * w0, aLz = az - sz * w0;
        const aRx = ax + sx * w0, aRy = ay - sy * -w0, aRz = az + sz * w0;
        const bLx = bx - sx * w1, bLy = by - sy * w1, bLz = bz - sz * w1;
        const bRx = bx + sx * w1, bRy = by + sy * w1, bRz = bz + sz * w1;

        pos.push(
          aLx, aLy, aLz,  aRx, aRy, aRz,  bRx, bRy, bRz,
          aLx, aLy, aLz,  bRx, bRy, bRz,  bLx, bLy, bLz
        );
        col.push(
          r, g, b, a0,  r, g, b, a0,  r, g, b, a1,
          r, g, b, a0,  r, g, b, a1,  r, g, b, a1
        );
        edg.push(-1.0, 1.0, 1.0,  -1.0, 1.0, -1.0);
      }

      if (!state.photons || state.explode > 0.35) {
        return { pos: new Float32Array(0), col: new Float32Array(0), edg: new Float32Array(0), count: 0 };
      }

      const zOpt = 64.0;
      const y1 = state.y1;
      const dispGain = state.dispersion;

      if (isPrismActive()) {
        // Broadband white solar slit beam (-42 -> 0 -> L1 -> Prism at y = 52.361)
        addBeamQuad(0.0, -42.0, zOpt, 0.0, 0.0, zOpt, 3.2, 2.8, 1.0, 0.96, 0.88, 0.55, 0.65);
        addBeamQuad(0.0, 0.0, zOpt, 0.0, y1, zOpt, 2.6, 4.2, 1.0, 0.97, 0.92, 0.62, 0.65);
        addBeamQuad(0.0, y1, zOpt, 0.0, 48.0, zOpt, 4.2, 3.5, 1.0, 0.98, 0.95, 0.68, 0.78);

        // Inside & Exiting Euclid I.1 60-deg Fused-Silica Prism: 14 Sellmeier Spectral Ribbons!
        const yIn = 48.0, yExit = 56.5, yScr = 135.8;
        const sweep = 0.12 + state.prismSweep * 0.25;
        for (let i = 0; i < SPECTRAL_BANDS.length; i++) {
          const bnd = SPECTRAL_BANDS[i];
          const u = i / (SPECTRAL_BANDS.length - 1); // 0 = 408nm violet, 1 = 678nm red
          // Exact Sellmeier index offset relative to n_d = 1.4585, scaled by Dispersion Gain!
          const dn = (bnd.n - 1.4585) * dispGain * 9.5;
          // Internal refraction inside glass prism
          const xExit = 1.8 + (0.5 - u) * 0.9 * (0.4 + 0.12 * dispGain);
          // Exiting dispersed rainbow fan hitting Z4 screen (-28..+28 mm transverse X)
          const xScr = sweep * 34.0 + (0.5 - u) * (15.0 + 4.4 * dispGain) + dn * 12.0;

          const rgb = bnd.rgbVivid;
          addBeamQuad(
            0.0, yIn, zOpt,
            xExit, yExit, zOpt,
            2.6, 2.4,
            rgb[0] * 0.28, rgb[1] * 0.28, rgb[2] * 0.28, 0.85, 0.90
          );
          addBeamQuad(
            xExit, yExit, zOpt,
            xScr, yScr, zOpt,
            2.2, 3.8 + 0.28 * dispGain,
            rgb[0] * 0.52, rgb[1] * 0.52, rgb[2] * 0.52, 0.92, 0.78
          );
        }
        // Subtle Fresnel partial reflection beam off front prism face
        addBeamQuad(0.0, yIn, zOpt, -26.0, yIn - 15.0, zOpt + 6.0, 2.2, 3.6, 0.55, 0.82, 1.0, 0.28, 0.05);
      } else {
        // Full Optical Bench Volumetric Spectral Superposition!
        // 1. Entrance white core shaft (-42..0)
        addBeamQuad(0.0, -42.0, zOpt, 0.0, 0.0, zOpt, 4.6, 4.2, 1.0, 0.93, 0.78, 0.36, 0.45);

        // 2. Rim rays through L1 showing true Longitudinal Chromatic Aberration (f(lambda) = R / (n(lambda)-1))
        const slopeBase = (32.361 - y1) * 0.011;
        for (let side = -1; side <= 1; side += 2) {
          for (let i = 0; i < SPECTRAL_BANDS.length; i += 2) {
            const bnd = SPECTRAL_BANDS[i];
            // Shorter focal length for higher n(lambda) (violet bends more steeply inward than red!)
            const chromaSlope = -(bnd.n - 1.4585) * 0.42 * dispGain;
            const zL1 = zOpt + side * 11.5;
            const zZ2 = zL1 + side * (slopeBase + chromaSlope) * (52.361 - y1);
            const zScr = zL1 + side * (slopeBase + chromaSlope) * (135.8 - y1);
            const c = bnd.rgbNorm;

            addBeamQuad(0.0, 0.0, zOpt + side * 4.2, 0.0, y1, zL1, 1.8, 2.2, c[0] * 1.5, c[1] * 1.5, c[2] * 1.5, 0.55, 0.65);
            addBeamQuad(0.0, y1, zL1, 0.0, 52.361, zZ2, 2.2, 2.2, c[0] * 1.6, c[1] * 1.6, c[2] * 1.6, 0.65, 0.65);

            // Michel-Lévy spectral modulation after Z2 waveplate & Z3 Brewster analyzer!
            const halfGamma = (Math.PI * (280.0 + 180.0 * Math.sin((state.betaDeg * Math.PI) / 90.0))) / bnd.lambda;
            const mLevy = state.b3Drop < 12.0 ? (0.28 + 0.72 * Math.pow(Math.sin(halfGamma), 2.0)) : 0.85;
            addBeamQuad(
              0.0, 52.361, zZ2,
              0.0, 135.8, zScr,
              2.2, 2.8,
              c[0] * 1.9 * mLevy, c[1] * 1.9 * mLevy, c[2] * 1.9 * mLevy, 0.62, 0.52
            );
          }
        }

        // Central collimated volumetric glow core
        addBeamQuad(0.0, 0.0, zOpt, 0.0, 52.361, zOpt, 4.5, 6.5, 1.0, 0.94, 0.82, 0.22, 0.20);

        // 3. Upward 90-deg Brewster s-polarized spectral ejection out of MK1-08 U-cradle!
        if (state.b3Drop < 12.0) {
          const yB3a = 84.721 - 12.4;
          const reflAng = ((180.0 - 2.0 * 55.564) * Math.PI) / 180.0;
          const dyR = Math.cos(reflAng), dzR = Math.sin(reflAng);
          for (let i = 0; i < SPECTRAL_BANDS.length; i += 2) {
            const bnd = SPECTRAL_BANDS[i];
            const spreadAng = reflAng + (bnd.n - 1.4585) * 1.8 * dispGain;
            const len = 46.0;
            const v = bnd.rgbVivid;
            addBeamQuad(
              0.0, yB3a, zOpt,
              0.0, yB3a + Math.cos(spreadAng) * len, zOpt + Math.sin(spreadAng) * len,
              2.8, 5.2,
              v[0] * 0.22, v[1] * 0.26, v[2] * 0.30, 0.85, 0.08
            );
          }
          // Core cyan s-wave shaft
          addBeamQuad(0.0, yB3a, zOpt, 0.0, yB3a + dyR * 44.0, zOpt + dzR * 44.0, 2.0, 3.5, 0.16, 0.65, 0.92, 0.45, 0.04);
        }
      }

      return {
        pos: new Float32Array(pos),
        col: new Float32Array(col),
        edg: new Float32Array(edg),
        count: pos.length / 3,
      };
    }

    // Crisp vector lines: CAD creases + traveling wavefront rings + E-field sinusoids
    function buildDynamicLines(partMats) {
      const pos = [];
      const col = [];
      function seg(ax, ay, az, bx, by, bz, r, g, b, a) {
        pos.push(ax, ay, az, bx, by, bz);
        col.push(r, g, b, a, r, g, b, a);
      }

      const zOpt = 64.0;
      const activeGroup = PRESETS[state.preset].group;

      if (state.creases || state.wire) {
        for (let i = 0; i < gpuParts.length; i++) {
          const gp = gpuParts[i];
          const vis = partVisibility(gp.part, activeGroup);
          if (vis <= 0.02) continue;
          const m = partMats[i];
          const isGlass = gp.part.opacity < 0.95;
          const cr = isGlass ? 0.68 : Math.min(1.0, gp.part.color_rgb[0] + 0.25);
          const cg = isGlass ? 0.88 : Math.min(1.0, gp.part.color_rgb[1] + 0.28);
          const cb = isGlass ? 0.99 : Math.min(1.0, gp.part.color_rgb[2] + 0.32);
          const ca = (isGlass ? 0.52 : 0.40) * vis;

          if (state.wire) {
            const v = gp.part.vertices, tr = gp.part.triangles;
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

      if (state.explode > 0.04) {
        allParts.forEach(function (p, idx) {
          if (p.part_id === 'mk1_01_golden_rail') return;
          if (partVisibility(p, activeGroup) < 0.2) return;
          const cyM = 0.5 * (p.bounds_mm[0][1] + p.bounds_mm[1][1]);
          const bot = transformPt(partMats[idx], 0.0, cyM, p.bounds_mm[0][2]);
          seg(bot[0], bot[2] ? bot[1] : cyM, bot[2], 0.0, cyM, 24.0, 0.22, 0.78, 0.98, 0.62);
        });
      }

      // Traveling spectral wavefront rings & E-field polarization waves (in non-prism bench modes)
      if (!isPrismActive() && state.ewaves && state.explode < 0.25) {
        const kWave = 0.34;
        const omega = state.phase * 9.5;
        const amp = 5.6;
        const yB3a = 84.721 - 12.4;
        const endY = state.b3Drop < 12.0 ? yB3a : 135.0;
        let prevY = 0.0;
        for (let y = 2.0; y <= endY; y += 2.0) {
          const s0 = Math.sin(kWave * prevY - omega) * amp;
          const s1 = Math.sin(kWave * y - omega) * amp;
          const c0 = Math.cos(kWave * prevY - omega) * amp;
          const c1 = Math.cos(kWave * y - omega) * amp;
          const rot = y > 52.361 ? (state.betaDeg * Math.PI) / 90.0 : 0.0;
          const cr = Math.cos(rot), sr = Math.sin(rot);
          seg(s0 * cr, prevY, zOpt + s0 * sr, s1 * cr, y, zOpt + s1 * sr, 0.22, 0.88, 0.98, 0.75);
          seg(-c0 * sr, prevY, zOpt + c0 * cr, -c1 * sr, y, zOpt + c1 * cr, 0.98, 0.74, 0.22, 0.72);
          prevY = y;
        }
      }

      // Glowing reticle etchings on P0 (Z0) and spinning R2 (Z2)
      if (state.explode < 0.35) {
        const rV = 9.5;
        for (let s = 0; s < 24; s++) {
          const a0 = (2.0 * Math.PI * s) / 24, a1 = (2.0 * Math.PI * (s + 1)) / 24;
          seg(-4.8 + Math.cos(a0) * rV, 1.15, zOpt + Math.sin(a0) * rV, -4.8 + Math.cos(a1) * rV, 1.15, zOpt + Math.sin(a1) * rV, 0.98, 0.78, 0.28, 0.82);
          seg(4.8 + Math.cos(a0) * rV, 1.15, zOpt + Math.sin(a0) * rV, 4.8 + Math.cos(a1) * rV, 1.15, zOpt + Math.sin(a1) * rV, 0.98, 0.78, 0.28, 0.82);
        }
        if (!isPrismActive()) {
          const betaR = (state.betaDeg * Math.PI) / 180.0;
          const starOrder = [0, 2, 4, 1, 3, 0];
          for (let k = 0; k < 5; k++) {
            const a0 = betaR + (2.0 * Math.PI * starOrder[k]) / 5.0 + Math.PI * 0.5;
            const a1 = betaR + (2.0 * Math.PI * starOrder[k + 1]) / 5.0 + Math.PI * 0.5;
            seg(
              Math.cos(a0) * 15.5, 53.45, zOpt + Math.sin(a0) * 15.5,
              Math.cos(a1) * 15.5, 53.45, zOpt + Math.sin(a1) * 15.5,
              0.28, 0.96, 0.70, 0.85
            );
          }
        }
      }

      return { pos: new Float32Array(pos), col: new Float32Array(col), count: pos.length / 3 };
    }

    function drawBaseScene(vp, eye, opaqueList, dynLines, ribbons, screenMvp, activeGroup) {
      gl.clearColor(0.018, 0.026, 0.044, 1.0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.DEPTH_TEST);
      gl.depthMask(true);
      gl.disable(gl.BLEND);

      // 1. Opaque mechanical parts
      gl.useProgram(progOpaque);
      if (opLoc.uEye) gl.uniform3fv(opLoc.uEye, eye);
      opaqueList.forEach(function (it) {
        const mvp = mat4Mul(vp, it.m);
        gl.uniformMatrix4fv(opLoc.uMVP, false, mvp);
        gl.uniformMatrix4fv(opLoc.uModel, false, it.m);
        gl.uniform3fv(opLoc.uColor, it.gp.part.color_rgb);
        gl.uniform1f(opLoc.uAlpha, 1.0);

        gl.bindBuffer(gl.ARRAY_BUFFER, it.gp.vboPos);
        gl.enableVertexAttribArray(opLoc.aPos);
        gl.vertexAttribPointer(opLoc.aPos, 3, gl.FLOAT, false, 0, 0);

        gl.bindBuffer(gl.ARRAY_BUFFER, it.gp.vboNrm);
        gl.enableVertexAttribArray(opLoc.aNorm);
        gl.vertexAttribPointer(opLoc.aNorm, 3, gl.FLOAT, false, 0, 0);

        gl.drawArrays(gl.TRIANGLES, 0, it.gp.vertCount);
      });

      // 2. Procedural Z4 Caustic & Fraunhofer Spectrum Screen Quad
      const showScreen = activeGroup === 'all' || activeGroup === 'z4' || activeGroup === 'prism';
      if (progScreen && scrLoc && showScreen && state.explode < 0.35) {
        gl.useProgram(progScreen);
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
        gl.depthMask(false);

        gl.uniformMatrix4fv(scrLoc.uMVP, false, screenMvp);
        gl.uniform1f(scrLoc.uModePrism, isPrismActive() ? 1.0 : 0.0);
        gl.uniform1f(scrLoc.uBetaRad, (state.betaDeg * Math.PI) / 180.0);
        gl.uniform1f(scrLoc.uDefocus, (state.y1 - 32.361) / 12.0);
        gl.uniform1f(scrLoc.uDispersion, state.dispersion);
        gl.uniform1f(scrLoc.uPrismSweep, state.prismSweep);
        gl.uniform1f(scrLoc.uTime, state.phase);

        gl.bindBuffer(gl.ARRAY_BUFFER, scrPosBuf);
        gl.enableVertexAttribArray(scrLoc.aPos);
        gl.vertexAttribPointer(scrLoc.aPos, 3, gl.FLOAT, false, 0, 0);

        gl.bindBuffer(gl.ARRAY_BUFFER, scrUVBuf);
        gl.enableVertexAttribArray(scrLoc.aUV);
        gl.vertexAttribPointer(scrLoc.aUV, 2, gl.FLOAT, false, 0, 0);

        gl.drawArrays(gl.TRIANGLES, 0, 6);
      }

      // 3. Crease & E-Wave Lines
      if (dynLines.count > 0) {
        gl.useProgram(progLine);
        gl.uniformMatrix4fv(lineLoc.uVP, false, vp);
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
        gl.depthMask(false);

        gl.bindBuffer(gl.ARRAY_BUFFER, dynLinePosBuf);
        gl.bufferData(gl.ARRAY_BUFFER, dynLines.pos, gl.DYNAMIC_DRAW);
        gl.enableVertexAttribArray(lineLoc.aPos);
        gl.vertexAttribPointer(lineLoc.aPos, 3, gl.FLOAT, false, 0, 0);

        gl.bindBuffer(gl.ARRAY_BUFFER, dynLineColBuf);
        gl.bufferData(gl.ARRAY_BUFFER, dynLines.col, gl.DYNAMIC_DRAW);
        gl.enableVertexAttribArray(lineLoc.aCol);
        gl.vertexAttribPointer(lineLoc.aCol, 4, gl.FLOAT, false, 0, 0);

        gl.drawArrays(gl.LINES, 0, dynLines.count);
      }

      // 4. Additive Volumetric Prismatic Light Ribbons (`gl.ONE, gl.ONE`)
      if (progRibbon && ribLoc && ribbons.count > 0) {
        gl.useProgram(progRibbon);
        gl.uniformMatrix4fv(ribLoc.uVP, false, vp);
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.ONE, gl.ONE);
        gl.depthMask(false);

        gl.bindBuffer(gl.ARRAY_BUFFER, dynRibPosBuf);
        gl.bufferData(gl.ARRAY_BUFFER, ribbons.pos, gl.DYNAMIC_DRAW);
        gl.enableVertexAttribArray(ribLoc.aPos);
        gl.vertexAttribPointer(ribLoc.aPos, 3, gl.FLOAT, false, 0, 0);

        gl.bindBuffer(gl.ARRAY_BUFFER, dynRibColBuf);
        gl.bufferData(gl.ARRAY_BUFFER, ribbons.col, gl.DYNAMIC_DRAW);
        gl.enableVertexAttribArray(ribLoc.aCol);
        gl.vertexAttribPointer(ribLoc.aCol, 4, gl.FLOAT, false, 0, 0);

        gl.bindBuffer(gl.ARRAY_BUFFER, dynRibEdgeBuf);
        gl.bufferData(gl.ARRAY_BUFFER, ribbons.edg, gl.DYNAMIC_DRAW);
        gl.enableVertexAttribArray(ribLoc.aEdge);
        gl.vertexAttribPointer(ribLoc.aEdge, 1, gl.FLOAT, false, 0, 0);

        gl.drawArrays(gl.TRIANGLES, 0, ribbons.count);
        gl.disableVertexAttribArray(ribLoc.aEdge);
      }
    }

    let lastTime = performance.now();
    function renderFrame(now) {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) * 0.001));
      lastTime = now;

      if (state.visibleInDOM || stageWrapper.classList.contains('theater-mode')) {
        resize();
        stepActivity(dt);

        const w = canvas.width, h = canvas.height;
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

        const opaqueList = [];
        const glassList = [];
        let screenMvp = vp;
        for (let i = 0; i < gpuParts.length; i++) {
          const gp = gpuParts[i];
          if (gp.part.part_id === 'optic_s4_diffuser_screen') {
            screenMvp = mat4Mul(vp, partMats[i]);
          }
          const vis = partVisibility(gp.part, activeGroup);
          if (vis <= 0.01) continue;
          const effOpacity = gp.part.opacity * vis;
          const c = gp.part.pivot_mm;
          const wc = transformPt(partMats[i], c[0], c[1], c[2]);
          const dist2 =
            (wc[0] - eye[0]) * (wc[0] - eye[0]) +
            (wc[1] - eye[1]) * (wc[1] - eye[1]) +
            (wc[2] - eye[2]) * (wc[2] - eye[2]);
          const item = { gp: gp, m: partMats[i], alpha: effOpacity, dist2: dist2, isSilica: gp.part.opacity < 0.95 };
          if (effOpacity >= 0.98 && !state.wire) opaqueList.push(item);
          else if (!state.wire) glassList.push(item);
        }

        const dynLines = buildDynamicLines(partMats);
        const ribbons = buildVolumetricRibbons(eye);

        // Pass A (WebGL2 Multipass): Capture background + beams into `fboScene` for screen-space chromatic refraction!
        if (isWebGL2 && fboScene && glassList.length > 0) {
          gl.bindFramebuffer(gl.FRAMEBUFFER, fboScene);
          gl.viewport(0, 0, w, h);
          drawBaseScene(vp, eye, opaqueList, dynLines, ribbons, screenMvp, activeGroup);
          gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        }

        // Pass B: Render anti-aliased main canvas + Chromatic-Refraction Fused-Silica Solids!
        gl.viewport(0, 0, w, h);
        drawBaseScene(vp, eye, opaqueList, dynLines, ribbons, screenMvp, activeGroup);

        glassList.sort(function (a, b) { return b.dist2 - a.dist2; });
        if (glassList.length > 0) {
          gl.enable(gl.BLEND);
          gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
          gl.depthMask(false);

          glassList.forEach(function (it) {
            const mvp = mat4Mul(vp, it.m);
            if (isWebGL2 && it.isSilica && progGlass && texScene) {
              gl.useProgram(progGlass);
              gl.activeTexture(gl.TEXTURE0);
              gl.bindTexture(gl.TEXTURE_2D, texScene);
              gl.uniform1i(glsLoc.uSceneTex, 0);
              gl.uniform2f(glsLoc.uRes, w, h);
              gl.uniformMatrix4fv(glsLoc.uMVP, false, mvp);
              gl.uniformMatrix4fv(glsLoc.uModel, false, it.m);
              gl.uniformMatrix4fv(glsLoc.uView, false, view);
              gl.uniform3fv(glsLoc.uColor, it.gp.part.color_rgb);
              gl.uniform1f(glsLoc.uAlpha, it.alpha);
              gl.uniform1f(glsLoc.uDispersion, state.dispersion);
              gl.uniform1f(glsLoc.uTime, state.phase);
              gl.uniform3fv(glsLoc.uEye, eye);

              gl.bindBuffer(gl.ARRAY_BUFFER, it.gp.vboPos);
              gl.enableVertexAttribArray(glsLoc.aPos);
              gl.vertexAttribPointer(glsLoc.aPos, 3, gl.FLOAT, false, 0, 0);

              gl.bindBuffer(gl.ARRAY_BUFFER, it.gp.vboNrm);
              gl.enableVertexAttribArray(glsLoc.aNorm);
              gl.vertexAttribPointer(glsLoc.aNorm, 3, gl.FLOAT, false, 0, 0);

              gl.drawArrays(gl.TRIANGLES, 0, it.gp.vertCount);
            } else {
              // Ghosted mechanical context rail
              gl.useProgram(progOpaque);
              if (opLoc.uEye) gl.uniform3fv(opLoc.uEye, eye);
              gl.uniformMatrix4fv(opLoc.uMVP, false, mvp);
              gl.uniformMatrix4fv(opLoc.uModel, false, it.m);
              gl.uniform3fv(opLoc.uColor, it.gp.part.color_rgb);
              gl.uniform1f(opLoc.uAlpha, it.alpha);

              gl.bindBuffer(gl.ARRAY_BUFFER, it.gp.vboPos);
              gl.enableVertexAttribArray(opLoc.aPos);
              gl.vertexAttribPointer(opLoc.aPos, 3, gl.FLOAT, false, 0, 0);

              gl.bindBuffer(gl.ARRAY_BUFFER, it.gp.vboNrm);
              gl.enableVertexAttribArray(opLoc.aNorm);
              gl.vertexAttribPointer(opLoc.aNorm, 3, gl.FLOAT, false, 0, 0);

              gl.drawArrays(gl.TRIANGLES, 0, it.gp.vertCount);
            }
          });
        }
        gl.depthMask(true);
      }
      window.requestAnimationFrame(renderFrame);
    }

    if ('IntersectionObserver' in window) {
      const obs = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) { state.visibleInDOM = entry.isIntersecting; });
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
      togglePrismaticMode: togglePrismaticMode,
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
      reset: function () { if (btnReset) btnReset.click(); },
    };
    return viewerApi;
  }

  function pickTargetViewer() {
    for (let i = 0; i < viewers.length; i++) {
      if (viewers[i].isTheater()) return viewers[i];
    }
    if (activeViewer) return activeViewer;
    let best = viewers[0] || null;
    let bestDist = Infinity;
    const midY = window.innerHeight * 0.5;
    viewers.forEach(function (v) {
      const r = v.root.getBoundingClientRect();
      const d = Math.abs(0.5 * (r.top + r.bottom) - midY);
      if (d < bestDist) { bestDist = d; best = v; }
    });
    return best;
  }

  function initAllStudios() {
    const meshData = window.ELEMENTARIUM_CAD_MESH;
    if (!meshData) return;
    const fabBase = resolveFabricationBase();
    document.querySelectorAll('.elementarium-3d-studio').forEach(function (el) {
      const v = createStudioViewer(el, meshData, fabBase);
      if (v) viewers.push(v);
    });
    if (viewers.length > 0) setActiveViewer(viewers[0]);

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
        case 'p':
        case 'P':
          if (v.isTheater() || v.root.matches(':hover')) {
            event.preventDefault();
            v.togglePrismaticMode();
          }
          break;
        case ' ':
          if (v.isTheater() || document.activeElement === v.root || v.root.matches(':hover')) {
            event.preventDefault();
            v.togglePlay();
          }
          break;
        case 't':
        case 'T':
          if (v.isTheater() || v.root.matches(':hover')) v.toggleControlsDrawer();
          break;
        case '0':
          if (v.isTheater() || v.root.matches(':hover')) v.centerCamera();
          break;
        case 'o':
        case 'O':
          if (v.isTheater() || v.root.matches(':hover')) v.toggleOrbit();
          break;
        case 'x':
        case 'X':
          if (v.isTheater() || v.root.matches(':hover')) v.toggleExplode();
          break;
        case 'r':
        case 'R':
          if (v.isTheater() || v.root.matches(':hover')) v.reset();
          break;
        default:
          if (event.key >= '1' && event.key <= '8' && (v.isTheater() || v.root.matches(':hover'))) {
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
