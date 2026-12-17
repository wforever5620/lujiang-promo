/**
 * 《潜川·庐江》 Real-Time Hybrid Rendering Engine
 * Layer 1: WebGL2 GLSL Domain-Warped FBM Mist, Water Caustics & Ink-Wash Transition Shader
 * Layer 2: Zero-GC Float32Array (Structure-of-Arrays) Multi-Physics Particle & Guqin String Engine
 */

export class LujiangVisualEngine {
  constructor({ glCanvas, fxCanvas, reducedMotion = false }) {
    this.glCanvas = glCanvas;
    this.fxCanvas = fxCanvas;
    this.ctx = fxCanvas.getContext('2d', { alpha: true });
    this.reducedMotion = reducedMotion;

    this.width = 1280;
    this.height = 720;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);

    // Pointer state (normalized 0..1)
    this.pointer = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5, vx: 0, vy: 0, prevY: 0.5, active: false };

    // Chapter state (0..4)
    this.chapterIndex = 0;
    this.transitionProgress = 0; // 0 = settled, >0 = ink-wash transition pulse
    this.isPlaying = !reducedMotion;
    this.isVisible = true;
    this.rafId = null;

    // Palette per chapter [deepRGB, midRGB, glowRGB, mistDensity, waterRipple]
    this.palettes = [
      // 0: 潜川破晓 · 巢湖与黄陂湖 (Qianchuan Indigo + Dawn Gold)
      {
        deep: [0.043, 0.078, 0.114],
        mid: [0.118, 0.215, 0.286],
        glow: [0.855, 0.612, 0.345],
        mist: 0.52,
        ripple: 0.75
      },
      // 1: 剑火琴心 · 冶父山与周瑜故里 (Iron Ink + Forge Cinnabar Amber)
      {
        deep: [0.055, 0.051, 0.067],
        mid: [0.165, 0.118, 0.125],
        glow: [0.878, 0.384, 0.196],
        mist: 0.58,
        ripple: 0.25
      },
      // 2: 汉汤氤氲 · 汤池温泉 (Pine Jade + Warm Mineral Steam)
      {
        deep: [0.047, 0.114, 0.118],
        mid: [0.133, 0.294, 0.278],
        glow: [0.882, 0.698, 0.486],
        mist: 0.78,
        ripple: 0.62
      },
      // 3: 翠岭春毫 · 十里长冲与白云春毫 (Deep Tea Celadon + Morning Cloud)
      {
        deep: [0.055, 0.118, 0.090],
        mid: [0.184, 0.337, 0.259],
        glow: [0.765, 0.875, 0.725],
        mist: 0.64,
        ripple: 0.20
      },
      // 4: 红窑人间 · 矾山千年矾都与小红头 (Kiln Ochre + Lantern Gold)
      {
        deep: [0.094, 0.051, 0.047],
        mid: [0.267, 0.122, 0.098],
        glow: [0.945, 0.682, 0.349],
        mist: 0.45,
        ripple: 0.30
      }
    ];

    this.curPalette = this._clonePalette(this.palettes[0]);
    this.targetPalette = this.palettes[0];

    // Performance telemetry
    this.stats = {
      fps: 60,
      frameTimeMs: 1.2,
      particles: 0,
      backend: 'Canvas 2D',
      frames: 0,
      lastFpsStamp: performance.now()
    };

    // Guqin interactive strings (for Chapter 1 + interactive mode)
    this.strings = Array.from({ length: 7 }, (_, i) => ({
      yRatio: 0.64 + i * 0.036,
      amp: 0,
      vel: 0,
      freq: 0.18 + i * 0.03,
      pluckX: 0.5
    }));
    this.onStringPluck = null;

    // Egrets flock for Chapter 0 (Huangpihu wetlands)
    this.egrets = Array.from({ length: 7 }, (_, i) => ({
      x: 0.12 + i * 0.042,
      y: 0.26 + Math.abs(i - 3) * 0.018,
      wingPhase: i * 0.7,
      speed: 0.022 + (i % 3) * 0.003
    }));

    this._initWebGL2();
    this._initParticles(this.reducedMotion ? 220 : 1400);
    this.resize();
  }

  _clonePalette(p) {
    return {
      deep: [...p.deep],
      mid: [...p.mid],
      glow: [...p.glow],
      mist: p.mist,
      ripple: p.ripple
    };
  }

  _initWebGL2() {
    const gl = this.glCanvas.getContext('webgl2', {
      alpha: true,
      antialias: false,
      depth: false,
      stencil: false,
      premultipliedAlpha: true,
      powerPreference: 'high-performance'
    });

    if (!gl) {
      this.gl = null;
      this.stats.backend = 'Canvas 2D Fallback';
      return;
    }

    const vsSource = `#version 300 es
      in vec2 a_pos;
      out vec2 v_uv;
      void main() {
        v_uv = a_pos * 0.5 + 0.5;
        gl_Position = vec4(a_pos, 0.0, 1.0);
      }
    `;

    const fsSource = `#version 300 es
      precision highp float;
      in vec2 v_uv;
      out vec4 fragColor;

      uniform float u_time;
      uniform vec2 u_res;
      uniform vec2 u_mouse;
      uniform vec3 u_deep;
      uniform vec3 u_mid;
      uniform vec3 u_glow;
      uniform float u_mist;
      uniform float u_ripple;
      uniform float u_transition;

      // Fast 2D Simplex-inspired hash & gradient noise
      vec2 hash2(vec2 p) {
        p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)));
        return -1.0 + 2.0 * fract(sin(p) * 43758.5453123);
      }

      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(dot(hash2(i + vec2(0.0, 0.0)), f - vec2(0.0, 0.0)),
              dot(hash2(i + vec2(1.0, 0.0)), f - vec2(1.0, 0.0)), u.x),
          mix(dot(hash2(i + vec2(0.0, 1.0)), f - vec2(0.0, 1.0)),
              dot(hash2(i + vec2(1.0, 1.0)), f - vec2(1.0, 1.0)), u.x),
          u.y
        );
      }

      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.5;
        mat2 rot = mat2(0.80, 0.60, -0.60, 0.80);
        for (int i = 0; i < 4; i++) {
          v += a * noise(p);
          p = rot * p * 2.03 + vec2(1.7, 9.2);
          a *= 0.5;
        }
        return v * 0.5 + 0.5;
      }

      void main() {
        vec2 uv = v_uv;
        float aspect = u_res.x / max(u_res.y, 1.0);
        vec2 p = vec2(uv.x * aspect, uv.y);
        vec2 m = vec2(u_mouse.x * aspect, 1.0 - u_mouse.y);

        // Pointer fluid wake displacement
        float distM = length(p - m);
        float mouseWave = exp(-distM * 4.2) * sin(distM * 22.0 - u_time * 4.5) * 0.035;

        // Domain-warped Jianghuai mountain mist (宣纸水墨云烟)
        vec2 q = vec2(
          fbm(p * 1.4 + vec2(u_time * 0.035, u_time * 0.015)),
          fbm(p * 1.4 + vec2(5.2, 1.3) - vec2(u_time * 0.02, -u_time * 0.025))
        );

        vec2 r = vec2(
          fbm(p * 2.1 + 2.4 * q + vec2(1.7, 9.2) + 0.04 * u_time + mouseWave),
          fbm(p * 2.1 + 2.4 * q + vec2(8.3, 2.8) + 0.03 * u_time - mouseWave)
        );

        float cloud = fbm(p * 1.8 + 2.2 * r);

        // Water surface caustics in lower horizon (巢湖/汤池波光)
        float horizonMask = smoothstep(0.56, 0.04, uv.y);
        float caustic = sin((p.x * 16.0 + r.x * 9.0) + u_time * 1.6) *
                        cos((p.y * 28.0 + r.y * 8.0) - u_time * 1.3);
        caustic = pow(max(0.0, caustic * 0.5 + 0.5), 3.0) * horizonMask * u_ripple;

        // Rising thermal mist band
        float mistBand = smoothstep(0.95, 0.15, uv.y) * smoothstep(0.0, 0.42, cloud);
        float mistAlpha = mistBand * u_mist * 0.58;

        // Sun / lantern atmospheric glow near pointer & upper-center clearing
        float lightFocus = exp(-length(p - vec2(mix(0.52 * aspect, m.x, 0.35), 0.62)) * 1.55);

        vec3 col = mix(u_deep, u_mid, clamp(cloud * 1.25, 0.0, 1.0));
        col += u_glow * (lightFocus * 0.34 + caustic * 0.28 + pow(cloud, 3.0) * 0.18);

        // Organic Xuan-paper ink-wash transition veil when switching chapters
        float inkMask = smoothstep(u_transition * 1.45 - 0.35, u_transition * 1.45 + 0.12, cloud * 0.75 + uv.x * 0.25);
        float inkPulse = sin(u_transition * 3.14159265);
        col = mix(col, u_deep * 0.7 + u_glow * 0.12, inkPulse * (1.0 - inkMask) * 0.85);

        // Vignette framing for crisp cinema typography contrast without muddy center scrim
        float vig = smoothstep(1.18, 0.32, length((uv - 0.5) * vec2(1.32, 1.45)));
        float finalAlpha = clamp(mistAlpha + (1.0 - vig) * 0.56 + caustic * 0.22 + inkPulse * 0.48, 0.0, 0.86);

        fragColor = vec4(col * finalAlpha, finalAlpha);
      }
    `;

    const prog = this._createProgram(gl, vsSource, fsSource);
    if (!prog) {
      this.gl = null;
      this.stats.backend = 'Canvas 2D Fallback';
      return;
    }

    this.gl = gl;
    this.program = prog;
    this.stats.backend = 'WebGL2 Shader + SoA Particles';

    const quad = new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]);
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, quad, gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, 'a_pos');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    this.vao = vao;

    this.uniforms = {
      time: gl.getUniformLocation(prog, 'u_time'),
      res: gl.getUniformLocation(prog, 'u_res'),
      mouse: gl.getUniformLocation(prog, 'u_mouse'),
      deep: gl.getUniformLocation(prog, 'u_deep'),
      mid: gl.getUniformLocation(prog, 'u_mid'),
      glow: gl.getUniformLocation(prog, 'u_glow'),
      mist: gl.getUniformLocation(prog, 'u_mist'),
      ripple: gl.getUniformLocation(prog, 'u_ripple'),
      transition: gl.getUniformLocation(prog, 'u_transition')
    };
  }

  _createProgram(gl, vsSrc, fsSrc) {
    const compile = (type, src) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
        gl.deleteShader(s);
        return null;
      }
      return s;
    };
    const vs = compile(gl.VERTEX_SHADER, vsSrc);
    const fs = compile(gl.FRAGMENT_SHADER, fsSrc);
    if (!vs || !fs) return null;
    const p = gl.createProgram();
    gl.attachShader(p, vs);
    gl.attachShader(p, fs);
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return null;
    return p;
  }

  _initParticles(count) {
    this.count = count;
    this.stats.particles = count;
    this.px = new Float32Array(count);
    this.py = new Float32Array(count);
    this.vx = new Float32Array(count);
    this.vy = new Float32Array(count);
    this.psize = new Float32Array(count);
    this.palpha = new Float32Array(count);
    this.pphase = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      this._respawnParticle(i, true);
    }
  }

  _respawnParticle(i, randomScreen = false) {
    const mode = this.chapterIndex;
    this.pphase[i] = Math.random() * Math.PI * 2;

    if (mode === 0) {
      // 巢湖水面波光与低空晨雾微粒（集中于湖面地平线以下，保持破晓云天通透）
      this.px[i] = Math.random();
      this.py[i] = 0.48 + Math.random() * 0.52;
      this.vx[i] = 0.006 + Math.random() * 0.018;
      this.vy[i] = (Math.random() - 0.5) * 0.004;
      this.psize[i] = 0.9 + Math.random() * 2.0;
      this.palpha[i] = 0.16 + Math.random() * 0.42;
    } else if (mode === 1) {
      // 冶父山欧冶子铸剑火星
      this.px[i] = Math.random();
      this.py[i] = randomScreen ? Math.random() : 1.02 + Math.random() * 0.1;
      this.vx[i] = (Math.random() - 0.45) * 0.035;
      this.vy[i] = -(0.045 + Math.random() * 0.11);
      this.psize[i] = 1.1 + Math.random() * 2.6;
      this.palpha[i] = 0.35 + Math.random() * 0.65;
    } else if (mode === 2) {
      // 汤池温泉热气凝珠与氤氲雾团
      this.px[i] = Math.random();
      this.py[i] = randomScreen ? Math.random() : 1.04;
      this.vx[i] = (Math.random() - 0.5) * 0.018;
      this.vy[i] = -(0.018 + Math.random() * 0.045);
      this.psize[i] = i % 5 === 0 ? 7 + Math.random() * 14 : 1.4 + Math.random() * 3.2;
      this.palpha[i] = i % 5 === 0 ? 0.05 + Math.random() * 0.08 : 0.22 + Math.random() * 0.45;
    } else if (mode === 3) {
      // 白云春毫茶山风与竹叶飞舞
      this.px[i] = randomScreen ? Math.random() : -0.05;
      this.py[i] = Math.random();
      this.vx[i] = 0.03 + Math.random() * 0.065;
      this.vy[i] = 0.006 + Math.random() * 0.026;
      this.psize[i] = 2.2 + Math.random() * 4.2;
      this.palpha[i] = 0.28 + Math.random() * 0.52;
    } else {
      // 矾山红窑暖灯与明矾晶芒
      this.px[i] = Math.random();
      this.py[i] = randomScreen ? Math.random() : 1.03;
      this.vx[i] = (Math.random() - 0.5) * 0.022;
      this.vy[i] = -(0.022 + Math.random() * 0.058);
      this.psize[i] = 1.4 + Math.random() * 3.4;
      this.palpha[i] = 0.3 + Math.random() * 0.62;
    }
  }

  setChapter(index) {
    if (index === this.chapterIndex) return;
    this.chapterIndex = Math.max(0, Math.min(this.palettes.length - 1, index));
    this.targetPalette = this.palettes[this.chapterIndex];
    this.transitionProgress = 0.01;

    // Gracefully retarget half of particles immediately for instant tactile feedback
    const step = 2;
    for (let i = 0; i < this.count; i += step) {
      this._respawnParticle(i, true);
    }
  }

  triggerGuqinChord() {
    for (let i = 0; i < this.strings.length; i++) {
      this.strings[i].vel += (i % 2 === 0 ? 1 : -1) * (10 + i * 1.4);
      this.strings[i].pluckX = 0.35 + i * 0.05;
    }
  }

  onPointerMove(normX, normY) {
    this.pointer.vx = normX - this.pointer.tx;
    this.pointer.vy = normY - this.pointer.ty;
    const prevY = this.pointer.ty;
    this.pointer.tx = normX;
    this.pointer.ty = normY;
    this.pointer.active = true;

    // Interactive Guqin pluck detection when sweeping across strings in Chapter 1
    if (this.chapterIndex === 1 && Math.abs(normY - prevY) > 0.003) {
      for (let s = 0; s < this.strings.length; s++) {
        const sy = this.strings[s].yRatio;
        if ((prevY < sy && normY >= sy) || (prevY > sy && normY <= sy)) {
          const impulse = Math.max(-22, Math.min(22, (normY - prevY) * 360));
          this.strings[s].vel += impulse || 12;
          this.strings[s].pluckX = normX;
          if (this.onStringPluck) this.onStringPluck(s, normX);
        }
      }
    }
  }

  resize() {
    const rect = this.fxCanvas.parentElement?.getBoundingClientRect();
    if (!rect || rect.width === 0 || rect.height === 0) return;
    this.width = rect.width;
    this.height = rect.height;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);

    // Render WebGL fluid mist at 0.75x DPR for silky 120fps fill-rate efficiency
    const glScale = this.dpr * 0.75;
    this.glCanvas.width = Math.round(this.width * glScale);
    this.glCanvas.height = Math.round(this.height * glScale);

    this.fxCanvas.width = Math.round(this.width * this.dpr);
    this.fxCanvas.height = Math.round(this.height * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  setPlaying(playing) {
    this.isPlaying = playing;
    if (playing && !this.rafId) {
      this.lastTime = performance.now();
      this._loop(this.lastTime);
    }
  }

  setVisible(visible) {
    this.isVisible = visible;
    if (visible && !this.rafId) {
      this.lastTime = performance.now();
      this._loop(this.lastTime);
    }
  }

  start() {
    this.lastTime = performance.now();
    if (this.reducedMotion) {
      this._renderFrame(0.016, this.lastTime * 0.001);
      return;
    }
    this._loop(this.lastTime);
  }

  stop() {
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  _loop(now) {
    if (!this.isVisible) {
      this.rafId = null;
      return;
    }

    const t0 = performance.now();
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) * 0.001));
    this.lastTime = now;

    if (this.isPlaying) {
      this.simTime = (this.simTime || 0) + dt;
    }

    this._renderFrame(this.isPlaying ? dt : 0, this.simTime || 0);

    // Telemetry sampling
    const frameCost = performance.now() - t0;
    this.stats.frameTimeMs = this.stats.frameTimeMs * 0.9 + frameCost * 0.1;
    this.stats.frames++;
    if (now - this.stats.lastFpsStamp >= 500) {
      this.stats.fps = Math.round((this.stats.frames * 1000) / (now - this.stats.lastFpsStamp));
      this.stats.frames = 0;
      this.stats.lastFpsStamp = now;
    }

    if (this.isPlaying || this.transitionProgress > 0) {
      this.rafId = requestAnimationFrame((ts) => this._loop(ts));
    } else {
      this.rafId = null;
    }
  }

  _lerpPalette(rate) {
    const c = this.curPalette;
    const t = this.targetPalette;
    for (let k = 0; k < 3; k++) {
      c.deep[k] += (t.deep[k] - c.deep[k]) * rate;
      c.mid[k] += (t.mid[k] - c.mid[k]) * rate;
      c.glow[k] += (t.glow[k] - c.glow[k]) * rate;
    }
    c.mist += (t.mist - c.mist) * rate;
    c.ripple += (t.ripple - c.ripple) * rate;
  }

  _renderFrame(dt, elapsed) {
    // Smooth pointer & palette interpolation
    const ease = Math.min(1, (dt || 0.016) * 4.5);
    this.pointer.x += (this.pointer.tx - this.pointer.x) * ease;
    this.pointer.y += (this.pointer.ty - this.pointer.y) * ease;
    this._lerpPalette(Math.min(1, (dt || 0.016) * 2.8));

    if (this.transitionProgress > 0) {
      this.transitionProgress += (dt || 0.016) * 1.15;
      if (this.transitionProgress >= 1) this.transitionProgress = 0;
    }

    // 1. Render WebGL2 Fluid Mist & Caustics
    if (this.gl) {
      const gl = this.gl;
      gl.viewport(0, 0, this.glCanvas.width, this.glCanvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.useProgram(this.program);
      gl.bindVertexArray(this.vao);

      const cp = this.curPalette;
      gl.uniform1f(this.uniforms.time, elapsed);
      gl.uniform2f(this.uniforms.res, this.glCanvas.width, this.glCanvas.height);
      gl.uniform2f(this.uniforms.mouse, this.pointer.x, this.pointer.y);
      gl.uniform3fv(this.uniforms.deep, cp.deep);
      gl.uniform3fv(this.uniforms.mid, cp.mid);
      gl.uniform3fv(this.uniforms.glow, cp.glow);
      gl.uniform1f(this.uniforms.mist, cp.mist);
      gl.uniform1f(this.uniforms.ripple, cp.ripple);
      gl.uniform1f(this.uniforms.transition, this.transitionProgress);

      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }

    // 2. Render Zero-GC SoA Particles & Chapter Signatures
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;
    ctx.clearRect(0, 0, w, h);

    const mode = this.chapterIndex;

    // Chapter 0: Huangpihu migrating egrets silhouette (黄陂湖白鹭翔集)
    if (mode === 0) {
      ctx.save();
      ctx.strokeStyle = 'rgba(242, 236, 224, 0.58)';
      ctx.lineWidth = 1.4;
      for (let b = 0; b < this.egrets.length; b++) {
        const eg = this.egrets[b];
        eg.x += eg.speed * dt;
        if (eg.x > 1.12) eg.x = -0.12;
        const flap = Math.sin(elapsed * 4.8 + eg.wingPhase) * 5.5;
        const bx = eg.x * w;
        const by = (eg.y + Math.sin(elapsed * 0.7 + b) * 0.012) * h;
        ctx.beginPath();
        ctx.moveTo(bx - 9, by - flap);
        ctx.quadraticCurveTo(bx - 3, by - 3, bx, by);
        ctx.quadraticCurveTo(bx + 3, by - 3, bx + 9, by - flap);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Chapter 1: Interactive 7-String Guqin (曲有误，周郎顾 · 抚琴拨弦)
    if (mode === 1) {
      ctx.save();
      for (let s = 0; s < this.strings.length; s++) {
        const st = this.strings[s];
        // Damped spring harmonic oscillation
        const force = -st.amp * 145;
        st.vel = (st.vel + force * dt) * Math.pow(0.06, dt);
        st.amp += st.vel * dt;

        const yBase = st.yRatio * h;
        const energy = Math.min(1, Math.abs(st.amp) / 14);
        ctx.beginPath();
        ctx.strokeStyle = `rgba(244, 198, 132, ${0.16 + energy * 0.62})`;
        ctx.lineWidth = 0.9 + energy * 1.4;
        ctx.moveTo(w * 0.08, yBase);
        ctx.quadraticCurveTo(w * st.pluckX, yBase + st.amp * 1.8, w * 0.92, yBase);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Particle batch update & render
    ctx.save();
    ctx.globalCompositeOperation = mode === 1 || mode === 4 ? 'lighter' : 'source-over';

    const mx = this.pointer.x;
    const my = this.pointer.y;

    for (let i = 0; i < this.count; i++) {
      let x = this.px[i];
      let y = this.py[i];
      const ph = this.pphase[i];

      if (dt > 0) {
        // Gentle curl swirl + pointer breeze repulsion
        const swayX = Math.sin(elapsed * 1.4 + ph + y * 5.0) * 0.012;
        const swayY = Math.cos(elapsed * 1.1 + ph + x * 4.0) * 0.008;

        const dx = x - mx;
        const dy = y - my;
        const d2 = dx * dx + dy * dy;
        let pushX = 0;
        let pushY = 0;
        if (d2 < 0.018 && d2 > 0.00001) {
          const push = (0.018 - d2) * 1.8;
          pushX = (dx / Math.sqrt(d2)) * push;
          pushY = (dy / Math.sqrt(d2)) * push;
        }

        x += (this.vx[i] + swayX) * dt + pushX;
        y += (this.vy[i] + swayY) * dt + pushY;
        this.px[i] = x;
        this.py[i] = y;

        if (x < -0.08 || x > 1.08 || y < -0.08 || y > 1.08) {
          this._respawnParticle(i, false);
          continue;
        }
      }

      const sx = x * w;
      const sy = y * h;
      const sz = this.psize[i];
      const twinkle = 0.65 + 0.35 * Math.sin(elapsed * 2.6 + ph);
      const alpha = this.palpha[i] * twinkle;

      if (mode === 0) {
        ctx.fillStyle = `rgba(245, 214, 166, ${alpha})`;
        ctx.fillRect(sx, sy, sz * 1.4, sz * 0.8);
      } else if (mode === 1) {
        ctx.fillStyle = i % 3 === 0
          ? `rgba(255, 212, 130, ${alpha})`
          : `rgba(238, 102, 52, ${alpha})`;
        ctx.beginPath();
        ctx.arc(sx, sy, sz, 0, Math.PI * 2);
        ctx.fill();
      } else if (mode === 2) {
        ctx.fillStyle = sz > 6
          ? `rgba(232, 244, 240, ${alpha})`
          : `rgba(225, 238, 232, ${alpha * 0.85})`;
        ctx.beginPath();
        ctx.arc(sx, sy, sz, 0, Math.PI * 2);
        ctx.fill();
      } else if (mode === 3) {
        // Tea bud / bamboo leaf rotated ellipse
        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate(ph + elapsed * 0.9);
        ctx.fillStyle = i % 4 === 0
          ? `rgba(235, 245, 226, ${alpha * 0.8})`
          : `rgba(154, 208, 148, ${alpha})`;
        ctx.beginPath();
        ctx.ellipse(0, 0, sz * 1.35, sz * 0.52, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else {
        // Alum crystal diamond & warm lantern ember
        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate(Math.PI * 0.25 + ph * 0.2);
        ctx.fillStyle = i % 4 === 0
          ? `rgba(248, 235, 220, ${alpha * 0.85})`
          : `rgba(244, 168, 78, ${alpha})`;
        ctx.fillRect(-sz * 0.7, -sz * 0.7, sz * 1.4, sz * 1.4);
        ctx.restore();
      }
    }
    ctx.restore();
  }
}
