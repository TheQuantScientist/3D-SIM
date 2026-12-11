import * as THREE from 'three';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {GTAOPass} from 'three/addons/postprocessing/GTAOPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {createAzumaTrain} from './train.js';
import {createPowerpack} from './powerpack.js';
import {sourceFacts} from './state.js';

const V3 = THREE.Vector3;
const WIDTH = 1600;
const HEIGHT = 900;

function makeBackground() {
  const canvas = document.createElement('canvas');
  canvas.width = 4;
  canvas.height = 512;
  const context = canvas.getContext('2d');
  const gradient = context.createLinearGradient(0, 0, 0, 512);
  gradient.addColorStop(0, '#f7f8f8');
  gradient.addColorStop(0.58, '#e9ecee');
  gradient.addColorStop(1, '#d9dde1');
  context.fillStyle = gradient;
  context.fillRect(0, 0, canvas.width, canvas.height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function createEnvironment(renderer) {
  const env = new THREE.Scene();
  env.background = new THREE.Color('#dce0e3');
  const softbox = (width, height, position, intensity) => {
    const material = new THREE.MeshBasicMaterial({color: new THREE.Color(1, 1, 1).multiplyScalar(intensity), side: THREE.DoubleSide});
    const panel = new THREE.Mesh(new THREE.PlaneGeometry(width, height), material);
    panel.position.set(...position);
    panel.lookAt(0, 0, 0);
    env.add(panel);
  };
  softbox(100, 100, [0, 100, 40], 2.4);
  softbox(20, 90, [-95, 34, 48], 2.8);
  softbox(20, 90, [88, 30, -40], 2.1);
  softbox(160, 12, [0, 14, 110], 1.4);
  const generator = new THREE.PMREMGenerator(renderer);
  const target = generator.fromScene(env, 0.06);
  generator.dispose();
  return target.texture;
}

function cameraPose(state, trainInfo, formation, aspect) {
  const length = trainInfo.totalLengthM;
  const selected = trainInfo.coachRecords[state.selectedCoach] ?? trainInfo.coachRecords[0];
  const coachX = selected?.position.x ?? 0;
  const coachLength = selected?.userData.length ?? 25;
  const frontX = formation.position.x - length / 2;
  const aspectScale = Math.max(1, (16 / 9) / aspect);
  const distance = Math.max(12, length * 1.35 * aspectScale);
  const camera = new V3();
  const target = new V3(0, 1.9, 0);
  const key = state.camera;

  if (state.mode === 'powerpack') {
    target.set(0.1, 1.15, 0);
    camera.set(9.4, 6.5, 11.5);
  } else if (state.mode === 'pantograph') {
    const pantographX = coachX + 3;
    target.set(pantographX, 5.05, 0);
    camera.set(pantographX - 4.8, 8.2, 7.2);
  } else if (state.mode === 'interior') {
    target.set(coachX + 1.2, 1.55, 0);
    camera.set(coachX + 5.8, 1.9, 0.08);
  } else if (state.mode === 'traction') {
    target.set(coachX, 2.5, 0);
    camera.set(coachX + 11, 8, 19);
  } else if (state.mode === 'bogie') {
    const bogieX = coachX + coachLength * 0.34;
    target.set(bogieX, 0.72, 0);
    camera.set(bogieX + 4.1, 3.2, 5.6);
  } else if (state.mode === 'maintenance' && ['engine', 'generator', 'electrical'].includes(state.maintenanceFocus)) {
    const powerCoach = selected?.userData.vehicleType.includes('M')
      ? selected
      : trainInfo.coachRecords.find((coach) => coach.userData.vehicleType.includes('M'));
    const powerCoachX = powerCoach?.position.x ?? coachX;
    target.set(powerCoachX, 0.55, 0);
    camera.set(powerCoachX + 4.2, 2.1, 6.4);
  } else if (key === 'Hero Front') {
    target.set(frontX + 1.8, 1.9, 0);
    camera.set(frontX - 10.5, 4.0, 11.5);
  } else if (key === 'Hero Side') {
    target.set(formation.position.x, 2.05, 0);
    camera.set(
      formation.position.x + length * 0.18,
      Math.max(26, length * 0.3),
      length * 0.83,
    );
  } else if (key === 'Roof Inspection') {
    target.set(formation.position.x, 3.4, 0);
    camera.set(formation.position.x + 1.5, length * 0.42, length * 0.42);
  } else if (key === 'Trackside Fly-by') {
    target.set(0, 1.75, 0);
    camera.set(-6, 2.7, 17);
  } else if (key === 'Aerial') {
    target.set(formation.position.x, 0.6, 0);
    camera.set(formation.position.x + length * 0.04, length * 1.05, 0.08);
  } else if (key === 'Driver Eye' || state.mode === 'cab') {
    const cabX = frontX + 3;
    target.set(cabX - 2.0, 2.05, 0);
    camera.set(cabX, 2.2, 0);
  } else if (key === 'Bogie Inspection') {
    const bogieX = coachX + coachLength * 0.34;
    target.set(bogieX, 0.72, 0);
    camera.set(bogieX + 4.1, 3.2, 5.6);
  } else {
    target.set(formation.position.x, 2.05, 0);
    camera.set(formation.position.x + 2, 9.5, distance);
  }
  return {camera, target};
}

export function createAzumaStage({canvas}) {
  const renderer = new THREE.WebGLRenderer({canvas, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance'});
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.localClippingEnabled = true;

  const scene = new THREE.Scene();
  scene.background = makeBackground();
  const camera = new THREE.PerspectiveCamera(36, WIDTH / HEIGHT, 0.1, 1500);
  const target = new THREE.WebGLRenderTarget(4, 4, {type: THREE.HalfFloatType, samples: 2});
  const composer = new EffectComposer(renderer, target);
  composer.addPass(new RenderPass(scene, camera));
  const gtao = new GTAOPass(scene, camera, 4, 4);
  gtao.output = GTAOPass.OUTPUT.Default;
  gtao.blendIntensity = 0.65;
  gtao.updateGtaoMaterial({radius: 0.08, distanceExponent: 1.4, thickness: 0.5, scale: 1.0, samples: 12, distanceFallOff: 1.0, screenSpaceRadius: false});
  composer.addPass(gtao);
  const bloom = new UnrealBloomPass(new THREE.Vector2(WIDTH, HEIGHT), 0.22, 0.28, 1.05);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  scene.environment = createEnvironment(renderer);
  scene.environmentIntensity = 0.62;
  const key = new THREE.DirectionalLight('#ffffff', 2.3);
  key.position.set(-35, 44, 60);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.camera.left = -80;
  key.shadow.camera.right = 80;
  key.shadow.camera.top = 70;
  key.shadow.camera.bottom = -70;
  key.shadow.camera.near = 1;
  key.shadow.camera.far = 180;
  key.shadow.bias = -0.00035;
  key.shadow.normalBias = 0.003;
  scene.add(key, key.target);
  scene.add(new THREE.HemisphereLight('#ffffff', '#b8c0c5', 1.35));
  const fill = new THREE.DirectionalLight('#e7eff4', 0.9);
  fill.position.set(45, 18, -38);
  scene.add(fill);

  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(1500, 250),
    new THREE.MeshStandardMaterial({color: '#d9dcde', roughness: 0.92, metalness: 0.02}),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.16;
  floor.receiveShadow = true;
  scene.add(floor);

  const train = createAzumaTrain();
  const powerpack = createPowerpack();
  scene.add(train, powerpack);

  const resize = (width = WIDTH, height = HEIGHT, pixelRatio = 1) => {
    renderer.setPixelRatio(pixelRatio);
    renderer.setSize(width, height, false);
    composer.setPixelRatio(pixelRatio);
    composer.setSize(width, height);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  };
  const setQuality = (quality) => {
    const settings = quality === 'low'
      ? {ao: false, bloom: false, shadow: 512, samples: 0}
      : quality === 'balanced'
        ? {ao: false, bloom: true, shadow: 1024, samples: 0}
        : {ao: true, bloom: true, shadow: 2048, samples: 2};
    gtao.enabled = settings.ao;
    bloom.enabled = settings.bloom;
    key.shadow.mapSize.set(settings.shadow, settings.shadow);
    key.shadow.map?.dispose();
    key.shadow.map = null;
    for (const renderTarget of [composer.renderTarget1, composer.renderTarget2]) {
      renderTarget.samples = settings.samples;
      renderTarget.dispose();
    }
  };
  let smoothedCameraTarget = null;
  const render = (state, options = {}) => {
    const trainInfo = train.userData.apply(state);
    const formation = trainInfo.formation;
    const showPowerpack = state.mode === 'powerpack';
    powerpack.visible = showPowerpack;
    train.visible = !showPowerpack;
    powerpack.userData.apply(state);
    const pose = cameraPose(state, trainInfo, formation, camera.aspect);
    const offset = pose.camera.clone().sub(pose.target);
    offset.applyAxisAngle(new V3(0, 1, 0), THREE.MathUtils.degToRad(state.cameraAzimuthDeg ?? 0));
    const spherical = new THREE.Spherical().setFromVector3(offset);
    spherical.phi = THREE.MathUtils.clamp(spherical.phi - THREE.MathUtils.degToRad(state.cameraElevationDeg ?? 0), 0.06, Math.PI - 0.06);
    spherical.radius /= THREE.MathUtils.clamp(state.cameraZoom ?? 1, 0.55, 2.2);
    const desiredPosition = pose.target.clone().add(new V3().setFromSpherical(spherical));
    const ease = THREE.MathUtils.clamp(options.cameraEase ?? 1, 0, 1);
    if (smoothedCameraTarget && ease < 1) {
      camera.position.lerp(desiredPosition, ease);
      smoothedCameraTarget.lerp(pose.target, ease);
    } else {
      camera.position.copy(desiredPosition);
      smoothedCameraTarget = pose.target.clone();
    }
    if (state.camera === 'Aerial') camera.up.set(0, 0, -1);
    else camera.up.set(0, 1, 0);
    camera.lookAt(smoothedCameraTarget);
    camera.updateMatrixWorld();
    composer.render();
    return {
      facts: sourceFacts(state),
      trainInfo,
      cameraTarget: pose.target,
    };
  };
  const project = (point) => {
    const projected = new V3(...point).project(camera);
    if (projected.z > 1) return null;
    return [(projected.x * 0.5 + 0.5) * WIDTH, (-projected.y * 0.5 + 0.5) * HEIGHT];
  };

  return {renderer, scene, camera, composer, gtao, bloom, train, powerpack, resize, setQuality, render, project};
}
