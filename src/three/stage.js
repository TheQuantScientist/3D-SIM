// Renderer, sky, image-based light, sun with shadows fitted to the train, and post-processing.
// The sky is a physical (Preetham) model; the same sky is baked into a PMREM so the paint and glass reflect it.
import * as THREE from 'three';
import {Sky} from 'three/addons/objects/Sky.js';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';

export const SUN = {elevation: 36, azimuth: 152}; // from the front-left: lights the train's left side, which the cameras show // degrees: late-morning sun from the south-south-west, demo choice

export function createStage(canvas) {
  const renderer = new THREE.WebGLRenderer({canvas, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: true});
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.74;
  renderer.shadowMap.enabled = true;
  renderer.localClippingEnabled = true; // the body cutaway
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 16 / 9, 0.3, 6000);

  // ---- sky
  const sky = new Sky();
  sky.scale.setScalar(20000);
  const su = sky.material.uniforms;
  su.turbidity.value = 4.2;
  su.rayleigh.value = 1.25;
  su.mieCoefficient.value = 0.004;
  su.mieDirectionalG.value = 0.8;
  const sunDir = new THREE.Vector3().setFromSphericalCoords(1, THREE.MathUtils.degToRad(90 - SUN.elevation), THREE.MathUtils.degToRad(SUN.azimuth));
  su.sunPosition.value.copy(sunDir);
  scene.add(sky);

  // bake the sky (plus a ground tint) into an environment map for reflections and ambient light
  {
    const envScene = new THREE.Scene();
    const s2 = new Sky();
    s2.scale.setScalar(1000);
    Object.assign(s2.material.uniforms.sunPosition.value, sunDir);
    for (const k of ['turbidity', 'rayleigh', 'mieCoefficient', 'mieDirectionalG']) s2.material.uniforms[k].value = su[k].value;
    envScene.add(s2);
    const g = new THREE.Mesh(new THREE.CircleGeometry(900, 32), new THREE.MeshBasicMaterial({color: new THREE.Color('#5d6b48').multiplyScalar(0.55)}));
    g.rotation.x = -Math.PI / 2;
    g.position.y = -2;
    envScene.add(g);
    const pm = new THREE.PMREMGenerator(renderer);
    scene.environment = pm.fromScene(envScene, 0.0).texture;
    scene.environmentIntensity = 0.52;
    pm.dispose();
  }
  const horizon = new THREE.Color('#c9d6e2');
  scene.fog = new THREE.FogExp2(horizon, 0.00042);

  // ---- lights
  const sun = new THREE.DirectionalLight('#fff1dc', 3.15);
  sun.castShadow = true;
  sun.shadow.mapSize.set(4096, 4096);
  sun.shadow.bias = -0.00025;
  sun.shadow.normalBias = 0.035;
  const sc = sun.shadow.camera;
  Object.assign(sc, {left: -90, right: 90, top: 30, bottom: -30, near: 1, far: 400});
  sc.updateProjectionMatrix();
  scene.add(sun, sun.target);
  const hemi = new THREE.HemisphereLight('#cfe0f2', '#5e6b45', 0.26);
  scene.add(hemi);

  // ---- post
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(4, 4, {type: THREE.HalfFloatType, samples: 4}));
  composer.addPass(new RenderPass(scene, camera));
  composer.addPass(new OutputPass());

  const size = {w: 1600, h: 900};
  // UI insets (px): the projection centre is shifted so shots centre in the visible area between the panels
  const inset = {l: 0, r: 0, t: 0, b: 0};
  const applyOffset = () => {
    const ox = (inset.r - inset.l) / 2;
    const oy = (inset.b - inset.t) / 2;
    camera.setViewOffset(size.w, size.h, ox, oy, size.w, size.h);
  };
  const setInsets = (v) => {
    Object.assign(inset, v);
    applyOffset();
  };
  const resize = (w, h, pr) => {
    size.w = w;
    size.h = h;
    renderer.setPixelRatio(pr);
    renderer.setSize(w, h, false);
    composer.setPixelRatio(pr);
    composer.setSize(w, h);
    camera.aspect = w / h;
    applyOffset();
    camera.updateProjectionMatrix();
  };

  // keep the shadow box centred on what the camera is looking at, snapped to texels so shadows do not shimmer
  const lightDir = sunDir.clone().normalize();
  const right = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), lightDir).normalize();
  const upL = new THREE.Vector3().crossVectors(lightDir, right);
  const tmp = new THREE.Vector3();
  const fitShadow = (focus, extent) => {
    const ext = THREE.MathUtils.clamp(extent, 40, 110);
    if (Math.abs(sc.right - ext) > 1) {
      Object.assign(sc, {left: -ext, right: ext, top: ext * 0.45, bottom: -ext * 0.45});
      sc.updateProjectionMatrix();
    }
    const texel = (2 * ext) / sun.shadow.mapSize.x;
    tmp.copy(focus);
    const r = Math.round(tmp.dot(right) / texel) * texel;
    const u = Math.round(tmp.dot(upL) / texel) * texel;
    sun.target.position.copy(right).multiplyScalar(r).addScaledVector(upL, u).addScaledVector(lightDir, tmp.dot(lightDir));
    sun.position.copy(sun.target.position).addScaledVector(lightDir, 180);
    sun.target.updateMatrixWorld();
  };

  const setQuality = ({samples, shadow}) => {
    if (samples !== undefined)
      for (const t of [composer.renderTarget1, composer.renderTarget2]) {
        t.samples = samples;
        t.dispose();
      }
    if (shadow !== undefined && shadow !== sun.shadow.mapSize.x) {
      sun.shadow.mapSize.set(shadow, shadow);
      sun.shadow.map?.dispose();
      sun.shadow.map = null;
    }
  };

  const pv = new THREE.Vector3();
  const project = (v) => {
    pv.copy(v).project(camera);
    if (pv.z > 1 || pv.z < -1) return null;
    return [(pv.x * 0.5 + 0.5) * size.w, (-pv.y * 0.5 + 0.5) * size.h, pv.z];
  };

  return {renderer, scene, camera, composer, sun, sky, hemi, sunDir, resize, fitShadow, setQuality, project, size, setInsets, inset, render: () => composer.render()};
}
