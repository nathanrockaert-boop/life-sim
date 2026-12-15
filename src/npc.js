import * as THREE from 'three';
import { groundY } from './city.js';
import { pickName } from './chat.js';

const SKIN_TONES = [0xf1c7a3, 0xe0ac82, 0xc68b59, 0x8d5a3a, 0x5c3a24, 0xffdbb4];
const SHIRT_COLORS = [0x35507a, 0x7a3535, 0x3f6b3f, 0x6b6b6b, 0xd9c9a3, 0x27282c, 0x8a5f9e, 0xc77f4a];
const PANTS_COLORS = [0x2b3140, 0x40342b, 0x1f2229, 0x555a63, 0x33383f];

const geoCache = {};
function getGeo(key, make) {
  if (!geoCache[key]) geoCache[key] = make();
  return geoCache[key];
}

function makeHuman(rand) {
  const g = new THREE.Group();
  const female = rand() < 0.5;
  const skin = new THREE.MeshStandardMaterial({
    color: SKIN_TONES[Math.floor(rand() * SKIN_TONES.length)],
    roughness: 0.65
  });
  const shirt = new THREE.MeshStandardMaterial({
    color: SHIRT_COLORS[Math.floor(rand() * SHIRT_COLORS.length)],
    roughness: 0.85
  });
  const pants = new THREE.MeshStandardMaterial({
    color: female ? PANTS_COLORS[Math.floor(rand() * PANTS_COLORS.length)] : PANTS_COLORS[Math.floor(rand() * PANTS_COLORS.length)],
    roughness: 0.9
  });
  const hairColor = [0x14100d, 0x2e2013, 0x54381e, 0x7a5a30, 0x9a9a9a, 0x0d0d0f][Math.floor(rand() * 6)];
  const hair = new THREE.MeshStandardMaterial({ color: hairColor, roughness: 1 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0x18181a, roughness: 0.7 });

  const hips = new THREE.Mesh(getGeo('hips', () => new THREE.SphereGeometry(0.19, 10, 8)), pants);
  hips.position.y = 0.88;
  hips.scale.set(1, 0.7, 0.8);
  hips.castShadow = true;
  g.add(hips);

  const torso = new THREE.Mesh(getGeo('torso', () => new THREE.CapsuleGeometry(0.165, 0.34, 4, 10)), shirt);
  torso.position.y = 1.2;
  torso.scale.set(1.15, 1, 0.78);
  torso.castShadow = true;
  g.add(torso);

  for (const sx of [-1, 1]) {
    const shoulder = new THREE.Mesh(getGeo('shoulder', () => new THREE.SphereGeometry(0.085, 8, 6)), shirt);
    shoulder.position.set(sx * 0.21, 1.4, 0);
    shoulder.castShadow = true;
    g.add(shoulder);
  }

  const neck = new THREE.Mesh(getGeo('neck', () => new THREE.CylinderGeometry(0.045, 0.055, 0.09, 8)), skin);
  neck.position.y = 1.51;
  g.add(neck);

  const head = new THREE.Mesh(getGeo('head', () => new THREE.SphereGeometry(0.125, 14, 12)), skin);
  head.position.y = 1.66;
  head.scale.set(0.88, 1.08, 0.94);
  head.castShadow = true;
  g.add(head);

  const eyeMat = getGeo('eyeMat', () => new THREE.MeshStandardMaterial({ color: 0x14161a, roughness: 0.3 }));
  for (const sx of [-1, 1]) {
    const eye = new THREE.Mesh(getGeo('eye', () => new THREE.SphereGeometry(0.015, 6, 5)), eyeMat);
    eye.position.set(sx * 0.045, 1.68, 0.108);
    g.add(eye);
  }

  const hairDome = new THREE.Mesh(
    getGeo('hairDome', () => new THREE.SphereGeometry(0.13, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.62)),
    hair
  );
  hairDome.position.y = 1.665;
  hairDome.scale.set(0.95, 1.15, 0.98);
  hairDome.rotation.x = -0.12;
  g.add(hairDome);
  if (female) {
    const hairBack = new THREE.Mesh(getGeo('hairBack', () => new THREE.SphereGeometry(0.1, 10, 8)), hair);
    hairBack.position.set(0, 1.52, -0.075);
    hairBack.scale.set(1.15, 1.7, 0.75);
    g.add(hairBack);
  }

  function makeLimb(mat, radius, length, tip) {
    const pivot = new THREE.Group();
    const m = new THREE.Mesh(getGeo(`caps${radius}${length}`, () => new THREE.CapsuleGeometry(radius, length, 4, 8)), mat);
    m.position.y = -(length / 2 + radius * 0.5);
    m.castShadow = true;
    pivot.add(m);
    if (tip) {
      const t = new THREE.Mesh(getGeo(`tip${radius}${length}`, () => new THREE.SphereGeometry(radius * 1.05, 8, 6)), tip);
      t.position.y = -(length + radius * 1.4);
      t.castShadow = true;
      pivot.add(t);
    }
    return pivot;
  }

  const legL = makeLimb(pants, 0.068, 0.5, null);
  legL.position.set(-0.1, 0.86, 0);
  const legR = makeLimb(pants, 0.068, 0.5, null);
  legR.position.set(0.1, 0.86, 0);
  for (const [side, pivot] of [[-1, legL], [1, legR]]) {
    const shoe = new THREE.Mesh(getGeo('shoe', () => new THREE.BoxGeometry(0.11, 0.07, 0.24)), shoeMat);
    shoe.position.set(0, -0.77, 0.05);
    shoe.castShadow = true;
    pivot.add(shoe);
  }
  const armL = makeLimb(female ? skin : shirt, 0.048, 0.36, skin);
  armL.position.set(-0.25, 1.4, 0);
  armL.rotation.z = 0.08;
  const armR = makeLimb(female ? skin : shirt, 0.048, 0.36, skin);
  armR.position.set(0.25, 1.4, 0);
  armR.rotation.z = -0.08;
  g.add(legL, legR, armL, armR);

  return { group: g, torso, head, legL, legR, armL, armR };
}

export class Npc {
  constructor(scene, waypoints, startNode, rng) {
    this.rng = rng;
    this.wp = waypoints;
    const human = makeHuman(rng);
    this.group = human.group;
    this.torso = human.torso;
    this.head = human.head;
    this.legs = [human.legL, human.legR];
    this.arms = [human.armL, human.armR];
    this.speed = 1.2 + rng() * 0.8;
    this.node = startNode;
    this.prevNode = null;
    this.target = startNode;
    this.pos = new THREE.Vector2(startNode.x, startNode.z);
    this.yaw = rng() * Math.PI * 2;
    this.state = 'idle';
    this.timer = rng() * 3;
    this.phase = rng() * Math.PI * 2;
    this.group.position.set(startNode.x, groundY(startNode.x, startNode.z), startNode.z);
    this.group.rotation.y = this.yaw;
    this.group.scale.setScalar(0.92 + rng() * 0.14);
    this.name = pickName(rng);
    this.chatPause = false;
    this.chatFace = null;
    scene.add(this.group);
  }

  pickNext() {
    if (this.path) return this.path[this.pathIdx];
    const opts = this.target.links.filter(l => l !== this.node);
    const pool = opts.length ? opts : this.target.links;
    if (!pool.length) return this.target;
    return pool[Math.floor(this.rng() * pool.length)];
  }

  advancePath() {
    this.pathIdx += this.pathDir;
    if (this.pathIdx >= this.path.length) {
      this.pathDir = -1;
      this.pathIdx = this.path.length - 2;
    } else if (this.pathIdx < 0) {
      this.pathDir = 1;
      this.pathIdx = 1;
    }
  }

  update(dt, time) {
    if (this.chatPause) {
      this.state = 'idle';
      this.timer = Math.max(this.timer, 1);
      if (this.chatFace) {
        const dx = this.chatFace.x - this.pos.x;
        const dz = this.chatFace.z - this.pos.y;
        this.yaw = Math.atan2(dx, dz);
      }
    }
    if (this.state === 'idle') {
      this.timer -= dt;
      this.phase *= 0.9;
      if (this.timer <= 0) {
        this.target = this.pickNext();
        this.state = 'walk';
      }
    } else {
      const dx = this.target.x - this.pos.x;
      const dz = this.target.z - this.pos.y;
      const dist = Math.hypot(dx, dz);
      if (dist < 0.15) {
        this.node = this.target;
        this.pos.set(this.target.x, this.target.z);
        this.state = 'idle';
        if (this.path) {
          const indoor = this.target.indoor;
          this.timer = indoor ? 4 + this.rng() * 10 : 0.1 + this.rng() * 0.4;
          this.advancePath();
        } else {
          this.timer = this.target.indoor ? 3 + this.rng() * 8
            : this.rng() < 0.35 ? 1 + this.rng() * 4
            : 0.1 + this.rng() * 0.4;
        }
      } else {
        const step = Math.min(this.speed * dt, dist);
        this.pos.x += (dx / dist) * step;
        this.pos.y += (dz / dist) * step;
        const targetYaw = Math.atan2(dx, dz);
        let diff = targetYaw - this.yaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        this.yaw += diff * Math.min(1, dt * 8);
        this.phase += dt * this.speed * 4.2;
      }
    }

    const swing = Math.sin(this.phase) * 0.55;
    this.legs[0].rotation.x = swing;
    this.legs[1].rotation.x = -swing;
    this.arms[0].rotation.x = -swing * 0.7;
    this.arms[1].rotation.x = swing * 0.7;
    if (this.state === 'idle') {
      this.torso.scale.y = 1 + Math.sin(time * 1.8 + this.phase) * 0.015;
      this.head.rotation.y = Math.sin(time * 0.55 + this.phase) * 0.5;
    } else {
      this.torso.scale.y = 1;
      this.head.rotation.y *= 0.9;
    }
    const sway = Math.sin(time * 1.2 + this.phase) * 0.02;
    const bob = Math.abs(Math.sin(this.phase)) * 0.035;
    const gy = groundY(this.pos.x, this.pos.y);
    this.group.position.set(this.pos.x, gy + bob, this.pos.y);
    this.group.rotation.set(sway, this.yaw, 0);
  }
}

export function spawnNpcs(scene, waypoints, cafeDoor, cafeInside, count, seed) {
  let s = seed >>> 0;
  const rng = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
  const outdoor = waypoints.filter(w => !w.indoor);
  const npcs = [];
  for (let k = 0; k < count; k++) {
    const start = outdoor[Math.floor(rng() * outdoor.length)];
    npcs.push(new Npc(scene, waypoints, start, rng));
  }
  const cafeSidewalk = outdoor.find(w => Math.abs(w.x) < 0.05 && Math.abs(w.z + 18) < 0.05);
  const cafePath = [cafeSidewalk, cafeDoor, cafeInside].filter(Boolean);
  for (let k = 0; k < 2; k++) {
    const npc = new Npc(scene, waypoints, cafePath[0], rng);
    npc.path = cafePath;
    npc.pathIdx = 1;
    npc.pathDir = 1;
    npc.state = 'idle';
    npc.timer = 1 + rng() * 3;
    npcs.push(npc);
  }
  return npcs;
}
