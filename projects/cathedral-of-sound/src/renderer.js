'use strict';
function cameraAxes({ pitch: a, yaw: b }) {
  // World to right, up, forward. Column-major.
  return [
    cos(b),
    -sin(a) * sin(b),
    cos(a) * sin(b),
    0,
    cos(a),
    sin(a),
    sin(b),
    sin(a) * cos(b),
    -cos(a) * cos(b),
  ];
}
class Sanctuary {
  constructor(canvas) {
    const gl = (this.gl = canvas.getContext('webgl2', {
      antialias: false,
      alpha: false,
      depth: false,
      preserveDrawingBuffer: false,
    }));
    if (!gl) throw Error('WebGL 2 is unavailable. Enable hardware acceleration and reload.');
    this.canvas = canvas;
    this.maxSamples = Math.min(4, gl.getParameter(gl.MAX_SAMPLES));
    this.geometries = new Map();
    this.programs = [
      this.link(strandVS, strandFS),
      this.link(screenVS, downFS),
      this.link(screenVS, finishFS),
      this.link(screenVS, resolveFS),
    ];
    this.textures = [];
    this.empty = gl.createVertexArray();
    const rng = randomSource(22978);
    this.noise = this.texture(
      256,
      256,
      Uint8Array.from({ length: 256 * 256 * 4 }, () => rng() * 256),
    );
    this.quality = 'Balanced';
    this.adaptive = 1;
    this.upload(0, packedArchitecture(0));
  }
  link(vs, fs) {
    const gl = this.gl,
      p = gl.createProgram();
    for (const [type, src] of [
      [gl.VERTEX_SHADER, vs],
      [gl.FRAGMENT_SHADER, fs],
    ]) {
      const sh = gl.createShader(type);
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(sh));
      gl.attachShader(p, sh);
      gl.deleteShader(sh);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p));
    const u = {};
    for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) {
      const name = gl.getActiveUniform(p, i).name;
      u[name.split('[')[0]] = gl.getUniformLocation(p, name);
    }
    return { p, u };
  }
  upload(id, { vertices, indices }) {
    const gl = this.gl;
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);
    let offset = 0;
    for (const [i, size] of [3, 3, 2, 4].entries()) {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, size, gl.FLOAT, false, 48, offset);
      offset += size * 4;
    }
    const ib = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
    const counts = indices.map((a) => a.length);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, counts.reduce((a, b) => a + b, 0) * 4, gl.STATIC_DRAW);
    offset = 0;
    for (let a of indices) {
      gl.bufferSubData(gl.ELEMENT_ARRAY_BUFFER, offset, a);
      offset += a.byteLength;
    }
    this.geometries.set(id, { vao, buffer, ib, counts, vertices: vertices.length / 12 });
    gl.bindVertexArray(null);
  }
  texture(w, h, data = null) {
    const gl = this.gl,
      t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER])
      gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR);
    if (!data)
      for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T])
        gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, data);
    return t;
  }
  resize() {
    const gl = this.gl,
      canvas = this.canvas;
    const high = this.quality === 'High',
      low = this.quality === 'Low';
    const scale = this.quality === 'Auto' ? this.adaptive : high ? 1.33 : low ? 0.69 : 1;
    let w = canvas.clientWidth,
      h = canvas.clientHeight;
    const factor = Math.min(1.5, devicePixelRatio) * scale;
    let mul = Math.min(
      factor,
      Math.sqrt(
        (high ? 3800000 : low ? 640000 : this.quality === 'Auto' && scale < 0.8 ? 810000 : 2100000) / (w * h),
      ),
    );
    w = Math.max(2, Math.round(w * mul));
    h = Math.max(2, Math.round(h * mul));
    const samples = !low && !(this.quality === 'Auto' && scale < 0.8) ? this.maxSamples : 0;
    if (canvas.width === w && canvas.height === h && this.samples === samples) return;
    canvas.width = w;
    canvas.height = h;
    for (const r of this.textures) {
      gl.deleteTexture(r.tex);
      gl.deleteFramebuffer(r.fbo);
    }
    this.textures = [];
    for (let i = 0; i < 6; i++) {
      const tex = this.texture(w, h),
        fbo = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
      this.textures.push({ tex, fbo, w, h });
      w = Math.max(1, w >> 1);
      h = Math.max(1, h >> 1);
    }
    if (this.base) {
      gl.deleteFramebuffer(this.base.fbo);
      gl.deleteTexture(this.base.tex);
    }
    const base = this.textures[1];
    this.base = { tex: this.texture(base.w, base.h), fbo: gl.createFramebuffer() };
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.base.fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.base.tex, 0);
    if (this.ms) {
      gl.deleteFramebuffer(this.ms);
      gl.deleteRenderbuffer(this.rb);
    }
    this.samples = samples;
    this.ms = null;
    if (samples) {
      this.ms = gl.createFramebuffer();
      this.rb = gl.createRenderbuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.ms);
      gl.bindRenderbuffer(gl.RENDERBUFFER, this.rb);
      gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, gl.RGBA8, canvas.width, canvas.height);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, this.rb);
    }
  }
  render(cam, fields, motion = 1) {
    this.resize();
    const gl = this.gl,
      [{ p, u }, blur, finish, resolve] = this.programs,
      maps = this.textures,
      { w, h } = maps[0];
    const axes = cameraAxes(cam),
      f = 1.36 * Math.min(1, w / h / 1.1),
      fr = [(f * h) / w, f];
    const eye = [cam.x, cam.y, cam.z],
      low = this.quality === 'Low' || (this.quality === 'Auto' && this.adaptive < 0.8);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.ms || maps[0].fbo);
    gl.viewport(0, 0, w, h);
    gl.clearColor(0, 0, 0, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    gl.useProgram(p);
    gl.uniformMatrix3fv(u.eye, false, axes);
    gl.uniform2fv(u.fr, fr);
    gl.uniform3fv(u.origin, eye);
    const air = [0, 0, 0],
      mist = [0, 0, 0],
      sun = [0, 0, 0],
      clock = [0, 0, 0, 0];
    for (const a of fields) {
      const { s, id, w: weight } = a,
        m = this.geometries.get(id);
      if (!m || weight <= 0.0001) continue;
      for (let k = 0; k < 3; k++) {
        air[k] += s.air[k] * weight;
        mist[k] += s.mist[k] * weight;
        sun[k] += s.colors[3][k] * weight;
      }
      clock[0] += (a.flow ?? a.seconds) * weight;
      clock[1] += a.field * weight;
      clock[2] += a.crown * weight;
      clock[3] += a.breath * weight;
      // At low detail the very end of an interrupted blend contributes less
      // than a single quantization step. Avoid shading an entire extra nave.
      if (low && weight ** 1.31 < 1 / 255) continue;
      gl.uniform1i(u.mode, id);
      gl.uniform4fv(u.v, a.voices);
      if (a.notes) gl.uniform4fv(u.notes, a.notes);
      gl.uniform3fv(u.pal, s.colors.flat());
      gl.uniform4f(u.act, a.field, a.arch, a.sync, a.bloom);
      gl.uniform4f(u.clock, a.seconds, a.breath, motion, a.crown);
      gl.uniform1f(u.flow, a.flow ?? a.seconds);
      const bright = clamp(h / 930, 0.48, 1.44) * (low ? 1.18 : 1);
      gl.uniform4f(u.gain, Math.pow(weight, 1.31), clamp(h / 920, 0.58, 1.78), bright, a.energy);
      gl.uniform1f(u.lite, low ? 1 : 0);
      gl.bindVertexArray(m.vao);
      const [n, fine, membrane, lights, sparse, veils] = m.counts;
      const start = n + fine + membrane + lights;
      gl.uniform1i(u.beads, 0);
      gl.drawElements(gl.LINES, low ? sparse : n + fine, gl.UNSIGNED_INT, low ? start * 4 : 0);
      gl.drawElements(
        gl.TRIANGLES,
        low ? veils : membrane,
        gl.UNSIGNED_INT,
        4 * (low ? start + sparse : n + fine),
      );
      gl.uniform1i(u.beads, 1);
      gl.drawElements(gl.POINTS, lights, gl.UNSIGNED_INT, 4 * (n + fine + membrane));
    }
    gl.disable(gl.BLEND);
    if (this.ms) {
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, this.ms);
      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, maps[0].fbo);
      gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    }
    gl.bindVertexArray(this.empty);
    gl.useProgram(blur.p);
    gl.activeTexture(gl.TEXTURE0);
    gl.uniform1i(blur.u.source, 0);
    for (let i = 1; i < maps.length; i++) {
      const target = maps[i],
        prev = maps[i - 1];
      gl.bindFramebuffer(gl.FRAMEBUFFER, target.fbo);
      gl.bindTexture(gl.TEXTURE_2D, prev.tex);
      gl.viewport(0, 0, target.w, target.h);
      gl.uniform2f(blur.u.stepSize, 1.06 / prev.w, 1.06 / prev.h);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, low ? this.base.fbo : null);
    gl.viewport(0, 0, low ? maps[1].w : w, low ? maps[1].h : h);
    const v = finish.u;
    gl.useProgram(finish.p);
    for (const [i, name] of ['image', 'blur1', 'blur2', 'blur3', 'blur4', 'blur5', 'noiseMap'].entries()) {
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.bindTexture(gl.TEXTURE_2D, i === 6 ? this.noise : maps[i].tex);
      gl.uniform1i(v[name], i);
    }
    gl.uniformMatrix3fv(v.eye, false, axes);
    gl.uniform3fv(v.origin, eye);
    gl.uniform2fv(v.fr, fr);
    gl.uniform3fv(v.air, air);
    gl.uniform3fv(v.mist, mist);
    gl.uniform3fv(v.sun, sun);
    gl.uniform1i(v.backgroundOnly, low ? 1 : 0);
    gl.uniform4fv(v.state, clock);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (low) {
      gl.useProgram(resolve.p);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, w, h);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, this.base.tex);
      gl.uniform1i(resolve.u.base, 1);
      gl.uniform1i(resolve.u.image, 0);
      gl.uniform2f(resolve.u.stepSize, 0.33 / w, 0.33 / h);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
  }
}
