import * as THREE from 'three';
import { Sky } from 'three/addons/objects/Sky.js';
import { buildCity } from './city.js';
import { spawnNpcs } from './npc.js';
import { Player } from './player.js';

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

const city = buildCity(scene);
const npcs = spawnNpcs(scene, city.waypoints, city.cafeDoor, city.cafeInside, 30, 42);
const player = new Player(scene, camera, city.colliders, renderer.domElement);

const FOG_DAY = new THREE.Color(0x9db8cc);
const FOG_NIGHT = new THREE.Color(0x070b14);
const SUN_DAY = new THREE.Color(0xfff2dd);
const SUN_NIGHT = new THREE.Color(0x7d8fc4);
scene.fog = new THREE.Fog(FOG_DAY.clone(), 60, 300);

const DAY_LENGTH = 480;
let timeOfDay = 0.32;
const sunDir = new THREE.Vector3();
const DEG = Math.PI / 180;

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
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

  player.update(dt);
  for (const npc of npcs) npc.update(dt, clock.elapsedTime);
  renderer.render(scene, camera);
}

animate();
