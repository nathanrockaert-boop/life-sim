import * as THREE from 'three';

export const BLOCK = 36;
export const ROAD = 12;
export const PITCH = BLOCK + ROAD;
export const GRID_MIN = -2;
export const GRID_MAX = 2;
export const SIDEWALK_H = 0.12;

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function blockCenter(i, j) {
  return { x: i * PITCH, z: j * PITCH };
}

export function groundY(x, z) {
  const half = BLOCK / 2;
  const fi = Math.round(x / PITCH);
  const fj = Math.round(z / PITCH);
  if (fi < GRID_MIN || fi > GRID_MAX || fj < GRID_MIN || fj > GRID_MAX) return 0;
  const c = blockCenter(fi, fj);
  return Math.abs(x - c.x) <= half && Math.abs(z - c.z) <= half ? SIDEWALK_H : 0;
}

function asphaltTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#2c2c2e';
  g.fillRect(0, 0, 256, 256);
  for (let k = 0; k < 2600; k++) {
    const v = Math.floor(Math.random() * 40);
    g.fillStyle = `rgb(${34 + v},${34 + v},${36 + v})`;
    g.fillRect(Math.random() * 256, Math.random() * 256, 1.5, 1.5);
  }
  g.strokeStyle = 'rgba(20,20,22,0.7)';
  g.lineWidth = 1;
  for (let k = 0; k < 5; k++) {
    g.beginPath();
    g.moveTo(Math.random() * 256, 0);
    g.bezierCurveTo(Math.random() * 256, 85, Math.random() * 256, 170, Math.random() * 256, 256);
    g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(40, 40);
  return t;
}

function sidewalkTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#8f8f8a';
  g.fillRect(0, 0, 128, 128);
  for (let k = 0; k < 900; k++) {
    const v = Math.floor(Math.random() * 30);
    g.fillStyle = `rgb(${125 + v},${125 + v},${120 + v})`;
    g.fillRect(Math.random() * 128, Math.random() * 128, 1.2, 1.2);
  }
  g.strokeStyle = '#767671';
  g.lineWidth = 2;
  for (let p = 0; p <= 128; p += 32) {
    g.beginPath();
    g.moveTo(p, 0);
    g.lineTo(p, 128);
    g.moveTo(0, p);
    g.lineTo(128, p);
    g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(9, 9);
  return t;
}

function buildingTextures(rand) {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#93969b';
  g.fillRect(0, 0, 128, 128);
  g.fillStyle = 'rgba(70,72,76,0.5)';
  for (let x = 0; x < 128; x += 32) g.fillRect(x, 0, 3, 128);
  for (let y = 0; y < 128; y += 32) g.fillRect(0, y, 128, 2);
  for (let y = 6; y < 128; y += 32) {
    for (let x = 8; x < 128; x += 32) {
      g.fillStyle = '#6a6d72';
      g.fillRect(x - 2, y - 2, 18, 20);
      const grad = g.createLinearGradient(x, y, x, y + 16);
      grad.addColorStop(0, rand() < 0.5 ? '#3d4d5e' : '#4e6072');
      grad.addColorStop(1, '#22303e');
      g.fillStyle = grad;
      g.fillRect(x, y, 14, 16);
      g.fillStyle = 'rgba(255,255,255,0.18)';
      g.fillRect(x, y, 14, 3);
    }
  }
  const e = document.createElement('canvas');
  e.width = 128;
  e.height = 128;
  const ge = e.getContext('2d');
  ge.fillStyle = '#000000';
  ge.fillRect(0, 0, 128, 128);
  for (let y = 6; y < 128; y += 32) {
    for (let x = 8; x < 128; x += 32) {
      if (rand() < 0.28) {
        ge.fillStyle = rand() < 0.5 ? '#ffd9a0' : '#cfe0ee';
        ge.fillRect(x, y, 14, 16);
      }
    }
  }
  const map = new THREE.CanvasTexture(c);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  const emissiveMap = new THREE.CanvasTexture(e);
  emissiveMap.wrapS = THREE.RepeatWrapping;
  emissiveMap.wrapT = THREE.RepeatWrapping;
  const repeat = [1 + Math.floor(rand() * 3), 2 + Math.floor(rand() * 4)];
  map.repeat.set(repeat[0], repeat[1]);
  emissiveMap.repeat.set(repeat[0], repeat[1]);
  return { map, emissiveMap };
}

function buildingMaterial(rand, windowMats) {
  const { map, emissiveMap } = buildingTextures(rand);
  const base = new THREE.Color().setHSL(0.08 + rand() * 0.08, 0.05 + rand() * 0.1, 0.45 + rand() * 0.25);
  const m = new THREE.MeshStandardMaterial({
    color: base,
    map,
    roughness: 0.9,
    metalness: 0,
    emissive: 0xffd9a0,
    emissiveMap,
    emissiveIntensity: 0
  });
  windowMats.push(m);
  return m;
}

function addCollider(colliders, x0, z0, x1, z1) {
  colliders.push({ x0, z0, x1, z1 });
}

export const carHeadlightMat = new THREE.MeshStandardMaterial({
  color: 0xfff6d8,
  emissive: 0xffedbb,
  emissiveIntensity: 0.35
});
const carTaillightMat = new THREE.MeshStandardMaterial({
  color: 0x801515,
  emissive: 0xff2a1a,
  emissiveIntensity: 0.35
});
const carTrimMat = new THREE.MeshStandardMaterial({ color: 0x1d2126, roughness: 0.5, metalness: 0.6 });
const carGlassMat = new THREE.MeshStandardMaterial({ color: 0x10171f, roughness: 0.1, metalness: 0.7 });

export function makeCar(rand) {
  const g = new THREE.Group();
  const colors = [0x992222, 0x223366, 0xdddddd, 0x222222, 0x777777, 0x2a6e4f, 0xb07830, 0x50424e];
  const bodyMat = new THREE.MeshStandardMaterial({
    color: colors[Math.floor(rand() * colors.length)],
    roughness: 0.3,
    metalness: 0.55
  });

  const lower = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.42, 4.25), bodyMat);
  lower.position.y = 0.52;
  lower.castShadow = true;
  g.add(lower);
  const hood = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.3, 4.05), bodyMat);
  hood.position.y = 0.82;
  hood.castShadow = true;
  g.add(hood);
  const cabin = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), carGlassMat);
  cabin.scale.set(0.72, 0.42, 1.05);
  cabin.position.set(0, 1.06, -0.25);
  cabin.castShadow = true;
  g.add(cabin);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.06, 1.85), bodyMat);
  roof.position.set(0, 1.24, -0.25);
  g.add(roof);

  for (const z of [2.1, -2.1]) {
    const bumper = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.2, 0.18), carTrimMat);
    bumper.position.set(0, 0.42, z);
    g.add(bumper);
  }
  for (const sx of [-1, 1]) {
    const light = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), carHeadlightMat);
    light.scale.set(1, 0.7, 0.5);
    light.position.set(sx * 0.55, 0.78, 2.12);
    g.add(light);
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.1, 0.05), carTaillightMat);
    tail.position.set(sx * 0.55, 0.8, -2.14);
    g.add(tail);
  }

  const wheelGeo = new THREE.CylinderGeometry(0.33, 0.33, 0.24, 14);
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x0e0e10, roughness: 0.9 });
  const hubGeo = new THREE.CylinderGeometry(0.14, 0.14, 0.26, 10);
  const hubMat = new THREE.MeshStandardMaterial({ color: 0xb8bcc2, roughness: 0.3, metalness: 0.8 });
  for (const [wx, wz] of [[-0.86, 1.45], [0.86, 1.45], [-0.86, -1.45], [0.86, -1.45]]) {
    const w = new THREE.Mesh(wheelGeo, wheelMat);
    w.rotation.z = Math.PI / 2;
    w.position.set(wx, 0.33, wz);
    g.add(w);
    const hub = new THREE.Mesh(hubGeo, hubMat);
    hub.rotation.z = Math.PI / 2;
    hub.position.set(wx, 0.33, wz);
    g.add(hub);
  }
  return g;
}

function makeTree(rand) {
  const g = new THREE.Group();
  const trunkH = 1.4 + rand() * 1.2;
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.13, 0.22, trunkH, 8),
    new THREE.MeshStandardMaterial({ color: 0x5a4632, roughness: 1 })
  );
  trunk.position.y = trunkH / 2;
  trunk.castShadow = true;
  g.add(trunk);
  const foliageMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color().setHSL(0.26 + rand() * 0.06, 0.4 + rand() * 0.2, 0.2 + rand() * 0.14),
    roughness: 1
  });
  const blobs = 3 + Math.floor(rand() * 3);
  for (let k = 0; k < blobs; k++) {
    const s = 0.8 + rand() * 0.8;
    const blob = new THREE.Mesh(new THREE.SphereGeometry(s, 8, 6), foliageMat);
    blob.position.set((rand() - 0.5) * 1.4, trunkH + 0.5 + rand() * 1.1, (rand() - 0.5) * 1.4);
    blob.castShadow = true;
    g.add(blob);
  }
  return g;
}

function makeBench() {
  const g = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x6e5238, roughness: 0.9 });
  const metalMat = new THREE.MeshStandardMaterial({ color: 0x2c2f33, roughness: 0.5, metalness: 0.6 });
  const seat = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.08, 0.55), woodMat);
  seat.position.y = 0.48;
  seat.castShadow = true;
  g.add(seat);
  const back = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.5, 0.07), woodMat);
  back.position.set(0, 0.78, -0.26);
  back.rotation.x = -0.15;
  back.castShadow = true;
  g.add(back);
  for (const lx of [-0.75, 0.75]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.48, 0.5), metalMat);
    leg.position.set(lx, 0.24, 0);
    g.add(leg);
  }
  return g;
}

function makeStreetlight(bulbMat) {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: 0x3a3f44, roughness: 0.6, metalness: 0.5 });
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 5.4, 8), mat);
  pole.position.y = 2.7;
  pole.castShadow = true;
  g.add(pole);
  const arm = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.08, 0.08), mat);
  arm.position.set(0.65, 5.35, 0);
  g.add(arm);
  const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.14, 0.24), bulbMat);
  bulb.position.set(1.25, 5.26, 0);
  g.add(bulb);
  return g;
}

function buildCafe(scene, colliders, cx, cz, game, doors, interactables) {
  const wallMat = new THREE.MeshStandardMaterial({ color: 0xb8a98c, roughness: 0.85 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x9fc2d8,
    roughness: 0.08,
    metalness: 0.6,
    transparent: true,
    opacity: 0.35
  });
  const halfX = 9;
  const halfZ = 6;
  const wallH = 3.2;
  const th = 0.35;
  const doorW = 2.6;
  const doorX0 = -doorW / 2;
  const doorX1 = doorW / 2;
  const southZ = -halfZ;

  const floor = new THREE.Mesh(
    new THREE.BoxGeometry(halfX * 2, SIDEWALK_H * 2, halfZ * 2),
    new THREE.MeshStandardMaterial({ color: 0x7a6a55, roughness: 0.9 })
  );
  floor.position.set(cx, 0, cz);
  floor.receiveShadow = true;
  scene.add(floor);

  function wall(x0, x1, z0, z1) {
    const w = Math.abs(x1 - x0) || th;
    const d = Math.abs(z1 - z0) || th;
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, wallH, d), wallMat);
    m.position.set((x0 + x1) / 2, wallH / 2, (z0 + z1) / 2);
    m.castShadow = true;
    m.receiveShadow = true;
    scene.add(m);
    addCollider(colliders, Math.min(x0, x1) - 0.1, Math.min(z0, z1) - 0.1, Math.max(x0, x1) + 0.1, Math.max(z0, z1) + 0.1);
  }

  wall(cx + doorX1, cx + halfX, cz + southZ - th / 2, cz + southZ + th / 2);
  wall(cx + doorX0 - 2.4, cx + doorX0, cz + southZ - th / 2, cz + southZ + th / 2);
  const glassPane = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.2, 0.08), glassMat);
  glassPane.position.set(cx + doorX0 - 1.2, 1.5, cz + southZ);
  scene.add(glassPane);

  wall(cx + halfX - th / 2, cx + halfX + th / 2, cz + southZ, cz + halfZ);
  wall(cx - halfX - th / 2, cx - halfX + th / 2, cz + southZ, cz + halfZ);
  wall(cx - halfX, cx + halfX, cz + halfZ - th / 2, cz + halfZ + th / 2);

  const roof = new THREE.Mesh(new THREE.BoxGeometry(halfX * 2 + 0.6, 0.3, halfZ * 2 + 0.6), wallMat);
  roof.position.set(cx, wallH + 0.15, cz);
  roof.castShadow = true;
  scene.add(roof);

  const sign = new THREE.Mesh(
    new THREE.BoxGeometry(5, 0.8, 0.2),
    new THREE.MeshStandardMaterial({ color: 0x274036, roughness: 0.5, emissive: 0x1a3326, emissiveIntensity: 0.4 })
  );
  sign.position.set(cx, wallH - 0.5, cz + southZ - 0.25);
  scene.add(sign);

  const counter = new THREE.Mesh(
    new THREE.BoxGeometry(5, 1.05, 0.8),
    new THREE.MeshStandardMaterial({ color: 0x4a3826, roughness: 0.7 })
  );
  counter.position.set(cx - 3, wallH / 2 - 0.55, cz + 2.5);
  counter.castShadow = true;
  scene.add(counter);
  addCollider(colliders, cx - 5.6, cz + 2, cx - 0.4, cz + 3);

  for (const [tx, tz] of [[4, -2], [-5.5, -3], [-6, 1]]) {
    const table = new THREE.Mesh(
      new THREE.CylinderGeometry(0.7, 0.7, 0.06, 16),
      new THREE.MeshStandardMaterial({ color: 0xd8cfc0, roughness: 0.6 })
    );
    table.position.set(cx + tx, 0.85, cz + tz);
    scene.add(table);
    const leg = new THREE.Mesh(
      new THREE.CylinderGeometry(0.07, 0.07, 0.85, 8),
      new THREE.MeshStandardMaterial({ color: 0x333333 })
    );
    leg.position.set(cx + tx, 0.43, cz + tz);
    scene.add(leg);
    addCollider(colliders, cx + tx - 0.8, cz + tz - 0.8, cx + tx + 0.8, cz + tz + 0.8);
  }

  for (const [lx, lz] of [[-4, 0], [4, 0]]) {
    const lamp = new THREE.Mesh(
      new THREE.SphereGeometry(0.14, 10, 8),
      new THREE.MeshStandardMaterial({ color: 0xfff6dd, emissive: 0xffe9b0, emissiveIntensity: 1.4 })
    );
    lamp.position.set(cx + lx, wallH - 0.3, cz + lz);
    scene.add(lamp);
    const light = new THREE.PointLight(0xffe8c0, 12, 15, 2);
    light.position.set(cx + lx, wallH - 0.5, cz + lz);
    scene.add(light);
  }

  const panelGeo = new THREE.BoxGeometry(1.3, 2.4, 0.06);
  const panelL = new THREE.Mesh(panelGeo, glassMat);
  panelL.position.set(cx - 0.65, 1.2, cz + southZ);
  const panelR = new THREE.Mesh(panelGeo, glassMat);
  panelR.position.set(cx + 0.65, 1.2, cz + southZ);
  scene.add(panelL, panelR);

  const door = {
    x: cx,
    z: cz + southZ,
    auto: true,
    offset: 0,
    target: 0,
    update(dt) {
      const diff = this.target - this.offset;
      this.offset += Math.sign(diff) * Math.min(Math.abs(diff), dt * 2.2);
      panelL.position.x = cx - 0.65 - this.offset;
      panelR.position.x = cx + 0.65 + this.offset;
    },
    collider() {
      return this.offset < 0.4
        ? { x0: cx - 1.4, z0: cz + southZ - 0.15, x1: cx + 1.4, z1: cz + southZ + 0.15 }
        : null;
    }
  };
  doors.push(door);

  interactables.push({
    x: cx - 3,
    z: cz + 1.4,
    radius: 2,
    label: () => 'Buy a coffee — $4  [E]',
    action() {
      if (game.wallet < 4) return 'Not enough money';
      game.wallet -= 4;
      game.coffeeUntil = game.time + 90;
      return 'Coffee bought — you feel energized';
    }
  });
  interactables.push({
    x: cx + 6.5,
    z: cz + 3.5,
    radius: 2.2,
    label: () =>
      game.time >= game.workReadyAt ? 'Work a barista shift — +$140  [E]' : 'Too tired — come back later',
    action() {
      if (game.time < game.workReadyAt) return 'You are too tired right now';
      game.workReadyAt = game.time + 60;
      game.wallet += 140;
      return 'Shift done — +$140';
    }
  });
}

function buildHouse(scene, colliders, cx, cz, game, doors, interactables, windowMats, rand, name, price, ownedHouses) {
  const halfX = 5.5;
  const halfZ = 4.5;
  const wallH = 2.9;
  const th = 0.3;
  const doorW = 1.2;
  const southZ = -halfZ;
  const wallMat = buildingMaterial(rand, windowMats);
  const owned = { value: false };

  const floor = new THREE.Mesh(
    new THREE.BoxGeometry(halfX * 2, SIDEWALK_H * 2, halfZ * 2),
    new THREE.MeshStandardMaterial({ color: 0x8a7a62, roughness: 0.9 })
  );
  floor.position.set(cx, 0, cz);
  floor.receiveShadow = true;
  scene.add(floor);

  function wall(x0, x1, z0, z1) {
    const w = Math.abs(x1 - x0) || th;
    const d = Math.abs(z1 - z0) || th;
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, wallH, d), wallMat);
    m.position.set((x0 + x1) / 2, wallH / 2, (z0 + z1) / 2);
    m.castShadow = true;
    m.receiveShadow = true;
    scene.add(m);
    addCollider(colliders, Math.min(x0, x1) - 0.1, Math.min(z0, z1) - 0.1, Math.max(x0, x1) + 0.1, Math.max(z0, z1) + 0.1);
  }

  wall(cx - halfX, cx - doorW / 2, cz + southZ - th / 2, cz + southZ + th / 2);
  wall(cx + doorW / 2, cx + halfX, cz + southZ - th / 2, cz + southZ + th / 2);
  wall(cx + halfX - th / 2, cx + halfX + th / 2, cz + southZ, cz + halfZ);
  wall(cx - halfX - th / 2, cx - halfX + th / 2, cz + southZ, cz + halfZ);
  wall(cx - halfX, cx + halfX, cz + halfZ - th / 2, cz + halfZ + th / 2);

  const roof = new THREE.Mesh(
    new THREE.ConeGeometry(Math.max(halfX, halfZ) * 1.35, 1.8, 4),
    new THREE.MeshStandardMaterial({ color: 0x5d3f2e, roughness: 0.9 })
  );
  roof.position.set(cx, wallH + 0.9, cz);
  roof.rotation.y = Math.PI / 4;
  roof.castShadow = true;
  scene.add(roof);

  const doorMat = new THREE.MeshStandardMaterial({ color: 0x5d3a24, roughness: 0.7 });
  const pivot = new THREE.Group();
  pivot.position.set(cx - doorW / 2, 0, cz + southZ);
  const panel = new THREE.Mesh(new THREE.BoxGeometry(doorW, 2.2, 0.08), doorMat);
  panel.position.set(doorW / 2, 1.1, 0);
  panel.castShadow = true;
  pivot.add(panel);
  scene.add(pivot);

  const door = {
    x: cx,
    z: cz + southZ,
    angle: 0,
    targetAngle: 0,
    locked: true,
    update(dt) {
      const diff = this.targetAngle - this.angle;
      this.angle += Math.sign(diff) * Math.min(Math.abs(diff), dt * 2.4);
      pivot.rotation.y = this.angle;
    },
    collider() {
      return Math.abs(this.angle) < 0.35
        ? { x0: cx - doorW / 2 - 0.1, z0: cz + southZ - 0.15, x1: cx + doorW / 2 + 0.1, z1: cz + southZ + 0.15 }
        : null;
    }
  };
  doors.push(door);

  const bed = new THREE.Mesh(
    new THREE.BoxGeometry(2, 0.5, 1.6),
    new THREE.MeshStandardMaterial({ color: 0x7d6b56, roughness: 0.9 })
  );
  bed.position.set(cx - 3.2, 0.45, cz + 2.6);
  bed.castShadow = true;
  scene.add(bed);
  const mattress = new THREE.Mesh(
    new THREE.BoxGeometry(1.9, 0.18, 1.5),
    new THREE.MeshStandardMaterial({ color: 0xd9d2c4, roughness: 1 })
  );
  mattress.position.set(cx - 3.2, 0.79, cz + 2.6);
  scene.add(mattress);
  const pillow = new THREE.Mesh(
    new THREE.BoxGeometry(0.6, 0.12, 0.4),
    new THREE.MeshStandardMaterial({ color: 0xf2ede2, roughness: 1 })
  );
  pillow.position.set(cx - 3.2, 0.92, cz + 3.05);
  scene.add(pillow);
  addCollider(colliders, cx - 4.3, cz + 1.7, cx - 2.1, cz + 3.5);

  const table = new THREE.Mesh(
    new THREE.CylinderGeometry(0.6, 0.6, 0.05, 14),
    new THREE.MeshStandardMaterial({ color: 0xa8886a, roughness: 0.6 })
  );
  table.position.set(cx + 2.8, 0.82, cz + 2.4);
  scene.add(table);
  const tLeg = new THREE.Mesh(
    new THREE.CylinderGeometry(0.06, 0.06, 0.82, 8),
    new THREE.MeshStandardMaterial({ color: 0x333333 })
  );
  tLeg.position.set(cx + 2.8, 0.41, cz + 2.4);
  scene.add(tLeg);
  addCollider(colliders, cx + 2, cz + 1.6, cx + 3.6, cz + 3.2);

  const lamp = new THREE.Mesh(
    new THREE.SphereGeometry(0.12, 10, 8),
    new THREE.MeshStandardMaterial({ color: 0xfff6dd, emissive: 0xffe9b0, emissiveIntensity: 1.2 })
  );
  lamp.position.set(cx, wallH - 0.35, cz);
  scene.add(lamp);
  const light = new THREE.PointLight(0xffe8c0, 10, 12, 2);
  light.position.set(cx, wallH - 0.5, cz);
  scene.add(light);

  const signPost = new THREE.Mesh(
    new THREE.CylinderGeometry(0.05, 0.05, 1.2, 8),
    new THREE.MeshStandardMaterial({ color: 0x5a4a38, roughness: 0.9 })
  );
  signPost.position.set(cx + 3.2, 0.6, cz + southZ - 1.4);
  scene.add(signPost);
  const signMat = new THREE.MeshStandardMaterial({
    color: 0x2e6e46,
    roughness: 0.6,
    emissive: 0x12301f,
    emissiveIntensity: 0.5
  });
  const sign = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.9, 0.08), signMat);
  sign.position.set(cx + 3.2, 1.5, cz + southZ - 1.4);
  sign.rotation.y = 0.35;
  sign.castShadow = true;
  scene.add(sign);

  interactables.push({
    x: cx + 3.2,
    z: cz + southZ - 1.4,
    radius: 2.4,
    label: () => (owned.value ? null : `Buy ${name} — $${price.toLocaleString()}  [E]`),
    action() {
      if (owned.value) return null;
      if (game.wallet < price) return 'Not enough money';
      game.wallet -= price;
      owned.value = true;
      ownedHouses.push(name);
      door.locked = false;
      signMat.color.set(0xb8912f);
      signMat.emissive.set(0x6e5210);
      return `You bought ${name} — it is yours now`;
    }
  });
  interactables.push({
    x: cx,
    z: cz + southZ - 0.4,
    radius: 1.8,
    label: () =>
      !owned.value
        ? 'Locked'
        : Math.abs(door.angle) < 0.35
          ? 'Open the door  [E]'
          : 'Close the door  [E]',
    action() {
      if (!owned.value) return 'Locked — buy the house first';
      door.targetAngle = Math.abs(door.targetAngle) < 0.1 ? -1.6 : 0;
      return null;
    }
  });
}

function buildMall(scene, colliders, cx, cz, game, doors, interactables, waypoints, findNear, link) {
  const halfX = 14;
  const halfZ = 11;
  const wallH = 6;
  const th = 0.4;
  const doorW = 4.2;
  const southZ = -halfZ;
  const wallMat = new THREE.MeshStandardMaterial({ color: 0xc9c3b4, roughness: 0.85 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x9fc2d8,
    roughness: 0.08,
    metalness: 0.6,
    transparent: true,
    opacity: 0.3
  });

  const floor = new THREE.Mesh(
    new THREE.BoxGeometry(halfX * 2, SIDEWALK_H * 2, halfZ * 2),
    new THREE.MeshStandardMaterial({ color: 0xa89b86, roughness: 0.85 })
  );
  floor.position.set(cx, 0, cz);
  floor.receiveShadow = true;
  scene.add(floor);

  function wall(x0, x1, z0, z1, mat) {
    const w = Math.abs(x1 - x0) || th;
    const d = Math.abs(z1 - z0) || th;
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, wallH, d), mat || wallMat);
    m.position.set((x0 + x1) / 2, wallH / 2, (z0 + z1) / 2);
    m.castShadow = true;
    m.receiveShadow = true;
    scene.add(m);
    addCollider(colliders, Math.min(x0, x1) - 0.1, Math.min(z0, z1) - 0.1, Math.max(x0, x1) + 0.1, Math.max(z0, z1) + 0.1);
  }

  const glassW = halfX - doorW / 2 - 0.3;
  wall(cx - halfX, cx - doorW / 2 - 0.1, cz + southZ - th / 2, cz + southZ + th / 2, glassMat);
  const glassL = new THREE.Mesh(new THREE.BoxGeometry(glassW, wallH - 0.5, 0.1), glassMat);
  glassL.position.set(cx - doorW / 2 - glassW / 2 - 0.1, (wallH - 0.5) / 2, cz + southZ);
  scene.add(glassL);
  wall(cx + doorW / 2 + 0.1, cx + halfX, cz + southZ - th / 2, cz + southZ + th / 2, glassMat);
  const glassR = new THREE.Mesh(new THREE.BoxGeometry(glassW, wallH - 0.5, 0.1), glassMat);
  glassR.position.set(cx + doorW / 2 + glassW / 2 + 0.1, (wallH - 0.5) / 2, cz + southZ);
  scene.add(glassR);

  wall(cx + halfX - th / 2, cx + halfX + th / 2, cz + southZ, cz + halfZ);
  wall(cx - halfX - th / 2, cx - halfX + th / 2, cz + southZ, cz + halfZ);
  wall(cx - halfX, cx + halfX, cz + halfZ - th / 2, cz + halfZ + th / 2);

  const roof = new THREE.Mesh(new THREE.BoxGeometry(halfX * 2 + 0.6, 0.35, halfZ * 2 + 0.6), wallMat);
  roof.position.set(cx, wallH + 0.17, cz);
  roof.castShadow = true;
  scene.add(roof);
  const skylight = new THREE.Mesh(
    new THREE.BoxGeometry(halfX * 2 - 6, 0.12, halfZ * 2 - 8),
    new THREE.MeshStandardMaterial({ color: 0xf4f7ff, emissive: 0xdfe9ff, emissiveIntensity: 0.9 })
  );
  skylight.position.set(cx, wallH - 0.05, cz);
  scene.add(skylight);

  const sign = new THREE.Mesh(
    new THREE.BoxGeometry(9, 1.2, 0.25),
    new THREE.MeshStandardMaterial({ color: 0x35424e, roughness: 0.5, emissive: 0x1c2c3a, emissiveIntensity: 0.5 })
  );
  sign.position.set(cx, wallH - 0.9, cz + southZ - 0.3);
  scene.add(sign);

  const stalls = [
    { x: -8, label: 'Buy a sandwich — $6  [E]', price: 6, boost: 150, msg: 'Sandwich bought — that will keep you going' },
    { x: 0, label: 'Buy a soda — $2  [E]', price: 2, boost: 70, msg: 'Soda bought — refreshing' },
    { x: 8, label: 'Buy a jacket — $60  [E]', price: 60, msg: null }
  ];
  const stallMat = new THREE.MeshStandardMaterial({ color: 0x5c4a38, roughness: 0.75 });
  for (const st of stalls) {
    const counter = new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.1, 1.2), stallMat);
    counter.position.set(cx + st.x, 0.55, cz + halfZ - 1.9);
    counter.castShadow = true;
    scene.add(counter);
    addCollider(colliders, cx + st.x - 2.2, cz + halfZ - 2.6, cx + st.x + 2.2, cz + halfZ - 1.2);
    const awning = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.12, 1.7), new THREE.MeshStandardMaterial({ color: 0x8a3a3a, roughness: 0.8 }));
    awning.position.set(cx + st.x, 2.5, cz + halfZ - 2.1);
    scene.add(awning);
    interactables.push({
      x: cx + st.x,
      z: cz + halfZ - 3.6,
      radius: 2.4,
      label: () => st.label,
      action() {
        if (st.msg === null) {
          if (game.wallet < 60) return 'Not enough money';
          game.wallet -= 60;
          playerJacket(game);
          return 'New jacket — you look sharp';
        }
        if (game.wallet < st.price) return 'Not enough money';
        game.wallet -= st.price;
        game.coffeeUntil = Math.max(game.coffeeUntil, game.time + st.boost);
        return st.msg;
      }
    });
  }

  for (const [px, pz] of [[-10, -4], [10, -4], [0, -7]]) {
    const planter = new THREE.Mesh(
      new THREE.BoxGeometry(1.4, 0.5, 1.4),
      new THREE.MeshStandardMaterial({ color: 0x6e5a44, roughness: 0.9 })
    );
    planter.position.set(cx + px, 0.25, cz + pz);
    scene.add(planter);
    const tree = makeTree(mulberry32(Math.floor(Math.abs(px * 31 + pz * 17) + 5)));
    tree.position.set(cx + px, 0.45, cz + pz);
    tree.scale.setScalar(0.8);
    scene.add(tree);
    addCollider(colliders, cx + px - 0.8, cz + pz - 0.8, cx + px + 0.8, cz + pz + 0.8);
  }

  for (const [bx, bz, rot] of [[-5, -6, 0], [5, -6, 0]]) {
    const bench = makeBench();
    bench.position.set(cx + bx, 0.24, cz + bz);
    bench.rotation.y = rot;
    scene.add(bench);
  }

  for (const lx of [-7, 0, 7]) {
    const light = new THREE.PointLight(0xfff4e0, 14, 22, 2);
    light.position.set(cx + lx, 5.2, cz);
    scene.add(light);
  }

  const panelGeo = new THREE.BoxGeometry(2.1, 3.6, 0.08);
  const panelL = new THREE.Mesh(panelGeo, glassMat);
  panelL.position.set(cx - 1.05, 1.8, cz + southZ);
  const panelR = new THREE.Mesh(panelGeo, glassMat);
  panelR.position.set(cx + 1.05, 1.8, cz + southZ);
  scene.add(panelL, panelR);

  const door = {
    x: cx,
    z: cz + southZ,
    auto: true,
    openOffset: 2.2,
    offset: 0,
    target: 0,
    update(dt) {
      const diff = this.target - this.offset;
      this.offset += Math.sign(diff) * Math.min(Math.abs(diff), dt * 2.6);
      panelL.position.x = cx - 1.05 - this.offset;
      panelR.position.x = cx + 1.05 + this.offset;
    },
    collider() {
      return this.offset < 0.4
        ? { x0: cx - 2.2, z0: cz + southZ - 0.15, x1: cx + 2.2, z1: cz + southZ + 0.15 }
        : null;
    }
  };
  doors.push(door);

  const doorFront = { x: cx, z: cz + southZ - 2.5, indoor: false, links: [] };
  const doorIn = { x: cx, z: cz + southZ + 1.5, indoor: true, links: [] };
  const center = { x: cx, z: cz, indoor: true, links: [] };
  const north = { x: cx, z: cz + 4, indoor: true, links: [] };
  const west = { x: cx - 9, z: cz, indoor: true, links: [] };
  const east = { x: cx + 9, z: cz, indoor: true, links: [] };
  for (const p of [doorFront, doorIn, center, north, west, east]) {
    p.id = waypoints.length;
    waypoints.push(p);
  }
  const mallSidewalk = findNear(cx, cz + southZ - 7.5);
  link(mallSidewalk, doorFront);
  link(doorFront, doorIn);
  link(doorIn, center);
  link(center, north);
  link(center, west);
  link(center, east);
}

function playerJacket(game) {
  game.jacketCount = (game.jacketCount || 0) + 1;
}

function buildClinic(scene, colliders, cx, cz) {
  const halfX = 7;
  const halfZ = 5;
  const wallH = 3;
  const th = 0.3;
  const doorW = 1.6;
  const southZ = -halfZ;
  const wallMat = new THREE.MeshStandardMaterial({ color: 0xdfe3e6, roughness: 0.85 });
  const redMat = new THREE.MeshStandardMaterial({
    color: 0xb03030,
    roughness: 0.5,
    emissive: 0x5a1212,
    emissiveIntensity: 0.6
  });

  const floor = new THREE.Mesh(
    new THREE.BoxGeometry(halfX * 2, SIDEWALK_H * 2, halfZ * 2),
    new THREE.MeshStandardMaterial({ color: 0xb9bdc2, roughness: 0.9 })
  );
  floor.position.set(cx, 0, cz);
  floor.receiveShadow = true;
  scene.add(floor);

  function wall(x0, x1, z0, z1) {
    const w = Math.abs(x1 - x0) || th;
    const d = Math.abs(z1 - z0) || th;
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, wallH, d), wallMat);
    m.position.set((x0 + x1) / 2, wallH / 2, (z0 + z1) / 2);
    m.castShadow = true;
    m.receiveShadow = true;
    scene.add(m);
    addCollider(colliders, Math.min(x0, x1) - 0.1, Math.min(z0, z1) - 0.1, Math.max(x0, x1) + 0.1, Math.max(z0, z1) + 0.1);
  }

  wall(cx - halfX, cx - doorW / 2, cz + southZ - th / 2, cz + southZ + th / 2);
  wall(cx + doorW / 2, cx + halfX, cz + southZ - th / 2, cz + southZ + th / 2);
  wall(cx + halfX - th / 2, cx + halfX + th / 2, cz + southZ, cz + halfZ);
  wall(cx - halfX - th / 2, cx - halfX + th / 2, cz + southZ, cz + halfZ);
  wall(cx - halfX, cx + halfX, cz + halfZ - th / 2, cz + halfZ + th / 2);

  const roof = new THREE.Mesh(new THREE.BoxGeometry(halfX * 2 + 0.5, 0.3, halfZ * 2 + 0.5), wallMat);
  roof.position.set(cx, wallH + 0.15, cz);
  roof.castShadow = true;
  scene.add(roof);

  const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.3, 0.12), redMat);
  crossV.position.set(cx, 2.2, cz + southZ - 0.2);
  scene.add(crossV);
  const crossH = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.45, 0.12), redMat);
  crossH.position.set(cx, 2.2, cz + southZ - 0.2);
  scene.add(crossH);

  const bedMat = new THREE.MeshStandardMaterial({ color: 0xe8e6e0, roughness: 0.9 });
  for (const bx of [3.5, 5]) {
    const bed = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.5, 2.2), bedMat);
    bed.position.set(cx + bx, 0.45, cz + 2);
    bed.castShadow = true;
    scene.add(bed);
    addCollider(colliders, cx + bx - 0.7, cz + 0.8, cx + bx + 0.7, cz + 3.2);
  }
  const desk = new THREE.Mesh(
    new THREE.BoxGeometry(2.4, 0.9, 0.7),
    new THREE.MeshStandardMaterial({ color: 0x9aa2a8, roughness: 0.6 })
  );
  desk.position.set(cx - 4, 0.65, cz + 2.6);
  scene.add(desk);
  addCollider(colliders, cx - 5.2, cz + 2.2, cx - 2.8, cz + 3);

  const lamp = new THREE.Mesh(
    new THREE.SphereGeometry(0.13, 10, 8),
    new THREE.MeshStandardMaterial({ color: 0xf4f9ff, emissive: 0xdceaff, emissiveIntensity: 1.1 })
  );
  lamp.position.set(cx, wallH - 0.3, cz);
  scene.add(lamp);
  const light = new THREE.PointLight(0xeaf2ff, 11, 14, 2);
  light.position.set(cx, wallH - 0.5, cz);
  scene.add(light);

  return { x: cx, z: cz + 0.5 };
}

export function buildCity(scene, game) {
  const rand = mulberry32(1337);
  const colliders = [];
  const waypoints = [];
  const windowMats = [];
  const streetPointLights = [];
  const doors = [];
  const interactables = [];
  const half = BLOCK / 2;

  const bulbMat = new THREE.MeshStandardMaterial({
    color: 0xfff2cc,
    emissive: 0xffe9a8,
    emissiveIntensity: 0.15
  });

  const asphalt = new THREE.Mesh(
    new THREE.PlaneGeometry(PITCH * 6 + 60, PITCH * 6 + 60),
    new THREE.MeshStandardMaterial({ map: asphaltTexture(), roughness: 1 })
  );
  asphalt.rotation.x = -Math.PI / 2;
  asphalt.receiveShadow = true;
  scene.add(asphalt);

  const lineMat = new THREE.MeshStandardMaterial({ color: 0xd8d4b8, roughness: 0.9 });
  const crosswalkMat = new THREE.MeshStandardMaterial({ color: 0xcfcaba, roughness: 0.95 });
  const dashGeoA = new THREE.PlaneGeometry(0.25, 2.2);
  const dashGeoB = new THREE.PlaneGeometry(2.2, 0.25);
  for (let i = GRID_MIN - 1; i <= GRID_MAX; i++) {
    const x = i * PITCH + PITCH / 2;
    for (let z = -PITCH * 3; z < PITCH * 3; z += 4) {
      const dash = new THREE.Mesh(dashGeoA, lineMat);
      dash.rotation.x = -Math.PI / 2;
      dash.position.set(x, 0.02, z + 1);
      scene.add(dash);
      const dash2 = new THREE.Mesh(dashGeoB, lineMat);
      dash2.rotation.x = -Math.PI / 2;
      dash2.position.set(z + 1, 0.02, x);
      scene.add(dash2);
    }
  }

  const stripeGeo = new THREE.PlaneGeometry(0.55, 2.4);
  for (let i = -1; i <= 1; i++) {
    for (let j = -1; j <= 1; j++) {
      const ix = (i + 0.5) * PITCH;
      const iz = (j + 0.5) * PITCH;
      for (const [ox, oz, rot] of [
        [0, -(half + ROAD / 2 - 1.6), 0], [0, half + ROAD / 2 - 1.6, 0],
        [-(half + ROAD / 2 - 1.6), 0, Math.PI / 2], [half + ROAD / 2 - 1.6, 0, Math.PI / 2]
      ]) {
        for (let s = -2; s <= 2; s++) {
          const st = new THREE.Mesh(stripeGeo, crosswalkMat);
          st.rotation.x = -Math.PI / 2;
          st.rotation.z = rot;
          st.position.set(ix + ox + (rot === 0 ? s * 1.1 : 0), 0.02, iz + oz + (rot === 0 ? 0 : s * 1.1));
          scene.add(st);
        }
      }
    }
  }

  const padGeo = new THREE.BoxGeometry(BLOCK, SIDEWALK_H * 2, BLOCK);
  const padMat = new THREE.MeshStandardMaterial({ map: sidewalkTexture(), roughness: 1 });

  const findNear = (x, z) =>
    waypoints.find(w => Math.abs(w.x - x) < 0.05 && Math.abs(w.z - z) < 0.05);
  const link = (a, b) => {
    if (a && b) {
      if (!a.links.includes(b)) a.links.push(b);
      if (!b.links.includes(a)) b.links.push(a);
    }
  };

  const houseBlocks = { '0,-1': ['12 Alder Street', 2400], '1,0': ['8 Birch Lane', 3200], '-1,0': ['21 Cedar Court', 4100] };
  let clinicSpawn = null;
  const ownedHouses = [];

  for (let i = GRID_MIN; i <= GRID_MAX; i++) {
    for (let j = GRID_MIN; j <= GRID_MAX; j++) {
      const c = blockCenter(i, j);
      const pad = new THREE.Mesh(padGeo, padMat);
      pad.position.set(c.x, 0, c.z);
      pad.receiveShadow = true;
      scene.add(pad);

      if (i === 0 && j === 0) {
        buildCafe(scene, colliders, c.x, c.z, game, doors, interactables);
      } else if (i === 1 && j === 1) {
        clinicSpawn = buildClinic(scene, colliders, c.x, c.z);
      } else if (i === 0 && j === 1) {
        buildMall(scene, colliders, c.x, c.z, game, doors, interactables, waypoints, findNear, link);
      } else if (houseBlocks[`${i},${j}`]) {
        const [name, price] = houseBlocks[`${i},${j}`];
        buildHouse(scene, colliders, c.x, c.z, game, doors, interactables, windowMats, rand, name, price, ownedHouses);
      } else {
        const usable = half - 4.2;
        const nBuild = 1 + Math.floor(rand() * 3);
        const placed = [];
        for (let b = 0; b < nBuild; b++) {
          for (let attempt = 0; attempt < 8; attempt++) {
            const w = 8 + rand() * (usable * 1.1);
            const d = 8 + rand() * (usable * 1.1);
            const h = 6 + rand() * rand() * 34;
            const bx = c.x - usable + rand() * Math.max(0.5, usable * 2 - w) + w / 2;
            const bz = c.z - usable + rand() * Math.max(0.5, usable * 2 - d) + d / 2;
            const x0 = bx - w / 2;
            const x1 = bx + w / 2;
            const z0 = bz - d / 2;
            const z1 = bz + d / 2;
            const fits =
              x0 > c.x - half + 2.5 && x1 < c.x + half - 2.5 &&
              z0 > c.z - half + 2.5 && z1 < c.z + half - 2.5;
            const overlap = placed.some(
              p => !(x1 < p.x0 - 1.5 || x0 > p.x1 + 1.5 || z1 < p.z0 - 1.5 || z0 > p.z1 + 1.5)
            );
            if (!fits || overlap) continue;
            placed.push({ x0, x1, z0, z1 });
            const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), buildingMaterial(rand, windowMats));
            mesh.position.set(bx, h / 2, bz);
            mesh.castShadow = true;
            mesh.receiveShadow = true;
            scene.add(mesh);
            addCollider(colliders, x0, z0, x1, z1);
            if (h > 9) {
              for (let r = 0; r < 1 + Math.floor(rand() * 3); r++) {
                const rw = 1 + rand() * 2;
                const rd = 1 + rand() * 2;
                const rh = 0.8 + rand() * 1.6;
                const rx = x0 + 1 + rand() * Math.max(0.5, w - 2 - rw);
                const rz = z0 + 1 + rand() * Math.max(0.5, d - 2 - rd);
                const unit = new THREE.Mesh(
                  new THREE.BoxGeometry(rw, rh, rd),
                  new THREE.MeshStandardMaterial({ color: 0x6a6d70, roughness: 0.8, metalness: 0.3 })
                );
                unit.position.set(rx, h + rh / 2, rz);
                unit.castShadow = true;
                scene.add(unit);
              }
            }
            break;
          }
        }
      }

      for (const [dx, dz] of [[0, -half], [0, half], [-half, 0], [half, 0]]) {
        waypoints.push({ x: c.x + dx, z: c.z + dz, indoor: false, links: [] });
      }
      for (const [dx, dz] of [[-half, -half], [half, -half], [-half, half], [half, half]]) {
        if (rand() < 0.7) {
          const tree = makeTree(rand);
          tree.position.set(c.x + dx * 0.82, SIDEWALK_H, c.z + dz * 0.82);
          scene.add(tree);
          addCollider(colliders, tree.position.x - 0.3, tree.position.z - 0.3, tree.position.x + 0.3, tree.position.z + 0.3);
        }
      }
      if ((i + j) % 2 === 0 && !(i === 0 && j === 0)) {
        const bench = makeBench();
        bench.position.set(c.x + half - 1.6, SIDEWALK_H, c.z + 2);
        bench.rotation.y = -Math.PI / 2;
        scene.add(bench);
        addCollider(colliders, c.x + half - 2.2, c.z + 1, c.x + half - 1, c.z + 3);
      }
      if ((i + j) % 2 === 0) {
        const sl = makeStreetlight(bulbMat);
        sl.position.set(c.x - half + 1.2, SIDEWALK_H, c.z - half + 1.2);
        sl.rotation.y = Math.PI / 4;
        scene.add(sl);
        if (Math.abs(i) <= 1 && Math.abs(j) <= 1) {
          const pl = new THREE.PointLight(0xffdca0, 0, 20, 2);
          pl.position.set(c.x - half + 2.2, 5, c.z - half + 2.2);
          scene.add(pl);
          streetPointLights.push(pl);
        }
      }
    }
  }

  for (let i = GRID_MIN; i <= GRID_MAX; i++) {
    for (let j = GRID_MIN; j <= GRID_MAX; j++) {
      const c = blockCenter(i, j);
      const n = findNear(c.x, c.z - half);
      const e = findNear(c.x + half, c.z);
      const s = findNear(c.x, c.z + half);
      const w = findNear(c.x - half, c.z);
      link(n, e);
      link(e, s);
      link(s, w);
      link(w, n);
      if (i + 1 <= GRID_MAX) {
        const eastCenter = blockCenter(i + 1, j);
        const eastW = findNear(eastCenter.x - half, eastCenter.z);
        if (n && eastW) {
          const mid = { x: (n.x + eastW.x) / 2, z: n.z, indoor: false, links: [] };
          waypoints.push(mid);
          link(n, mid);
          link(mid, eastW);
        }
        const southE = findNear(c.x + half, blockCenter(i + 1, j).z);
        if (e && southE) {
          const mid = { x: e.x, z: (e.z + southE.z) / 2, indoor: false, links: [] };
          waypoints.push(mid);
          link(e, mid);
          link(mid, southE);
        }
      }
    }
  }

  const c0 = blockCenter(0, 0);
  const doorOutside = { x: c0.x, z: c0.z - 8.2, indoor: false, links: [] };
  const doorInside = { x: c0.x, z: c0.z - 4.8, indoor: true, links: [] };
  const inner = { x: c0.x + 1.5, z: c0.z + 0.5, indoor: true, links: [] };
  const back = { x: c0.x + 3, z: c0.z + 3.8, indoor: true, links: [] };
  waypoints.push(doorOutside, doorInside, inner, back);
  const cafeSidewalk = findNear(c0.x, c0.z - half);
  link(cafeSidewalk, doorOutside);
  link(doorOutside, doorInside);
  link(doorInside, inner);
  link(inner, back);

  for (let k = 0; k < 10; k++) {
    const ri = Math.floor(rand() * 5) - 2;
    const rj = Math.floor(rand() * 5) - 2;
    const c = blockCenter(ri, rj);
    const car = makeCar(rand);
    if (rand() < 0.5) {
      const x = c.x + (rand() - 0.5) * 20;
      const z = c.z - half - ROAD * 0.72;
      car.position.set(x, 0, z);
      car.rotation.y = Math.PI / 2 + (rand() < 0.5 ? Math.PI : 0);
      addCollider(colliders, x - 2.4, z - 1.1, x + 2.4, z + 1.1);
    } else {
      const x = c.x - half - ROAD * 0.72;
      const z = c.z + (rand() - 0.5) * 20;
      car.position.set(x, 0, z);
      addCollider(colliders, x - 1.1, z - 2.4, x + 1.1, z + 2.4);
    }
    scene.add(car);
  }

  return {
    colliders,
    waypoints,
    cafeDoor: doorOutside,
    cafeInside: back,
    cafeDoorPoint: { x: c0.x, z: c0.z - 6 },
    windowMats,
    bulbMat,
    streetPointLights,
    doors,
    interactables,
    ownedHouses,
    clinicSpawn
  };
}
