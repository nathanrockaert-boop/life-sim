import * as THREE from 'three';
import { groundY } from './city.js';

const EYE_HEIGHT = 1.65;
const PLAYER_RADIUS = 0.35;
const WALK_SPEED = 3.2;
const RUN_SPEED = 6.0;

function makePlayerBody() {
  const g = new THREE.Group();
  const skin = new THREE.MeshStandardMaterial({ color: 0xe0ac82, roughness: 0.8 });
  const shirt = new THREE.MeshStandardMaterial({ color: 0x35507a, roughness: 0.9 });
  const pants = new THREE.MeshStandardMaterial({ color: 0x2b3140, roughness: 0.9 });
  const hair = new THREE.MeshStandardMaterial({ color: 0x1a1512, roughness: 1 });

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.62, 0.24), shirt);
  torso.position.y = 1.18;
  torso.castShadow = true;
  g.add(torso);

  const hips = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.22, 0.24), pants);
  hips.position.y = 0.82;
  hips.castShadow = true;
  g.add(hips);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), skin);
  head.position.y = 1.66;
  head.scale.set(0.85, 1.1, 0.95);
  head.castShadow = true;
  g.add(head);

  const hairMesh = new THREE.Mesh(new THREE.SphereGeometry(0.145, 12, 10), hair);
  hairMesh.position.y = 1.69;
  hairMesh.scale.set(0.87, 0.9, 0.97);
  g.add(hairMesh);

  const legGeo = new THREE.BoxGeometry(0.15, 0.72, 0.15);
  const armGeo = new THREE.BoxGeometry(0.11, 0.58, 0.11);
  const limbs = [];
  for (const [mat, geo, x, y] of [
    [pants, legGeo, -0.11, 0.72], [pants, legGeo, 0.11, 0.72],
    [shirt, armGeo, -0.27, 1.46], [shirt, armGeo, 0.27, 1.46]
  ]) {
    const pivot = new THREE.Group();
    const m = new THREE.Mesh(geo, mat);
    m.position.y = -(geo.parameters.height) / 2;
    m.castShadow = true;
    pivot.add(m);
    pivot.position.set(x, y, 0);
    g.add(pivot);
    limbs.push(pivot);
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
