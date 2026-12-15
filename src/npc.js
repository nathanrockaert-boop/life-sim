import * as THREE from 'three';
import { groundY } from './city.js';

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
  const skin = new THREE.MeshStandardMaterial({
    color: SKIN_TONES[Math.floor(rand() * SKIN_TONES.length)],
    roughness: 0.8
  });
  const shirt = new THREE.MeshStandardMaterial({
    color: SHIRT_COLORS[Math.floor(rand() * SHIRT_COLORS.length)],
    roughness: 0.9
  });
  const pants = new THREE.MeshStandardMaterial({
    color: PANTS_COLORS[Math.floor(rand() * PANTS_COLORS.length)],
    roughness: 0.9
  });
  const hair = new THREE.MeshStandardMaterial({
    color: [0x1a1512, 0x3a2a1a, 0x6b5233, 0x9a9a9a][Math.floor(rand() * 4)],
    roughness: 1
  });

  const torso = new THREE.Mesh(getGeo('torso', () => new THREE.BoxGeometry(0.42, 0.62, 0.24)), shirt);
  torso.position.y = 1.18;
  torso.castShadow = true;
  g.add(torso);

  const hips = new THREE.Mesh(getGeo('hips', () => new THREE.BoxGeometry(0.4, 0.22, 0.24)), pants);
  hips.position.y = 0.82;
  hips.castShadow = true;
  g.add(hips);

  const head = new THREE.Mesh(getGeo('head', () => new THREE.SphereGeometry(0.14, 12, 10)), skin);
  head.position.y = 1.66;
  head.scale.set(0.85, 1.1, 0.95);
  head.castShadow = true;
  g.add(head);

  const hairMesh = new THREE.Mesh(getGeo('hair', () => new THREE.SphereGeometry(0.145, 12, 10)), hair);
  hairMesh.position.y = 1.69;
  hairMesh.scale.set(0.87, 0.9, 0.97);
  g.add(hairMesh);

  function makeLimb(mat, len, thick) {
    const pivot = new THREE.Group();
    const m = new THREE.Mesh(getGeo(`limb${len}${thick}`, () => new THREE.BoxGeometry(thick, len, thick)), mat);
    m.position.y = -len / 2;
    m.castShadow = true;
    pivot.add(m);
    return pivot;
  }

  const legL = makeLimb(pants, 0.72, 0.15);
  legL.position.set(-0.11, 0.72, 0);
  const legR = makeLimb(pants, 0.72, 0.15);
  legR.position.set(0.11, 0.72, 0);
  const armL = makeLimb(shirt, 0.58, 0.11);
  armL.position.set(-0.27, 1.46, 0);
  const armR = makeLimb(shirt, 0.58, 0.11);
  armR.position.set(0.27, 1.46, 0);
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
