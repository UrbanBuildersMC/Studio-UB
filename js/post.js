// Posproceso común a todos los modos: resplandor, exposición, tono de película, color y viñeta
import * as THREE from 'three';
import { FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js';

const vert = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const mk = (frag, uniforms) => new THREE.ShaderMaterial({ vertexShader: vert, fragmentShader: frag, uniforms, depthTest: false, depthWrite: false, blending: THREE.NoBlending });

export class Post {
  constructor(renderer) {
    this.renderer = renderer;
    this.quad = new FullScreenQuad();
    this.bright = mk(`uniform sampler2D src; uniform float threshold; varying vec2 vUv;
      void main(){ vec4 c = texture2D(src, vUv); float l = max(c.r, max(c.g, c.b));
      gl_FragColor = vec4(min(c.rgb * max(l - threshold, 0.0) / max(l, 1e-4), vec3(8.0)), 1.0); }`, { src: { value: null }, threshold: { value: 1.1 } });
    this.blur = mk(`uniform sampler2D src; uniform vec2 dir; varying vec2 vUv;
      void main(){ vec3 s = texture2D(src, vUv).rgb * 0.227;
      s += (texture2D(src, vUv + dir * 1.385).rgb + texture2D(src, vUv - dir * 1.385).rgb) * 0.316;
      s += (texture2D(src, vUv + dir * 3.231).rgb + texture2D(src, vUv - dir * 3.231).rgb) * 0.070;
      gl_FragColor = vec4(s, 1.0); }`, { src: { value: null }, dir: { value: new THREE.Vector2() } });
    this.final = mk(`uniform sampler2D src, b1, b2, b3; uniform float bloom, exposure, contrast, saturation, vignette, warmth, filmic, sharpen; uniform vec2 texel; uniform vec4 region; varying vec2 vUv;
      vec3 aces(vec3 x){ return clamp((x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14), 0.0, 1.0); }
      // Tono natural (Khronos PBR Neutral): conserva los colores de las texturas sin quemarlos
      vec3 neutral(vec3 c){ float x = min(c.r, min(c.g, c.b)); float off = x < 0.08 ? x - 6.25*x*x : 0.04; c -= off;
        float peak = max(c.r, max(c.g, c.b)); if (peak < 0.76) return c; float d = 0.24; float np = 1.0 - d*d/(peak + d - 0.76);
        c *= np/peak; float g = 1.0 - 1.0/(0.15*(peak - np) + 1.0); return mix(c, vec3(np), g); }
      vec3 soft(vec3 c){ return c*(1.0 + c/6.0)/(1.0 + c); }
      vec3 srgb(vec3 c){ return mix(c*12.92, 1.055*pow(c, vec3(1.0/2.4))-0.055, step(0.0031308, c)); }
      void main(){
        vec4 t = texture2D(src, vUv);
        vec3 base = t.rgb;
        if (sharpen > 0.0) { // nitidez suave para las exportaciones
          vec3 n4 = texture2D(src, vUv + vec2(texel.x, 0.0)).rgb + texture2D(src, vUv - vec2(texel.x, 0.0)).rgb + texture2D(src, vUv + vec2(0.0, texel.y)).rgb + texture2D(src, vUv - vec2(0.0, texel.y)).rgb;
          base = max(vec3(0.0), base + (base - n4*0.25) * sharpen);
        }
        vec3 c = base + (texture2D(b1, vUv).rgb + texture2D(b2, vUv).rgb + texture2D(b3, vUv).rgb) * bloom;
        c *= exposure;
        c *= vec3(1.0 + warmth * 0.18, 1.0, 1.0 - warmth * 0.18);
        c = filmic < 0.5 ? clamp(c, 0.0, 1.0) : filmic < 1.5 ? neutral(c) : filmic < 2.5 ? aces(c * 0.85) : soft(c * 1.25);
        c = srgb(c);
        c = (c - 0.5) * contrast + 0.5;
        c = mix(vec3(dot(c, vec3(0.299, 0.587, 0.114))), c, saturation);
        float d = distance(region.xy + vUv * region.zw, vec2(0.5));
        c *= 1.0 - vignette * smoothstep(0.3, 0.85, d);
        float n = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
        gl_FragColor = vec4(clamp(c + (n - 0.5) / 255.0, 0.0, 1.0), t.a);
      }`, { src: { value: null }, b1: { value: null }, b2: { value: null }, b3: { value: null }, bloom: { value: 0.3 }, exposure: { value: 1 }, contrast: { value: 1 }, saturation: { value: 1 }, vignette: { value: 0 }, warmth: { value: 0 }, filmic: { value: 1 }, sharpen: { value: 0 }, texel: { value: new THREE.Vector2() }, region: { value: new THREE.Vector4(0, 0, 1, 1) } });
    this.levels = [];
    this.w = this.h = 0;
  }
  resize(w, h) {
    if (w === this.w && h === this.h) return;
    this.w = w; this.h = h;
    for (const l of this.levels) { l.a.dispose(); l.b.dispose(); }
    this.levels = [2, 4, 8].map(s => {
      const o = { type: THREE.HalfFloatType, depthBuffer: false };
      const lw = Math.max(1, Math.floor(w / s)), lh = Math.max(1, Math.floor(h / s));
      return { a: new THREE.WebGLRenderTarget(lw, lh, o), b: new THREE.WebGLRenderTarget(lw, lh, o), w: lw, h: lh };
    });
  }
  pass(material, target) {
    this.quad.material = material;
    this.renderer.setRenderTarget(target);
    this.quad.render(this.renderer);
  }
  render(texture, w, h, p, target = null) {
    this.resize(w, h);
    let src = texture;
    for (let i = 0; i < 3; i++) {
      const l = this.levels[i];
      if (i === 0) { this.bright.uniforms.src.value = src; this.pass(this.bright, l.a); }
      else { this.blur.uniforms.src.value = src; this.blur.uniforms.dir.value.set(0, 0); this.pass(this.blur, l.a); }
      this.blur.uniforms.src.value = l.a.texture; this.blur.uniforms.dir.value.set(1.4 / l.w, 0); this.pass(this.blur, l.b);
      this.blur.uniforms.src.value = l.b.texture; this.blur.uniforms.dir.value.set(0, 1.4 / l.h); this.pass(this.blur, l.a);
      src = l.a.texture;
    }
    const u = this.final.uniforms;
    u.src.value = texture; u.b1.value = this.levels[0].a.texture; u.b2.value = this.levels[1].a.texture; u.b3.value = this.levels[2].a.texture;
    for (const k of ['bloom', 'exposure', 'contrast', 'saturation', 'vignette', 'warmth', 'filmic']) u[k].value = p[k];
    u.region.value.fromArray(p.region || [0, 0, 1, 1]);
    u.sharpen.value = p.sharpen || 0; u.texel.value.set(1 / w, 1 / h);
    this.pass(this.final, target);
  }
}
