// Agua realista: olas, color y reflejo de la construcción (EEVEE)
import * as THREE from 'three';

let waves;
export function waveNormalMap() {
  if (waves) return waves;
  const N = 256, c = document.createElement('canvas'); c.width = c.height = N;
  const g = c.getContext('2d'), img = g.createImageData(N, N);
  // muchas ondas periódicas con direcciones distintas: [fx, fy, amplitud, fase]
  const w = [];
  for (let i = 0; i < 28; i++) {
    const f = 2 + i * 0.5, ang = i * 2.39996;
    w.push([Math.round(Math.cos(ang) * f), Math.round(Math.sin(ang) * f), 2.2 / Math.pow(f, 1.6), i * 4.37]);
  }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    let dx = 0, dy = 0;
    for (const [fx, fy, a, ph] of w) {
      const k = Math.cos((fx * x + fy * y) / N * Math.PI * 2 + ph) * a;
      dx += k * fx; dy += k * fy;
    }
    const n = new THREE.Vector3(-dx * 0.07, -dy * 0.07, 1).normalize(), o = (y * N + x) * 4;
    img.data[o] = n.x * 127 + 128; img.data[o + 1] = n.y * 127 + 128; img.data[o + 2] = n.z * 127 + 128; img.data[o + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  waves = new THREE.CanvasTexture(c);
  waves.wrapS = waves.wrapT = THREE.RepeatWrapping;
  return waves;
}

export class Reflection {
  constructor() {
    this.target = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType });
    this.camera = null;
    this.uniforms = { tReflect: { value: this.target.texture }, reflectMatrix: { value: new THREE.Matrix4() }, reflectY: { value: 0 }, reflectOn: { value: 0 }, rippleScale: { value: new THREE.Vector2(1, 1) } };
  }
  // Añade el reflejo plano a un material estándar. «depth» usa la profundidad guardada en el agua de la obra
  patch(material, depth = false) {
    material.onBeforeCompile = shader => {
      Object.assign(shader.uniforms, this.uniforms);
      shader.vertexShader = 'uniform mat4 reflectMatrix; varying vec4 vReflect; varying vec3 vWorld; varying vec3 vWorldN;\n' + (depth ? 'attribute vec3 color; varying float vDepth;\n' : '') + shader.vertexShader.replace('#include <project_vertex>',
        '#include <project_vertex>\n vec4 wp = modelMatrix * vec4(transformed, 1.0); vWorld = wp.xyz; vWorldN = normalize(mat3(modelMatrix) * objectNormal); vReflect = reflectMatrix * wp;' + (depth ? ' vDepth = color.r;' : ''));
      let fs = shader.fragmentShader.replace('#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
        {
          // un segundo y un tercer oleaje a otra escala rompen la repetición
          vec2 n2 = texture2D(normalMap, vNormalMapUv.yx * 2.63 + 0.37).xy * 2.0 - 1.0;
          vec2 n3 = texture2D(normalMap, vec2(vNormalMapUv.x * 0.82 - vNormalMapUv.y * 0.57, vNormalMapUv.x * 0.57 + vNormalMapUv.y * 0.82) * 0.23).xy * 2.0 - 1.0;
          normal = normalize(normal + tbn * vec3((n2 * 0.55 + n3 * 0.7) * normalScale, 0.0));
          // a lo lejos las olas más pequeñas que un píxel se aplanan (si no, salen puntos y tramas)
          float foot = length(fwidth(vNormalMapUv));
          normal = normalize(mix(normal, nonPerturbedNormal, smoothstep(0.006, 0.09, foot)));
        }`).replace('#include <opaque_fragment>',
        `if (reflectOn > 0.5 && vWorldN.y > 0.9 && abs(vWorld.y - reflectY) < 0.3) {
          vec3 wn = inverseTransformDirection(normal, viewMatrix);
          vec3 V = normalize(cameraPosition - vWorld);
          float fres = 0.04 + 0.96 * pow(1.0 - max(dot(V, wn), 0.0), 4.0);
          vec2 ruv = vReflect.xy / vReflect.w + clamp(wn.xz * 0.03, -0.022, 0.022) * rippleScale;
          outgoingLight = mix(outgoingLight, texture2D(tReflect, ruv).rgb, clamp(fres * 1.7, 0.0, 0.92));
          diffuseColor.a = max(diffuseColor.a, fres);
        }
        #include <opaque_fragment>`);
      if (depth) fs = fs.replace('#include <color_fragment>', `#include <color_fragment>
        // poco fondo: turquesa y transparente; hondo: oscuro y opaco
        diffuseColor.rgb = mix(diffuseColor.rgb * 1.5 + vec3(0.0, 0.07, 0.05), diffuseColor.rgb * 0.45, vDepth);
        diffuseColor.a = mix(0.46, 0.93, vDepth);`);
      shader.fragmentShader = 'uniform sampler2D tReflect; uniform float reflectY, reflectOn; uniform vec2 rippleScale; varying vec4 vReflect; varying vec3 vWorld; varying vec3 vWorldN;\n' + (depth ? 'varying float vDepth;\n' : '') + fs;
    };
    material.customProgramCacheKey = () => depth ? 'water-depth' : 'water-reflection';
  }
  // full = tamaño de la imagen completa cuando se exporta por partes
  render(renderer, scene, camera, height, w, h, hidden, full) {
    const fw = full?.fw || w, fh = full?.fh || h;
    // el reflejo abarca un poco más que la vista, para que las olas no lean fuera de la imagen
    const kx = 1 + fw * 0.05 / w, ky = 1 + fh * 0.05 / h;
    this.uniforms.rippleScale.value.set(fw / (w * kx), fh / (h * ky));
    const tw = Math.max(2, Math.round(w * kx) >> 1), th = Math.max(2, Math.round(h * ky) >> 1);
    if (this.target.width !== tw || this.target.height !== th) this.target.setSize(tw, th);
    if (!this.camera || this.camera.type !== camera.type) this.camera = camera.clone();
    const m = this.camera;
    camera.updateMatrixWorld();
    const pos = new THREE.Vector3().setFromMatrixPosition(camera.matrixWorld);
    const dir = new THREE.Vector3(0, 0, -1).transformDirection(camera.matrixWorld);
    const up = new THREE.Vector3(0, 1, 0).transformDirection(camera.matrixWorld);
    pos.y = 2 * height - pos.y; dir.y *= -1; up.y *= -1;
    m.position.copy(pos); m.up.copy(up); m.lookAt(pos.clone().add(dir)); m.updateMatrixWorld();
    m.projectionMatrix.copy(camera.projectionMatrix);
    // La cámara del espejo ve la imagen invertida de izquierda a derecha: el recorte de cada parte también se invierte
    const e = m.projectionMatrix.elements;
    e[8] = -e[8]; e[12] = -e[12];
    e[0] /= kx; e[8] /= kx; e[12] /= kx; e[5] /= ky; e[9] /= ky; e[13] /= ky;
    m.projectionMatrixInverse.copy(m.projectionMatrix).invert();
    this.uniforms.reflectMatrix.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(m.projectionMatrix).multiply(m.matrixWorldInverse);
    this.uniforms.reflectY.value = height;
    for (const o of hidden) o.visible = false;
    const planes = renderer.clippingPlanes;
    renderer.clippingPlanes = [new THREE.Plane(new THREE.Vector3(0, 1, 0), -height + 0.02)];
    this.uniforms.reflectOn.value = 0;
    this.uniforms.tReflect.value = null; // no leer y escribir la misma textura
    renderer.setRenderTarget(this.target); renderer.clear(); renderer.render(scene, m);
    this.uniforms.tReflect.value = this.target.texture;
    this.uniforms.reflectOn.value = 1;
    renderer.clippingPlanes = planes;
    for (const o of hidden) o.visible = true;
  }
}
