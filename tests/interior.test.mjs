import assert from 'node:assert/strict';
import * as THREE from 'three';
import {VEHICLES, GEOM} from '../src/data/train.js';
import {buildInterior} from '../src/three/interior.js';
import {createCameraRig} from '../src/three/camera.js';

const coach = VEHICLES.find((v) => v.coach === 'C');
const trainDirection = new THREE.Vector3(1, 0, 0);
const carTurn = (flip) => new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), flip ? Math.PI : 0);

for (const flip of [true, false]) {
  const interior = buildInterior({v: coach, driving: false, len: GEOM.interLen, flip});
  const seatMeshes = interior.children.filter((child) => child.isInstancedMesh).slice(0, 2);
  assert.equal(seatMeshes.reduce((count, mesh) => count + mesh.count, 0), interior.userData.seats.std * 2);
  assert.ok(seatMeshes[0].material.color.r > seatMeshes[0].material.color.g);
  assert.ok(seatMeshes[0].material.color.b > seatMeshes[0].material.color.g);
  const tables = interior.children.find((child) => child.userData.role === 'seat-table');
  assert.ok(tables && tables.count > 0, 'saloon rows should have small tables between them');
  assert.equal(tables.material.color.getHexString(), 'ffffff');
  for (const mesh of seatMeshes) {
    const matrix = new THREE.Matrix4();
    for (let i = 0; i < mesh.count; i++) {
      matrix.fromArray(mesh.instanceMatrix.array, i * 16);
      const direction = new THREE.Vector3(1, 0, 0).transformDirection(matrix).applyQuaternion(carTurn(flip));
      assert.ok(direction.dot(trainDirection) > 0.999, `coach ${coach.coach} seat ${i} faces against travel`);
    }
  }
}

const firstClassInterior = buildInterior({v: VEHICLES[0], driving: true, len: GEOM.drivingLen, flip: true});
const firstClassSeats = firstClassInterior.children.find((child) => child.isInstancedMesh);
assert.ok(firstClassSeats.material.color.r > firstClassSeats.material.color.g);
assert.ok(firstClassSeats.material.color.b > firstClassSeats.material.color.g);

const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 1000);
const rig = createCameraRig(camera);
rig.enterInterior({x: 0, minX: -10, maxX: 10});
rig.update(1 / 60, 0, 0, true);
assert.equal(rig.interiorActive, true);
const startX = camera.position.x;
rig.setMoveKey('w', true);
rig.update(0.1, 0, 0);
rig.setMoveKey('w', false);
assert.ok(camera.position.x > startX, 'W should walk forward along the train');
rig.drag(100, 0);
rig.update(0, 0, 0);
assert.ok(camera.getWorldDirection(new THREE.Vector3()).z > 0, 'dragging right should turn the view right');
rig.setView('hero');
assert.equal(rig.interiorActive, false);

console.log('PASS  seats face the train direction in flipped and unflipped coaches');
console.log('PASS  standard and first-class seats are purple with instanced white tables');
console.log('PASS  interior view supports mouse-look and bounded forward movement');
