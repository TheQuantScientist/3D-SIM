// A 3D model for every placed device (data/devices.js), so devices are seen on the train, not only as markers.
// Shapes, sizes and colours are illustrative (inferred). Equipment that is already part of the train model
// (pantograph, VCB, roof HVAC units, converters, APS, generator, antennas, external door displays) is not duplicated.
import * as THREE from 'three';
import {DEVICES} from '../data/devices.js';

const cyl = (r, h, axis = 'y') => {
  const g = new THREE.CylinderGeometry(r, r, h, 14);
  if (axis === 'z') g.rotateX(Math.PI / 2);
  if (axis === 'x') g.rotateZ(Math.PI / 2);
  return g;
};
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const mat = (color, extra = {}) => new THREE.MeshStandardMaterial({color, roughness: 0.5, metalness: 0.2, ...extra});

const SHAPES = {
  switch: {geo: box(0.36, 0.12, 0.26), mat: mat('#2d3238', {emissive: '#0d3', emissiveIntensity: 0.08})},
  doorCtrl: {geo: box(0.72, 0.14, 0.16), mat: mat('#7d858e', {metalness: 0.5})},
  hvacCtrl: {geo: box(0.5, 0.07, 0.34), mat: mat('#8a929b')},
  gangwayCtrl: {geo: box(0.38, 0.14, 0.12), mat: mat('#7d858e')},
  masterCtrl: {geo: box(0.14, 0.28, 0.14), mat: mat('#15171a')},
  doorAccess: {geo: cyl(0.05, 0.04, 'z'), mat: mat('#2fbf5a', {emissive: '#2fbf5a', emissiveIntensity: 0.35})},
  doorEgress: {geo: box(0.08, 0.24, 0.14), mat: mat('#e0261f')},
  doorSensor: {geo: box(0.12, 0.06, 0.06), mat: mat('#1c1f23')},
  tempSensor: {geo: box(0.11, 0.11, 0.035), mat: mat('#f3f3f0')},
  axleTemp: {geo: cyl(0.045, 0.1, 'z'), mat: mat('#f2b300')},
  vibration: {geo: box(0.1, 0.07, 0.08), mat: mat('#f2b300')},
  brakePress: {geo: cyl(0.04, 0.13), mat: mat('#f2b300')},
  mainRes: {geo: cyl(0.22, 1.4, 'x'), mat: mat('#6d737a', {metalness: 0.6})},
  otmr: {geo: box(0.46, 0.32, 0.38), mat: mat('#e8731a')},
  energy: {geo: box(0.36, 0.18, 0.26), mat: mat('#5d636a')},
  kitchen: {geo: box(0.32, 0.42, 0.08), mat: mat('#3c4148', {emissive: '#3aa0ff', emissiveIntensity: 0.12})},
  paxCount: {geo: box(0.3, 0.05, 0.11), mat: mat('#1b1d20', {emissive: '#ff2a2a', emissiveIntensity: 0.15})},
};

export function buildDeviceMeshes(worldOf) {
  const group = new THREE.Group();
  const byType = {};
  for (const [type, sh] of Object.entries(SHAPES)) {
    const list = DEVICES.filter((d) => d.type === type);
    if (!list.length) continue;
    const im = new THREE.InstancedMesh(sh.geo, sh.mat, list.length);
    im.userData.tags = ['sys:' + list[0].system, 'device'];
    im.castShadow = true;
    im.receiveShadow = true;
    im.frustumCulled = false;
    group.add(im);
    byType[type] = {im, list};
  }
  // pulsing outline around the selected device
  const sel = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1)), new THREE.LineBasicMaterial({color: '#00a6d6', transparent: true, depthTest: false}));
  sel.renderOrder = 20;
  sel.visible = false;
  group.add(sel);

  const m4 = new THREE.Matrix4();
  const p = new THREE.Vector3();
  const size = new THREE.Vector3();
  let lastKey = '';
  /** Re-place every device (after the train moved, e.g. exploded view) and update the selection outline. */
  const update = (explode, selectedId, pulse) => {
    const key = explode.toFixed(4);
    if (key !== lastKey) {
      lastKey = key;
      for (const {im, list} of Object.values(byType)) {
        list.forEach((d, i) => {
          worldOf(d.vehicle, d.pos, p);
          m4.makeTranslation(p.x, p.y, p.z);
          im.setMatrixAt(i, m4);
        });
        im.instanceMatrix.needsUpdate = true;
      }
    }
    const d = selectedId && DEVICES.find((x) => x.id === selectedId);
    sel.visible = !!d;
    if (d) {
      worldOf(d.vehicle, d.pos, p);
      const sh = SHAPES[d.type];
      if (sh) {
        sh.geo.computeBoundingBox();
        sh.geo.boundingBox.getSize(size);
      } else size.set(0.6, 0.6, 0.6);
      const k = 1.5 + 0.35 * pulse;
      sel.position.copy(p);
      sel.scale.set(Math.max(0.2, size.x) * k, Math.max(0.2, size.y) * k, Math.max(0.2, size.z) * k);
      sel.material.opacity = 0.6 + 0.4 * pulse;
    }
  };
  return {group, update};
}
