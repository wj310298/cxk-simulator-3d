/* ===========================================================
   全民制作人：两年半模拟器 3D — 零依赖 WebGL1 3D 渲染引擎
   Includes: M4 math, Blinn-Phong + dual dynamic spotlights +
   rim light shader, procedural meshes & canvas textures.
   =========================================================== */
window.CXK_GL3D = (function () {
  /* ---------- Column-major 4x4 Matrix Math ---------- */
  const M4 = {
    identity() {
      return new Float32Array([
        1, 0, 0, 0,
        0, 1, 0, 0,
        0, 0, 1, 0,
        0, 0, 0, 1
      ]);
    },
    mul(a, b) {
      const out = new Float32Array(16);
      for (let c = 0; c < 4; c++) {
        for (let r = 0; r < 4; r++) {
          out[c * 4 + r] =
            a[0 * 4 + r] * b[c * 4 + 0] +
            a[1 * 4 + r] * b[c * 4 + 1] +
            a[2 * 4 + r] * b[c * 4 + 2] +
            a[3 * 4 + r] * b[c * 4 + 3];
        }
      }
      return out;
    },
    perspective(fovRad, aspect, near, far) {
      const f = 1.0 / Math.tan(fovRad * 0.5);
      const nf = 1 / (near - far);
      return new Float32Array([
        f / aspect, 0, 0, 0,
        0, f, 0, 0,
        0, 0, (far + near) * nf, -1,
        0, 0, 2 * far * near * nf, 0
      ]);
    },
    lookAt(eye, target, up = [0, 1, 0]) {
      let zx = eye[0] - target[0];
      let zy = eye[1] - target[1];
      let zz = eye[2] - target[2];
      let zl = Math.hypot(zx, zy, zz) || 1;
      zx /= zl; zy /= zl; zz /= zl;

      let xx = up[1] * zz - up[2] * zy;
      let xy = up[2] * zx - up[0] * zz;
      let xz = up[0] * zy - up[1] * zx;
      let xl = Math.hypot(xx, xy, xz) || 1;
      xx /= xl; xy /= xl; xz /= xl;

      const yx = zy * xz - zz * xy;
      const yy = zz * xx - zx * xz;
      const yz = zx * xy - zy * xx;

      return new Float32Array([
        xx, yx, zx, 0,
        xy, yy, zy, 0,
        xz, yz, zz, 0,
        -(xx * eye[0] + xy * eye[1] + xz * eye[2]),
        -(yx * eye[0] + yy * eye[1] + yz * eye[2]),
        -(zx * eye[0] + zy * eye[1] + zz * eye[2]),
        1
      ]);
    },
    translate(m, x, y, z) {
      const t = M4.identity();
      t[12] = x; t[13] = y; t[14] = z;
      return M4.mul(m, t);
    },
    scale(m, x, y, z) {
      const s = M4.identity();
      s[0] = x; s[5] = y; s[10] = z;
      return M4.mul(m, s);
    },
    rotateX(m, rad) {
      const c = Math.cos(rad), s = Math.sin(rad);
      const r = new Float32Array([1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]);
      return M4.mul(m, r);
    },
    rotateY(m, rad) {
      const c = Math.cos(rad), s = Math.sin(rad);
      const r = new Float32Array([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]);
      return M4.mul(m, r);
    },
    rotateZ(m, rad) {
      const c = Math.cos(rad), s = Math.sin(rad);
      const r = new Float32Array([c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
      return M4.mul(m, r);
    },
    normalMat3(m) {
      const a00 = m[0], a01 = m[1], a02 = m[2];
      const a10 = m[4], a11 = m[5], a12 = m[6];
      const a20 = m[8], a21 = m[9], a22 = m[10];
      const b01 = a22 * a11 - a12 * a21;
      const b11 = -a22 * a10 + a12 * a20;
      const b21 = a21 * a10 - a11 * a20;
      const det = a00 * b01 + a01 * b11 + a02 * b21 || 1;
      const inv = 1 / det;
      return new Float32Array([
        b01 * inv,
        (-a22 * a01 + a02 * a21) * inv,
        (a12 * a01 - a02 * a11) * inv,
        b11 * inv,
        (a22 * a00 - a02 * a20) * inv,
        (-a12 * a00 + a02 * a10) * inv,
        b21 * inv,
        (-a21 * a00 + a01 * a20) * inv,
        (a11 * a00 - a01 * a10) * inv
      ]);
    }
  };

  /* ---------- Color Helpers ---------- */
  function hexToRgb(hex) {
    if (Array.isArray(hex)) return hex;
    const h = hex.replace('#', '');
    const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16);
    return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
  }

  /* ---------- Procedural Geometry Builders ---------- */
  function makeMesh(gl, pos, norm, uv, idx) {
    const pBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, pBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(pos), gl.STATIC_DRAW);

    const nBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, nBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(norm), gl.STATIC_DRAW);

    const tBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, tBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(uv), gl.STATIC_DRAW);

    const iBuf = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, iBuf);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);

    return { pBuf, nBuf, tBuf, iBuf, count: idx.length };
  }

  function buildBox(gl) {
    const faces = [
      // +Z
      { n: [0, 0, 1], v: [[-0.5, -0.5, 0.5], [0.5, -0.5, 0.5], [0.5, 0.5, 0.5], [-0.5, 0.5, 0.5]] },
      // -Z
      { n: [0, 0, -1], v: [[0.5, -0.5, -0.5], [-0.5, -0.5, -0.5], [-0.5, 0.5, -0.5], [0.5, 0.5, -0.5]] },
      // +X
      { n: [1, 0, 0], v: [[0.5, -0.5, 0.5], [0.5, -0.5, -0.5], [0.5, 0.5, -0.5], [0.5, 0.5, 0.5]] },
      // -X
      { n: [-1, 0, 0], v: [[-0.5, -0.5, -0.5], [-0.5, -0.5, 0.5], [-0.5, 0.5, 0.5], [-0.5, 0.5, -0.5]] },
      // +Y
      { n: [0, 1, 0], v: [[-0.5, 0.5, 0.5], [0.5, 0.5, 0.5], [0.5, 0.5, -0.5], [-0.5, 0.5, -0.5]] },
      // -Y
      { n: [0, -1, 0], v: [[-0.5, -0.5, -0.5], [0.5, -0.5, -0.5], [0.5, -0.5, 0.5], [-0.5, -0.5, 0.5]] }
    ];
    const pos = [], norm = [], uv = [], idx = [];
    faces.forEach((f, fi) => {
      const base = fi * 4;
      f.v.forEach((p, vi) => {
        pos.push(p[0], p[1], p[2]);
        norm.push(f.n[0], f.n[1], f.n[2]);
        uv.push(vi === 1 || vi === 2 ? 1 : 0, vi >= 2 ? 0 : 1);
      });
      idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
    });
    return makeMesh(gl, pos, norm, uv, idx);
  }

  function buildSphere(gl, segs = 20, rings = 14) {
    const pos = [], norm = [], uv = [], idx = [];
    for (let y = 0; y <= rings; y++) {
      const v = y / rings;
      const phi = v * Math.PI;
      for (let x = 0; x <= segs; x++) {
        const u = x / segs;
        const theta = u * Math.PI * 2;
        const nx = Math.sin(phi) * Math.cos(theta);
        const ny = Math.cos(phi);
        const nz = Math.sin(phi) * Math.sin(theta);
        pos.push(nx * 0.5, ny * 0.5, nz * 0.5);
        norm.push(nx, ny, nz);
        uv.push(u, v);
      }
    }
    const stride = segs + 1;
    for (let y = 0; y < rings; y++) {
      for (let x = 0; x < segs; x++) {
        const a = y * stride + x;
        const b = a + stride;
        idx.push(a, b, a + 1, b, b + 1, a + 1);
      }
    }
    return makeMesh(gl, pos, norm, uv, idx);
  }

  function buildCylinder(gl, rTop = 0.5, rBot = 0.5, segs = 18, caps = true) {
    const pos = [], norm = [], uv = [], idx = [];
    const slope = rBot - rTop;
    for (let i = 0; i <= segs; i++) {
      const u = i / segs;
      const th = u * Math.PI * 2;
      const c = Math.cos(th), s = Math.sin(th);
      const nl = Math.hypot(c, slope, s) || 1;
      // top
      pos.push(c * rTop, 0.5, s * rTop);
      norm.push(c / nl, slope / nl, s / nl);
      uv.push(u, 0);
      // bot
      pos.push(c * rBot, -0.5, s * rBot);
      norm.push(c / nl, slope / nl, s / nl);
      uv.push(u, 1);
    }
    for (let i = 0; i < segs; i++) {
      const a = i * 2;
      idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
    if (caps && rTop > 0.001) {
      const tc = pos.length / 3;
      pos.push(0, 0.5, 0); norm.push(0, 1, 0); uv.push(0.5, 0.5);
      for (let i = 0; i <= segs; i++) {
        const th = (i / segs) * Math.PI * 2;
        pos.push(Math.cos(th) * rTop, 0.5, Math.sin(th) * rTop);
        norm.push(0, 1, 0);
        uv.push(0.5 + Math.cos(th) * 0.5, 0.5 + Math.sin(th) * 0.5);
      }
      for (let i = 1; i <= segs; i++) idx.push(tc, tc + i, tc + i + 1);
    }
    if (caps && rBot > 0.001) {
      const bc = pos.length / 3;
      pos.push(0, -0.5, 0); norm.push(0, -1, 0); uv.push(0.5, 0.5);
      for (let i = 0; i <= segs; i++) {
        const th = (i / segs) * Math.PI * 2;
        pos.push(Math.cos(th) * rBot, -0.5, Math.sin(th) * rBot);
        norm.push(0, -1, 0);
        uv.push(0.5 + Math.cos(th) * 0.5, 0.5 + Math.sin(th) * 0.5);
      }
      for (let i = 1; i <= segs; i++) idx.push(bc, bc + i + 1, bc + i);
    }
    return makeMesh(gl, pos, norm, uv, idx);
  }

  function buildTorus(gl, R = 0.42, r = 0.08, major = 28, minor = 12) {
    const pos = [], norm = [], uv = [], idx = [];
    for (let i = 0; i <= major; i++) {
      const u = i / major;
      const th = u * Math.PI * 2;
      const ct = Math.cos(th), st = Math.sin(th);
      for (let j = 0; j <= minor; j++) {
        const v = j / minor;
        const ph = v * Math.PI * 2;
        const cp = Math.cos(ph), sp = Math.sin(ph);
        const cx = (R + r * cp) * ct;
        const cy = r * sp;
        const cz = (R + r * cp) * st;
        pos.push(cx, cy, cz);
        norm.push(cp * ct, sp, cp * st);
        uv.push(u, v);
      }
    }
    const stride = minor + 1;
    for (let i = 0; i < major; i++) {
      for (let j = 0; j < minor; j++) {
        const a = i * stride + j;
        const b = a + stride;
        idx.push(a, b, a + 1, b, b + 1, a + 1);
      }
    }
    return makeMesh(gl, pos, norm, uv, idx);
  }

  function buildRoundedBox(gl, segs = 16, rings = 12, power = 4.4) {
    // Superellipsoid: pillowy beveled rounded-box with smooth normals!
    const pos = [], norm = [], uv = [], idx = [];
    const exp = 2 / power;
    function sPow(v, p) {
      return Math.sign(v) * Math.pow(Math.abs(v), p);
    }
    for (let y = 0; y <= rings; y++) {
      const v = y / rings;
      const phi = (v - 0.5) * Math.PI; // -pi/2 .. pi/2
      const cp = Math.cos(phi), sp = Math.sin(phi);
      for (let x = 0; x <= segs; x++) {
        const u = x / segs;
        const th = u * Math.PI * 2;
        const ct = Math.cos(th), st = Math.sin(th);
        const px = 0.5 * sPow(cp, exp) * sPow(ct, exp);
        const py = 0.5 * sPow(sp, exp);
        const pz = 0.5 * sPow(cp, exp) * sPow(st, exp);
        // Smooth outward normal approximation on superellipsoid
        const np = 2 - exp;
        let nx = sPow(cp, np) * sPow(ct, np);
        let ny = sPow(sp, np);
        let nz = sPow(cp, np) * sPow(st, np);
        const nl = Math.hypot(nx, ny, nz) || 1;
        pos.push(px, py, pz);
        norm.push(nx / nl, ny / nl, nz / nl);
        uv.push(u, v);
      }
    }
    const stride = segs + 1;
    for (let y = 0; y < rings; y++) {
      for (let x = 0; x < segs; x++) {
        const a = y * stride + x;
        const b = a + stride;
        idx.push(a, a + 1, b, b, a + 1, b + 1);
      }
    }
    return makeMesh(gl, pos, norm, uv, idx);
  }

  function buildCapsule(gl, segs = 16, halfRings = 5, cylH = 0.52, r = 0.24) {
    const pos = [], norm = [], uv = [], idx = [];
    const totalRings = halfRings * 2 + 1;
    for (let i = 0; i <= totalRings; i++) {
      let yOff, rad, ny, nr;
      if (i <= halfRings) {
        const f = i / halfRings; // 0 (top pole) -> 1 (top equator)
        const ang = (f * Math.PI) / 2;
        yOff = cylH * 0.5 + Math.cos(ang) * r;
        rad = Math.sin(ang) * r;
        ny = Math.cos(ang);
        nr = Math.sin(ang);
      } else {
        const f = (i - halfRings - 1) / halfRings; // 0 (bot equator) -> 1 (bot pole)
        const ang = Math.PI / 2 + (f * Math.PI) / 2;
        yOff = -cylH * 0.5 + Math.cos(ang) * r;
        rad = Math.sin(ang) * r;
        ny = Math.cos(ang);
        nr = Math.sin(ang);
      }
      for (let j = 0; j <= segs; j++) {
        const u = j / segs;
        const th = u * Math.PI * 2;
        const ct = Math.cos(th), st = Math.sin(th);
        pos.push(ct * rad, yOff, st * rad);
        norm.push(ct * nr, ny, st * nr);
        uv.push(u, i / totalRings);
      }
    }
    const stride = segs + 1;
    for (let i = 0; i < totalRings; i++) {
      for (let j = 0; j < segs; j++) {
        const a = i * stride + j;
        const b = a + stride;
        idx.push(a, b, a + 1, b, b + 1, a + 1);
      }
    }
    return makeMesh(gl, pos, norm, uv, idx);
  }

  function buildStar(gl, outer = 0.5, inner = 0.22, depth = 0.14) {
    const pos = [], norm = [], uv = [], idx = [];
    const pts = [];
    for (let i = 0; i < 10; i++) {
      const a = Math.PI / 2 + (i * Math.PI) / 5;
      const rr = i % 2 === 0 ? outer : inner;
      pts.push([Math.cos(a) * rr, Math.sin(a) * rr]);
    }
    // Front apex (0) & back apex (1)
    pos.push(0, 0, depth); norm.push(0, 0, 1); uv.push(0.5, 0.5);
    pos.push(0, 0, -depth); norm.push(0, 0, -1); uv.push(0.5, 0.5);
    for (let i = 0; i < 10; i++) {
      const [x, y] = pts[i];
      pos.push(x, y, 0);
      const l = Math.hypot(x, y) || 1;
      norm.push(x / l, y / l, 0.25);
      uv.push(0.5 + x, 0.5 + y);
    }
    for (let i = 0; i < 10; i++) {
      const cur = 2 + i;
      const nxt = 2 + ((i + 1) % 10);
      idx.push(0, cur, nxt);
      idx.push(1, nxt, cur);
    }
    return makeMesh(gl, pos, norm, uv, idx);
  }

  function buildPlane(gl) {
    const pos = [-0.5, 0, 0.5, 0.5, 0, 0.5, 0.5, 0, -0.5, -0.5, 0, -0.5];
    const norm = [0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0];
    const uv = [0, 1, 1, 1, 1, 0, 0, 0];
    const idx = [0, 1, 2, 0, 2, 3];
    return makeMesh(gl, pos, norm, uv, idx);
  }

  /* ---------- Procedural Canvas Textures ---------- */
  function uploadCanvasTexture(gl, c, repeat = false) {
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE);
    gl.generateMipmap(gl.TEXTURE_2D);
    return tex;
  }

  function makeBallTexture(gl, neon = false) {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 128;
    const g = c.getContext('2d');
    if (neon) {
      const gr = g.createLinearGradient(0, 0, 256, 128);
      gr.addColorStop(0, '#4cf3ff');
      gr.addColorStop(0.5, '#9b72ff');
      gr.addColorStop(1, '#ff4d7d');
      g.fillStyle = gr;
    } else {
      g.fillStyle = '#e86618';
    }
    g.fillRect(0, 0, 256, 128);
    // Subtle pebble grain
    g.fillStyle = neon ? 'rgba(255,255,255,0.12)' : 'rgba(80,25,0,0.16)';
    for (let i = 0; i < 600; i++) {
      g.fillRect(Math.random() * 256, Math.random() * 128, 2, 2);
    }
    // Seams
    g.strokeStyle = neon ? '#ffffff' : '#2a1205';
    g.lineWidth = 5;
    g.beginPath();
    g.moveTo(0, 64); g.lineTo(256, 64);
    g.moveTo(64, 0); g.lineTo(64, 128);
    g.moveTo(192, 0); g.lineTo(192, 128);
    g.stroke();
    g.lineWidth = 4;
    g.beginPath();
    g.arc(128, 64, 34, 0, Math.PI * 2);
    g.stroke();
    return uploadCanvasTexture(gl, c, false);
  }

  function makeStageFloorTexture(gl) {
    const c = document.createElement('canvas');
    c.width = 512; c.height = 512;
    const g = c.getContext('2d');
    g.fillStyle = '#141736';
    g.fillRect(0, 0, 512, 512);
    // Tile grid
    g.strokeStyle = 'rgba(45, 226, 230, 0.25)';
    g.lineWidth = 2;
    for (let i = 0; i <= 512; i += 64) {
      g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 512); g.stroke();
      g.beginPath(); g.moveTo(0, i); g.lineTo(512, i); g.stroke();
    }
    // Center glowing rings
    const rad = g.createRadialGradient(256, 256, 20, 256, 256, 250);
    rad.addColorStop(0, 'rgba(255, 209, 102, 0.22)');
    rad.addColorStop(0.55, 'rgba(155, 114, 255, 0.14)');
    rad.addColorStop(1, 'rgba(14, 17, 42, 0)');
    g.fillStyle = rad;
    g.fillRect(0, 0, 512, 512);
    g.strokeStyle = 'rgba(255, 209, 102, 0.55)';
    g.lineWidth = 6;
    g.beginPath(); g.arc(256, 256, 130, 0, Math.PI * 2); g.stroke();
    g.strokeStyle = 'rgba(255, 77, 125, 0.45)';
    g.lineWidth = 4;
    g.beginPath(); g.arc(256, 256, 195, 0, Math.PI * 2); g.stroke();
    return uploadCanvasTexture(gl, c, false);
  }

  function makeCourtTexture(gl) {
    const c = document.createElement('canvas');
    c.width = 512; c.height = 512;
    const g = c.getContext('2d');
    // Warm maple hardwood planks
    for (let y = 0; y < 512; y += 16) {
      g.fillStyle = y % 32 === 0 ? '#a96231' : '#985528';
      g.fillRect(0, y, 512, 15);
      g.fillStyle = 'rgba(40, 15, 0, 0.22)';
      g.fillRect(0, y + 15, 512, 1);
    }
    // Paint lane
    g.fillStyle = 'rgba(28, 36, 82, 0.72)';
    g.fillRect(186, 0, 140, 210);
    // White court lines
    g.strokeStyle = 'rgba(255, 245, 224, 0.85)';
    g.lineWidth = 5;
    g.strokeRect(186, 2, 140, 208);
    g.beginPath(); g.arc(256, 210, 56, 0, Math.PI * 2); g.stroke();
    g.beginPath(); g.arc(256, 95, 210, 0.12 * Math.PI, 0.88 * Math.PI); g.stroke();
    g.strokeStyle = 'rgba(255, 209, 102, 0.75)';
    g.strokeRect(10, 10, 492, 492);
    return uploadCanvasTexture(gl, c, false);
  }

  /* ---------- Shader Compilation ---------- */
  const VS = `
    attribute vec3 aPos;
    attribute vec3 aNorm;
    attribute vec2 aUV;

    uniform mat4 uProj;
    uniform mat4 uView;
    uniform mat4 uModel;
    uniform mat3 uNormalMat;

    varying vec3 vWorldPos;
    varying vec3 vNorm;
    varying vec2 vUV;

    void main() {
      vec4 wp = uModel * vec4(aPos, 1.0);
      vWorldPos = wp.xyz;
      vNorm = normalize(uNormalMat * aNorm);
      vUV = aUV;
      gl_Position = uProj * uView * wp;
    }
  `;

  const FS = `
    precision mediump float;

    varying vec3 vWorldPos;
    varying vec3 vNorm;
    varying vec2 vUV;

    uniform vec3 uCamPos;
    uniform vec3 uColor;
    uniform vec3 uEmissive;
    uniform float uAlpha;
    uniform float uShininess;
    uniform float uUnlit;

    uniform sampler2D uTex;
    uniform float uUseTex;

    uniform vec3 uLight1Pos;
    uniform vec3 uLight1Col;
    uniform vec3 uLight2Pos;
    uniform vec3 uLight2Col;

    void main() {
      vec3 base = uColor;
      if (uUseTex > 0.5) {
        vec4 t = texture2D(uTex, vUV);
        base *= t.rgb;
      }

      if (uUnlit > 0.5) {
        gl_FragColor = vec4(base + uEmissive, uAlpha);
        return;
      }

      vec3 N = normalize(vNorm);
      vec3 V = normalize(uCamPos - vWorldPos);

      // Hemisphere ambient fill
      float hemi = N.y * 0.5 + 0.5;
      vec3 ambient = mix(vec3(0.14, 0.12, 0.25), vec3(0.46, 0.48, 0.65), hemi) * base;

      // Key warm directional light
      vec3 keyDir = normalize(vec3(0.35, 0.85, 0.72));
      float keyDiff = max(dot(N, keyDir), 0.0);
      vec3 keyH = normalize(keyDir + V);
      float keySpec = pow(max(dot(N, keyH), 0.0), uShininess) * 0.42;
      vec3 keyCol = vec3(1.0, 0.96, 0.90) * (keyDiff * 0.78 * base + keySpec);

      // Dynamic colored stage spotlight 1
      vec3 L1 = uLight1Pos - vWorldPos;
      float d1 = length(L1);
      L1 /= max(d1, 0.001);
      float att1 = 1.0 / (1.0 + 0.055 * d1 * d1);
      float diff1 = max(dot(N, L1), 0.0);
      float spec1 = pow(max(dot(N, normalize(L1 + V)), 0.0), uShininess) * 0.45;
      vec3 spot1 = uLight1Col * att1 * (diff1 * 1.15 * base + spec1);

      // Dynamic colored stage spotlight 2
      vec3 L2 = uLight2Pos - vWorldPos;
      float d2 = length(L2);
      L2 /= max(d2, 0.001);
      float att2 = 1.0 / (1.0 + 0.055 * d2 * d2);
      float diff2 = max(dot(N, L2), 0.0);
      float spec2 = pow(max(dot(N, normalize(L2 + V)), 0.0), uShininess) * 0.45;
      vec3 spot2 = uLight2Col * att2 * (diff2 * 1.15 * base + spec2);

      // Soft neon Fresnel rim light for crisp 3D idol silhouette
      float rim = pow(1.0 - max(dot(N, V), 0.0), 3.0) * 0.28;
      vec3 rimCol = mix(uLight1Col, uLight2Col, 0.5) * rim;

      vec3 col = ambient + keyCol + spot1 + spot2 + rimCol + uEmissive;
      gl_FragColor = vec4(col, uAlpha);
    }
  `;

  function compile(gl, type, src) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
      console.error('Shader error:', gl.getShaderInfoLog(s));
    }
    return s;
  }

  function createRenderer(canvas) {
    const gl = canvas.getContext('webgl', { antialias: true, alpha: true, preserveDrawingBuffer: false });
    if (!gl) return null;

    const prog = gl.createProgram();
    gl.attachShader(prog, compile(gl, gl.VERTEX_SHADER, VS));
    gl.attachShader(prog, compile(gl, gl.FRAGMENT_SHADER, FS));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      console.error('Program link error:', gl.getProgramInfoLog(prog));
      return null;
    }
    gl.useProgram(prog);

    const loc = {
      aPos: gl.getAttribLocation(prog, 'aPos'),
      aNorm: gl.getAttribLocation(prog, 'aNorm'),
      aUV: gl.getAttribLocation(prog, 'aUV'),
      uProj: gl.getUniformLocation(prog, 'uProj'),
      uView: gl.getUniformLocation(prog, 'uView'),
      uModel: gl.getUniformLocation(prog, 'uModel'),
      uNormalMat: gl.getUniformLocation(prog, 'uNormalMat'),
      uCamPos: gl.getUniformLocation(prog, 'uCamPos'),
      uColor: gl.getUniformLocation(prog, 'uColor'),
      uEmissive: gl.getUniformLocation(prog, 'uEmissive'),
      uAlpha: gl.getUniformLocation(prog, 'uAlpha'),
      uShininess: gl.getUniformLocation(prog, 'uShininess'),
      uUnlit: gl.getUniformLocation(prog, 'uUnlit'),
      uTex: gl.getUniformLocation(prog, 'uTex'),
      uUseTex: gl.getUniformLocation(prog, 'uUseTex'),
      uLight1Pos: gl.getUniformLocation(prog, 'uLight1Pos'),
      uLight1Col: gl.getUniformLocation(prog, 'uLight1Col'),
      uLight2Pos: gl.getUniformLocation(prog, 'uLight2Pos'),
      uLight2Col: gl.getUniformLocation(prog, 'uLight2Col')
    };

    const meshes = {
      box: buildBox(gl),
      roundedBox: buildRoundedBox(gl, 18, 12, 4.6),
      capsule: buildCapsule(gl, 16, 5, 0.52, 0.24),
      star: buildStar(gl, 0.5, 0.22, 0.16),
      sphere: buildSphere(gl, 24, 18),
      cylinder: buildCylinder(gl, 0.5, 0.5, 22, true),
      cone: buildCylinder(gl, 0.001, 0.5, 20, true),
      openCone: buildCylinder(gl, 0.06, 0.5, 20, false),
      openCyl: buildCylinder(gl, 0.5, 0.5, 18, false),
      torus: buildTorus(gl, 0.44, 0.06, 30, 12),
      ringThin: buildTorus(gl, 0.48, 0.018, 42, 8),
      plane: buildPlane(gl)
    };

    const textures = {
      ballClassic: makeBallTexture(gl, false),
      ballNeon: makeBallTexture(gl, true),
      stageFloor: makeStageFloorTexture(gl),
      court: makeCourtTexture(gl)
    };

    const state = {
      proj: M4.identity(),
      view: M4.identity(),
      camPos: [0, 2.2, 6.2],
      queueAlpha: [],
      light1Pos: [-3.5, 4.5, 2.2],
      light1Col: hexToRgb('#ff4d7d'),
      light2Pos: [3.5, 4.5, 2.2],
      light2Col: hexToRgb('#2de2e6')
    };

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cw = canvas.clientWidth || canvas.width || 640;
      const ch = canvas.clientHeight || canvas.height || 400;
      const tw = Math.max(1, Math.round(cw * dpr));
      const th = Math.max(1, Math.round(ch * dpr));
      if (canvas.width !== tw || canvas.height !== th) {
        canvas.width = tw;
        canvas.height = th;
      }
      gl.viewport(0, 0, canvas.width, canvas.height);
      return canvas.width / canvas.height;
    }

    function begin(clearHex, eye, target, fovDeg = 42, lights = null) {
      const aspect = resize();
      const bg = hexToRgb(clearHex || '#0b0e20');
      gl.clearColor(bg[0], bg[1], bg[2], 1.0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.DEPTH_TEST);
      gl.depthMask(true);
      gl.disable(gl.BLEND);
      gl.disable(gl.CULL_FACE);

      gl.useProgram(prog);
      state.camPos = eye;
      state.proj = M4.perspective((fovDeg * Math.PI) / 180, aspect, 0.1, 80);
      state.view = M4.lookAt(eye, target, [0, 1, 0]);
      state.queueAlpha = [];

      if (lights) {
        state.light1Pos = lights.p1 || state.light1Pos;
        state.light1Col = hexToRgb(lights.c1 || '#ff4d7d');
        state.light2Pos = lights.p2 || state.light2Pos;
        state.light2Col = hexToRgb(lights.c2 || '#2de2e6');
      }

      gl.uniformMatrix4fv(loc.uProj, false, state.proj);
      gl.uniformMatrix4fv(loc.uView, false, state.view);
      gl.uniform3fv(loc.uCamPos, state.camPos);
      gl.uniform3fv(loc.uLight1Pos, state.light1Pos);
      gl.uniform3fv(loc.uLight1Col, state.light1Col);
      gl.uniform3fv(loc.uLight2Pos, state.light2Pos);
      gl.uniform3fv(loc.uLight2Col, state.light2Col);
      gl.uniform1i(loc.uTex, 0);
    }

    function drawNow(meshKey, model, opts) {
      const mesh = meshes[meshKey];
      if (!mesh) return;
      const col = hexToRgb(opts.color || '#ffffff');
      const emi = hexToRgb(opts.emissive || '#000000');

      gl.bindBuffer(gl.ARRAY_BUFFER, mesh.pBuf);
      gl.enableVertexAttribArray(loc.aPos);
      gl.vertexAttribPointer(loc.aPos, 3, gl.FLOAT, false, 0, 0);

      gl.bindBuffer(gl.ARRAY_BUFFER, mesh.nBuf);
      gl.enableVertexAttribArray(loc.aNorm);
      gl.vertexAttribPointer(loc.aNorm, 3, gl.FLOAT, false, 0, 0);

      gl.bindBuffer(gl.ARRAY_BUFFER, mesh.tBuf);
      gl.enableVertexAttribArray(loc.aUV);
      gl.vertexAttribPointer(loc.aUV, 2, gl.FLOAT, false, 0, 0);

      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, mesh.iBuf);

      gl.uniformMatrix4fv(loc.uModel, false, model);
      gl.uniformMatrix3fv(loc.uNormalMat, false, M4.normalMat3(model));
      gl.uniform3fv(loc.uColor, col);
      gl.uniform3fv(loc.uEmissive, emi);
      gl.uniform1f(loc.uAlpha, opts.alpha !== undefined ? opts.alpha : 1.0);
      gl.uniform1f(loc.uShininess, opts.shininess || 28.0);
      gl.uniform1f(loc.uUnlit, opts.unlit ? 1.0 : 0.0);

      if (opts.tex && textures[opts.tex]) {
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, textures[opts.tex]);
        gl.uniform1f(loc.uUseTex, 1.0);
      } else {
        gl.uniform1f(loc.uUseTex, 0.0);
      }

      gl.drawElements(gl.TRIANGLES, mesh.count, gl.UNSIGNED_SHORT, 0);
    }

    function draw(meshKey, model, opts = {}) {
      if (opts.alpha !== undefined && opts.alpha < 0.999) {
        state.queueAlpha.push({ meshKey, model, opts });
        return;
      }
      drawNow(meshKey, model, opts);
    }

    function end() {
      if (state.queueAlpha.length > 0) {
        gl.enable(gl.BLEND);
        gl.depthMask(false);
        // Draw standard alpha objects first, additive glow objects second
        state.queueAlpha.forEach((item) => {
          if (item.opts.additive) {
            gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
          } else {
            gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
          }
          drawNow(item.meshKey, item.model, item.opts);
        });
        gl.depthMask(true);
        gl.disable(gl.BLEND);
      }
    }

    return { gl, M4, begin, draw, end, resize, textures };
  }

  return { createRenderer, M4, hexToRgb };
})();
