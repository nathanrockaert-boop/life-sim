import * as THREE from 'three';
import { Sky } from 'three/addons/objects/Sky.js';
import { buildCity, makeCar, blockCenter } from './city.js';
import { spawnNpcs } from './npc.js';
import { Player } from './player.js';

const game = {
  wallet: 3000,
  time: 0,
  workReadyAt: 0,
  coffeeUntil: 0
};

const scene = new THREE.Scene();

const camera = new THREE.PerspectiveCamera(70, window.innerWidth / window.innerHeight, 0.1, 2000);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.85;
document.body.appendChild(renderer.domElement);

const style = document.createElement('style');
style.textContent = `
  .hud-chip {
    position: fixed;
    background: rgba(8, 10, 14, 0.55);
    color: #e9e9e6;
    font-family: system-ui, sans-serif;
    font-size: 14px;
    padding: 6px 14px;
    border-radius: 6px;
    pointer-events: none;
    user-select: none;
    transition: opacity 0.25s;
    z-index: 10;
  }
  #hud-money { left: 18px; bottom: 18px; letter-spacing: 0.5px; }
  #hud-prompt { left: 50%; bottom: 72px; transform: translateX(-50%); opacity: 0; }
  #hud-note { left: 50%; top: 26px; transform: translateX(-50%); opacity: 0; }
`;
document.head.appendChild(style);

const moneyEl = document.createElement('div');
moneyEl.id = 'hud-money';
moneyEl.className = 'hud-chip';
document.body.appendChild(moneyEl);

const promptEl = document.createElement('div');
promptEl.id = 'hud-prompt';
promptEl.className = 'hud-chip';
document.body.appendChild(promptEl);

const noteEl = document.createElement('div');
noteEl.id = 'hud-note';
noteEl.className = 'hud-chip';
document.body.appendChild(noteEl);

let noteTimer = null;
function notify(text) {
  noteEl.textContent = text;
  noteEl.style.opacity = 1;
  if (noteTimer) clearTimeout(noteTimer);
  noteTimer = setTimeout(() => {
    noteEl.style.opacity = 0;
  }, 3200);
}

const sky = new Sky();
sky.scale.setScalar(900);
scene.add(sky);
sky.material.uniforms.turbidity.value = 5;
sky.material.uniforms.rayleigh.value = 2.2;
sky.material.uniforms.mieCoefficient.value = 0.005;
sky.material.uniforms.mieDirectionalG.value = 0.8;

const starGeo = new THREE.BufferGeometry();
{
  const positions = [];
  for (let k = 0; k < 700; k++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.random() * Math.PI * 0.48;
    const r = 850;
    positions.push(
      r * Math.sin(phi) * Math.cos(theta),
      r * Math.cos(phi) + 20,
      r * Math.sin(phi) * Math.sin(theta)
    );
  }
  starGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
}
const starMat = new THREE.PointsMaterial({
  color: 0xdde6ff,
  size: 1.6,
  sizeAttenuation: false,
  transparent: true,
  opacity: 0,
  fog: false
});
const stars = new THREE.Points(starGeo, starMat);
scene.add(stars);

const hemi = new THREE.HemisphereLight(0xbfd6e8, 0x54514a, 0.9);
scene.add(hemi);

const sun = new THREE.DirectionalLight(0xfff2dd, 2.2);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -140;
sun.shadow.camera.right = 140;
sun.shadow.camera.top = 140;
sun.shadow.camera.bottom = -140;
sun.shadow.camera.far = 400;
sun.shadow.bias = -0.0004;
scene.add(sun);
scene.add(sun.target);

const city = buildCity(scene, game);
const npcs = spawnNpcs(scene, city.waypoints, city.cafeDoor, city.cafeInside, 30, 42);
const player = new Player(scene, camera, city.colliders, renderer.domElement, game);

const FOG_DAY = new THREE.Color(0x9db8cc);
const FOG_NIGHT = new THREE.Color(0x070b14);
const SUN_DAY = new THREE.Color(0xfff2dd);
const SUN_NIGHT = new THREE.Color(0x7d8fc4);
scene.fog = new THREE.Fog(FOG_DAY.clone(), 60, 300);

const trafficRng = (() => {
  let s = 777 >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
})();
const cars = [];
function spawnTraffic(r, count, speed, dir) {
  for (let k = 0; k < count; k++) {
    const car = makeCar(trafficRng);
    scene.add(car);
    cars.push({ mesh: car, r, p: (k * 8 * r) / count, speed, dir, x: 0, z: 0, heading: 0 });
  }
}
spawnTraffic(122.75, 5, 10, 1);
spawnTraffic(74.75, 3, 8, -1);
const HEADS = [Math.PI / 2, 0, -Math.PI / 2, Math.PI];
function ringPos(r, p) {
  const side = 2 * r;
  const per = 4 * side;
  p = ((p % per) + per) % per;
  const i = Math.floor(p / side);
  const a = p - i * side - r;
  if (i === 0) return { x: a, z: -r, i };
  if (i === 1) return { x: r, z: a, i };
  if (i === 2) return { x: -a, z: r, i };
  return { x: -r, z: -a, i };
}
function updateTraffic(dt) {
  for (const car of cars) {
    car.p += car.speed * car.dir * dt;
    const pos = ringPos(car.r, car.p);
    const h = HEADS[pos.i] + (car.dir === -1 ? Math.PI : 0);
    const rx = Math.cos(h) * 2.6;
    const rz = -Math.sin(h) * 2.6;
    car.x = pos.x + rx;
    car.z = pos.z + rz;
    car.mesh.position.set(car.x, 0, car.z);
    car.mesh.rotation.y = h;
    const dx = player.pos.x - car.x;
    const dz = player.pos.z - car.z;
    const d = Math.hypot(dx, dz);
    if (d < 2.4 && d > 0.001) {
      player.pos.x = car.x + (dx / d) * 2.4;
      player.pos.z = car.z + (dz / d) * 2.4;
    }
  }
}

const DAY_LENGTH = 480;
let timeOfDay = 0.32;
const sunDir = new THREE.Vector3();
const DEG = Math.PI / 180;

window.addEventListener('keydown', (e) => {
  if (e.code !== 'KeyE') return;
  let best = null;
  let bestDist = Infinity;
  for (const it of city.interactables) {
    const d = Math.hypot(player.pos.x - it.x, player.pos.z - it.z);
    if (d < it.radius && d < bestDist) {
      best = it;
      bestDist = d;
    }
  }
  if (best) {
    const msg = best.action();
    if (msg) notify(msg);
  }
});

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  game.time += dt;
  timeOfDay = (timeOfDay + dt / DAY_LENGTH) % 1;

  const elevDeg = Math.sin(timeOfDay * Math.PI * 2) * 65;
  const az = timeOfDay * Math.PI * 2;
  sunDir.setFromSphericalCoords(1, Math.PI / 2 - elevDeg * DEG, az);
  sky.material.uniforms.sunPosition.value.copy(sunDir);
  sun.position.copy(sunDir).multiplyScalar(160);
  sun.target.position.set(0, 0, 0);

  const dayFactor = Math.max(0, Math.min(1, elevDeg / 15));
  const nightFactor = 1 - dayFactor;

  sun.intensity = 0.18 + dayFactor * 2.1;
  sun.color.copy(SUN_NIGHT).lerp(SUN_DAY, dayFactor);
  hemi.intensity = 0.1 + dayFactor * 0.85;

  scene.fog.color.copy(FOG_NIGHT).lerp(FOG_DAY, dayFactor);
  starMat.opacity = nightFactor * 0.9;

  for (const m of city.windowMats) m.emissiveIntensity = nightFactor * 0.75;
  city.bulbMat.emissiveIntensity = 0.15 + nightFactor * 2.6;
  for (const pl of city.streetPointLights) pl.intensity = nightFactor * 22;

  const cafeDx = player.pos.x - city.cafeDoorPoint.x;
  const cafeDz = player.pos.z - city.cafeDoorPoint.z;
  let cafeOpen = Math.hypot(cafeDx, cafeDz) < 3;
  if (!cafeOpen) {
    for (const n of npcs) {
      if (Math.hypot(n.pos.x - city.cafeDoorPoint.x, n.pos.y - city.cafeDoorPoint.z) < 2.5) {
        cafeOpen = true;
        break;
      }
    }
  }
  city.doors[0].target = cafeOpen ? 1.25 : 0;

  const dynamic = [];
  for (const door of city.doors) {
    door.update(dt);
    const c = door.collider();
    if (c) dynamic.push(c);
  }
  player.colliders = city.colliders.concat(dynamic);

  updateTraffic(dt);
  player.update(dt);
  for (const npc of npcs) npc.update(dt, game.time);

  moneyEl.textContent = `$${game.wallet.toLocaleString()}`;

  let prompt = null;
  let bestDist = Infinity;
  for (const it of city.interactables) {
    const d = Math.hypot(player.pos.x - it.x, player.pos.z - it.z);
    const label = it.label();
    if (d < it.radius && label && d < bestDist) {
      prompt = label;
      bestDist = d;
    }
  }
  promptEl.textContent = prompt || '';
  promptEl.style.opacity = prompt ? 1 : 0;

  renderer.render(scene, camera);
}

animate();
