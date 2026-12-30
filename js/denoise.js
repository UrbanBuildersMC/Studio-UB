// Filtro de ruido para Cycles: separa el color de la textura de la luz, suaviza solo la luz y vuelve a unirlos
import * as THREE from 'three';
import { FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js';

const vert = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const mk = (frag, uniforms) => new THREE.ShaderMaterial({ vertexShader: vert, fragmentShader: frag, uniforms, depthTest: false, depthWrite: false, blending: THREE.NoBlending });
const LUM = 'float lum(vec3 c){ return dot(c, vec3(0.2126, 0.7152, 0.0722)); }';

// Material auxiliar que escribe normal y distancia
export function normalDepthMaterial(map, alphaTest) {
  return new THREE.ShaderMaterial({
    side: THREE.FrontSide,
    uniforms: { map: { value: map }, cut: { value: alphaTest } },
    vertexShader: `varying vec3 n; varying float d; varying vec2 vUv;
      void main(){ vUv = uv; n = normalize(mat3(modelMatrix) * normal); vec4 mv = modelViewMatrix * vec4(position, 1.0); d = -mv.z; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform sampler2D map; uniform float cut; varying vec3 n; varying float d; varying vec2 vUv;
      void main(){ if (cut > 0.0 && texture2D(map, vUv).a < cut) discard; gl_FragColor = vec4(normalize(n), d); }`,
  });
}

export class Denoiser {
  constructor(renderer) {
    this.renderer = renderer;
    this.quad = new FullScreenQuad();
    // 1) divide por el color base y elimina destellos aislados
    this.prep = mk(`uniform sampler2D src, albedo, nd; uniform vec2 texel; uniform float demod; varying vec2 vUv; ${LUM}
      void main(){
        vec4 c = texture2D(src, vUv);
        float mx = 0.0, avg = 0.0;
        for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) if (i != 0 || j != 0) {
          float l = lum(texture2D(src, vUv + vec2(i, j) * texel).rgb); mx = max(mx, l); avg += l / 8.0; }
        float l = lum(c.rgb), top = min(mx, avg * 2.5 + 0.02);
        if (l > top && texture2D(nd, vUv).a > 0.0) c.rgb *= top / l;
        vec3 a = demod > 0.5 ? max(texture2D(albedo, vUv).rgb, vec3(0.03)) : vec3(1.0);
        if (texture2D(nd, vUv).a <= 0.0) a = vec3(1.0);
        gl_FragColor = vec4(c.rgb / a, c.a);
      }`, { src: { value: null }, albedo: { value: null }, nd: { value: null }, texel: { value: new THREE.Vector2() }, demod: { value: 1 } });
    // 2) filtro à-trous guiado por normal, distancia y brillo
    this.atrous = mk(`uniform sampler2D src, nd; uniform vec2 texel; uniform float step_, sigma; varying vec2 vUv; ${LUM}
      void main(){
        vec4 c = texture2D(src, vUv), g = texture2D(nd, vUv);
        if (g.a <= 0.0) { gl_FragColor = c; return; }
        float lc = lum(c.rgb); vec3 sum = c.rgb; float total = 1.0;
        for (int i = -2; i <= 2; i++) for (int j = -2; j <= 2; j++) {
          if (i == 0 && j == 0) continue;
          vec2 uv = vUv + vec2(i, j) * texel * step_;
          vec4 s = texture2D(src, uv), q = texture2D(nd, uv);
          if (q.a <= 0.0) continue;
          float wk = (abs(i) == 2 ? 0.25 : abs(i) == 1 ? 0.66 : 1.0) * (abs(j) == 2 ? 0.25 : abs(j) == 1 ? 0.66 : 1.0);
          float wn = pow(max(dot(g.xyz, q.xyz), 0.0), 48.0);
          float wd = exp(-abs(g.a - q.a) / (g.a * 0.006 * (1.0 + step_ * 0.3) + 0.05));
          float wl = exp(-abs(lc - lum(s.rgb)) / (sigma * (lc + 0.15)));
          float w = wk * wn * wd * wl;
          sum += s.rgb * w; total += w;
        }
        gl_FragColor = vec4(sum / total, c.a);
      }`, { src: { value: null }, nd: { value: null }, texel: { value: new THREE.Vector2() }, step_: { value: 1 }, sigma: { value: 0.6 } });
    this.join = mk(`uniform sampler2D src, albedo, nd, raw; uniform float demod, amount; varying vec2 vUv;
      void main(){
        vec4 c = texture2D(src, vUv);
        vec3 a = demod > 0.5 ? max(texture2D(albedo, vUv).rgb, vec3(0.03)) : vec3(1.0);
        if (texture2D(nd, vUv).a <= 0.0) a = vec3(1.0);
        vec4 r = texture2D(raw, vUv);
        gl_FragColor = vec4(mix(r.rgb, c.rgb * a, amount), r.a);
      }`, { src: { value: null }, albedo: { value: null }, nd: { value: null }, raw: { value: null }, demod: { value: 1 }, amount: { value: 1 } });
    this.w = this.h = 0;
  }
  resize(w, h) {
    if (w === this.w && h === this.h) return;
    this.dispose();
    this.w = w; this.h = h;
    const o = { type: THREE.HalfFloatType, depthBuffer: false, magFilter: THREE.NearestFilter, minFilter: THREE.NearestFilter };
    this.a = new THREE.WebGLRenderTarget(w, h, o); this.b = new THREE.WebGLRenderTarget(w, h, o); this.out = new THREE.WebGLRenderTarget(w, h, { ...o, magFilter: THREE.LinearFilter, minFilter: THREE.LinearFilter });
    this.albedo = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType });
    this.nd = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, magFilter: THREE.NearestFilter, minFilter: THREE.NearestFilter });
    this.ready = false;
  }
  dispose() { for (const t of ['a', 'b', 'out', 'albedo', 'nd']) this[t]?.dispose(); this.w = this.h = 0; }
  // Dibuja las guías (color base y normales) de la escena con la misma cámara
  guides(scene, camera) {
    const r = this.renderer, bg = scene.background, env = scene.environment;
    scene.background = null; scene.environment = null;
    const meshes = [];
    scene.traverse(o => { if (o.isMesh) meshes.push([o, o.material]); });
    r.setClearColor(0, 0);
    for (const [target, kind] of [[this.albedo, 'albedoMat'], [this.nd, 'ndMat']]) {
      for (const [m] of meshes) m.material = m.userData[kind];
      r.setRenderTarget(target); r.clear(); r.render(scene, camera);
    }
    for (const [m, mat] of meshes) m.material = mat;
    scene.background = bg; scene.environment = env;
    r.setRenderTarget(null);
    this.ready = true;
  }
  pass(mat, target) { this.quad.material = mat; this.renderer.setRenderTarget(target); this.quad.render(this.renderer); }
  run(texture, samples, amount, demod) {
    const texel = new THREE.Vector2(1 / this.w, 1 / this.h);
    const p = this.prep.uniforms;
    p.src.value = texture; p.albedo.value = this.albedo.texture; p.nd.value = this.nd.texture; p.texel.value = texel; p.demod.value = demod;
    this.pass(this.prep, this.a);
    let from = this.a, to = this.b;
    const u = this.atrous.uniforms;
    u.nd.value = this.nd.texture; u.texel.value = texel;
    u.sigma.value = Math.min(1.6, Math.max(0.25, 7 / Math.sqrt(Math.max(1, samples))));
    const passes = this.w > 3000 ? 5 : 4;
    for (let i = 0; i < passes; i++) {
      u.src.value = from.texture; u.step_.value = 1 << i;
      this.pass(this.atrous, to);
      [from, to] = [to, from];
    }
    const j = this.join.uniforms;
    j.src.value = from.texture; j.albedo.value = this.albedo.texture; j.nd.value = this.nd.texture; j.raw.value = texture; j.demod.value = demod; j.amount.value = amount;
    this.pass(this.join, this.out);
    this.renderer.setRenderTarget(null);
    return this.out.texture;
  }
}
