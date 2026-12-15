import * as THREE from 'three';
import { groundY } from './city.js';

const EYE_HEIGHT = 1.65;
const PLAYER_RADIUS = 0.35;
const WALK_SPEED = 3.2;
const RUN_SPEED = 6.0;

function makePlayerBody() {
  const g = new THREE.Group();
  const skin = new THREE.MeshStandardMaterial({ color: 0xe0ac82, roughness: 0.65 });
  const shirt = new THREE.MeshStandardMaterial({ color: 0x35507a, roughness: 0.85 });
  const pants = new THREE.MeshStandardMaterial({ color: 0x2b3140, roughness: 0.9 });
  const hair = new THREE.MeshStandardMaterial({ color: 0x14100d, roughness: 1 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0x18181a, roughness: 0.7 });

  const hips = new THREE.Mesh(new THREE.SphereGeometry(0.19, 10, 8), pants);
  hips.position.y = 0.88;
  hips.scale.set(1, 0.7, 0.8);
  hips.castShadow = true;
  g.add(hips);

  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.165, 0.34, 4, 10), shirt);
  torso.position.y = 1.2;
  torso.scale.set(1.15, 1, 0.78);
  torso.castShadow = true;
  g.add(torso);

  for (const sx of [-1, 1]) {
    const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 6), shirt);
    shoulder.position.set(sx * 0.21, 1.4, 0);
    shoulder.castShadow = true;
    g.add(shoulder);
  }

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.09, 8), skin);
  neck.position.y = 1.51;
  g.add(neck);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.125, 14, 12), skin);
  head.position.y = 1.66;
  head.scale.set(0.88, 1.08, 0.94);
  head.castShadow = true;
  g.add(head);

  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x14161a, roughness: 0.3 });
  for (const sx of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.015, 6, 5), eyeMat);
    eye.position.set(sx * 0.045, 1.68, 0.108);
    g.add(eye);
  }

  const hairDome = new THREE.Mesh(
    new THREE.SphereGeometry(0.13, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.62),
    hair
  );
  hairDome.position.y = 1.665;
  hairDome.scale.set(0.95, 1.15, 0.98);
  hairDome.rotation.x = -0.12;
  g.add(hairDome);

  const limbs = [];
  const limbSpecs = [
    [pants, 0.068, 0.5, null, -0.1, 0.86], [pants, 0.068, 0.5, null, 0.1, 0.86],
    [shirt, 0.048, 0.36, skin, -0.25, 1.4], [shirt, 0.048, 0.36, skin, 0.25, 1.4]
  ];
  for (const [mat, radius, length, tip, x, y] of limbSpecs) {
    const pivot = new THREE.Group();
    const m = new THREE.Mesh(new THREE.CapsuleGeometry(radius, length, 4, 8), mat);
    m.position.y = -(length / 2 + radius * 0.5);
    m.castShadow = true;
    pivot.add(m);
    if (tip) {
      const t = new THREE.Mesh(new THREE.SphereGeometry(radius * 1.05, 8, 6), tip);
      t.position.y = -(length + radius * 1.4);
      t.castShadow = true;
      pivot.add(t);
    }
    pivot.position.set(x, y, 0);
    g.add(pivot);
    limbs.push(pivot);
  }
  for (const idx of [0, 1]) {
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.07, 0.24), shoeMat);
    shoe.position.set(0, -0.77, 0.05);
    shoe.castShadow = true;
    limbs[idx].add(shoe);
  }
  return { group: g, limbs };
}

export class Player {
  constructor(scene, camera, colliders, domElement, game) {
    this.game = game || null;
    this.camera = camera;
    this.colliders = colliders;
    this.pos = new THREE.Vector3(0, 0, -30);
    this.yaw = Math.PI;
    this.pitch = 0;
    this.keys = new Set();
    this.thirdPerson = false;
    this.walkPhase = 0;
    this.body = makePlayerBody();
    scene.add(this.body.group);
    this.body.group.position.copy(this.pos);

    this.velocity = new THREE.Vector3();

    domElement.addEventListener('click', () => {
      if (document.pointerLockElement !== domElement) domElement.requestPointerLock();
    });
    document.addEventListener('pointerlockchange', () => {
      this.locked = document.pointerLockElement === domElement;
    });
    document.addEventListener('mousemove', (e) => {
      if (!this.locked) return;
      this.yaw -= e.movementX * 0.0022;
      this.pitch -= e.movementY * 0.0022;
      this.pitch = Math.max(-1.45, Math.min(1.45, this.pitch));
    });
    window.addEventListener('keydown', (e) => {
      this.keys.add(e.code);
      if (e.code === 'KeyV') this.thirdPerson = !this.thirdPerson;
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.code));
  }

  resolveCollision(nextX, nextZ) {
    let x = nextX;
    let z = nextZ;
    for (const c of this.colliders) {
      const nearestX = Math.max(c.x0, Math.min(x, c.x1));
      const nearestZ = Math.max(c.z0, Math.min(z, c.z1));
      const dx = x - nearestX;
      const dz = z - nearestZ;
      const distSq = dx * dx + dz * dz;
      if (distSq < PLAYER_RADIUS * PLAYER_RADIUS) {
        if (distSq > 1e-8) {
          const dist = Math.sqrt(distSq);
          x = nearestX + (dx / dist) * PLAYER_RADIUS;
          z = nearestZ + (dz / dist) * PLAYER_RADIUS;
        } else {
          const toLeft = Math.abs(x - c.x0);
          const toRight = Math.abs(c.x1 - x);
          const toTop = Math.abs(z - c.z0);
          const toBottom = Math.abs(c.z1 - z);
          const min = Math.min(toLeft, toRight, toTop, toBottom);
          if (min === toLeft) x = c.x0 - PLAYER_RADIUS;
          else if (min === toRight) x = c.x1 + PLAYER_RADIUS;
          else if (min === toTop) z = c.z0 - PLAYER_RADIUS;
          else z = c.z1 + PLAYER_RADIUS;
        }
      }
    }
    return { x, z };
  }

  setPhone(up) {
    this.phoneUp = up;
  }

  update(dt) {
    const caffeinated = this.game && this.game.time < this.game.coffeeUntil;
    const injured = this.game && this.game.time < (this.game.limpUntil || 0);
    let speed = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight')
      ? caffeinated ? RUN_SPEED * 1.25 : RUN_SPEED
      : WALK_SPEED;
    if (injured) speed *= 0.55;
    let mx = 0;
    let mz = 0;
    if (this.keys.has('KeyW')) mz -= 1;
    if (this.keys.has('KeyS')) mz += 1;
    if (this.keys.has('KeyA')) mx -= 1;
    if (this.keys.has('KeyD')) mx += 1;

    const moving = mx !== 0 || mz !== 0;
    if (moving) {
      const len = Math.hypot(mx, mz);
      mx /= len;
      mz /= len;
      const sin = Math.sin(this.yaw);
      const cos = Math.cos(this.yaw);
      const worldX = mx * cos + mz * sin;
      const worldZ = -mx * sin + mz * cos;
      const next = this.resolveCollision(
        this.pos.x + worldX * speed * dt,
        this.pos.z + worldZ * speed * dt
      );
      this.pos.x = next.x;
      this.pos.z = next.z;
      this.walkPhase += dt * speed * 2.4;
    } else {
      this.walkPhase *= 0.85;
    }

    const gy = groundY(this.pos.x, this.pos.z);
    this.pos.y = gy;

    const swing = Math.sin(this.walkPhase) * (moving ? 0.55 : 0);
    const [legL, legR, armL, armR] = this.body.limbs;
    legL.rotation.x = swing;
    legR.rotation.x = -swing;
    armL.rotation.x = -swing * 0.7;
    armR.rotation.x = this.phoneUp ? -2.3 : swing * 0.7;
    const bob = moving ? Math.abs(Math.sin(this.walkPhase)) * 0.04 : 0;

    this.body.group.position.set(this.pos.x, this.pos.y + bob, this.pos.z);
    this.body.group.rotation.y = this.yaw;
    this.body.group.visible = this.thirdPerson;

    if (this.thirdPerson) {
      const dist = 4.5;
      const camX = this.pos.x + Math.sin(this.yaw) * Math.cos(this.pitch) * dist;
      const camZ = this.pos.z + Math.cos(this.yaw) * Math.cos(this.pitch) * dist;
      const camY = this.pos.y + EYE_HEIGHT - Math.sin(this.pitch) * dist;
      this.camera.position.set(camX, Math.max(camY, gy + 0.4), camZ);
      this.camera.lookAt(this.pos.x, this.pos.y + EYE_HEIGHT * 0.9, this.pos.z);
    } else {
      this.camera.position.set(this.pos.x, this.pos.y + EYE_HEIGHT + bob, this.pos.z);
      const dir = new THREE.Vector3(
        -Math.sin(this.yaw) * Math.cos(this.pitch),
        Math.sin(this.pitch),
        -Math.cos(this.yaw) * Math.cos(this.pitch)
      );
      this.camera.lookAt(
        this.pos.x + dir.x,
        this.pos.y + EYE_HEIGHT + bob + dir.y,
        this.pos.z + dir.z
      );
    }
  }
}
