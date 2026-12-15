import * as THREE from 'three';
import { Sky } from 'three/addons/objects/Sky.js';
import { buildCity, carHeadlightMat } from './city.js';
import { spawnNpcs } from './npc.js';
import { Player } from './player.js';
import { Traffic } from './traffic.js';
import { greetingFor, topicsFor, lineFrom } from './chat.js';

const game = {
  wallet: 3000,
  time: 0,
  workReadyAt: 0,
  coffeeUntil: 0,
  limpUntil: 0,
  injuries: [],
  accidentCooldown: 0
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
scene.add(camera);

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
  #hud-fade {
    position: fixed; inset: 0; background: #000; opacity: 0;
    pointer-events: none; transition: opacity 0.5s; z-index: 20;
  }
  #phone {
    position: fixed; right: 22px; bottom: 22px;
    width: 252px; height: 448px; border-radius: 30px;
    background: #0b0d12; border: 3px solid #2c313a;
    box-shadow: 0 18px 50px rgba(0,0,0,0.6);
    transform: translateY(115%); opacity: 0;
    transition: transform 0.28s ease, opacity 0.28s ease;
    pointer-events: none; overflow: hidden; z-index: 15;
    font-family: system-ui, sans-serif; color: #e8eaee;
  }
  #phone.up { transform: translateY(0); opacity: 1; }
  #phone-status {
    display: flex; justify-content: space-between;
    padding: 12px 16px 6px; font-size: 12px; color: #9aa3ad;
  }
  #phone-body { padding: 8px 14px; height: 390px; box-sizing: border-box; }
  #phone-title { font-size: 17px; font-weight: 600; margin: 6px 0 10px; }
  #apps-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
  .app {
    background: #171b22; border-radius: 16px; padding: 16px 8px;
    text-align: center; border: 1px solid #232833;
  }
  .app .ico { font-size: 26px; }
  .app .lbl { font-size: 11px; color: #9aa3ad; margin-top: 6px; }
  .row {
    display: flex; justify-content: space-between; align-items: center;
    background: #171b22; border: 1px solid #232833; border-radius: 10px;
    padding: 10px 12px; margin-bottom: 8px; font-size: 13px;
  }
  .row .tag { color: #9aa3ad; font-size: 11px; }
  #phone-back {
    position: absolute; bottom: 12px; left: 50%; transform: translateX(-50%);
    font-size: 11px; color: #6c7682;
  }
  #phone-map { width: 100%; height: 300px; border-radius: 12px; background: #10141b; }
  #chat {
    position: fixed; left: 50%; bottom: 84px; transform: translateX(-50%);
    width: 540px; max-width: 92vw; background: rgba(9, 12, 17, 0.94);
    border: 1px solid #2b3340; border-radius: 14px; z-index: 14;
    font-family: system-ui, sans-serif; color: #e8eaee; overflow: hidden;
    box-shadow: 0 14px 40px rgba(0,0,0,0.55);
  }
  #chat-head { padding: 9px 14px; font-size: 13px; color: #9aa3ad; border-bottom: 1px solid #232a34; display: flex; justify-content: space-between; }
  #chat-log { padding: 10px 14px; max-height: 150px; overflow-y: auto; font-size: 14px; line-height: 1.45; }
  #chat-log .who { color: #7fb2ff; font-weight: 600; }
  #chat-log .you .who { color: #9be29b; }
  #chat-log .msg { margin-bottom: 6px; }
  #chat-replies { border-top: 1px solid #232a34; padding: 8px 10px; }
  #chat-replies .rep { display: block; width: 100%; text-align: left; background: none; border: none; color: #bfd4ec;
    font-family: inherit; font-size: 13px; padding: 5px 6px; border-radius: 8px; cursor: pointer; }
  #chat-replies .rep:hover { background: #1a212b; }
  #chat-replies .rep b { color: #6f7c8c; margin-right: 8px; }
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

const fadeEl = document.createElement('div');
fadeEl.id = 'hud-fade';
document.body.appendChild(fadeEl);

const chatEl = document.createElement('div');
chatEl.id = 'chat';
chatEl.style.display = 'none';
chatEl.innerHTML = `
  <div id="chat-head"><span id="chat-name"></span><span>[E] stop talking</span></div>
  <div id="chat-log"></div>
  <div id="chat-replies"></div>
`;
document.body.appendChild(chatEl);
const chatLog = chatEl.querySelector('#chat-log');
const chatName = chatEl.querySelector('#chat-name');
const chatReplies = chatEl.querySelector('#chat-replies');

const phoneEl = document.createElement('div');
phoneEl.id = 'phone';
phoneEl.innerHTML = `
  <div id="phone-status"><span id="ph-clock">09:40</span><span id="ph-sig">▮▮▮▯</span><span id="ph-batt">87%</span></div>
  <div id="phone-body"></div>
`;
document.body.appendChild(phoneEl);
const phoneBody = phoneEl.querySelector('#phone-body');

let noteTimer = null;
function notify(text) {
  noteEl.textContent = text;
  noteEl.style.opacity = 1;
  if (noteTimer) clearTimeout(noteTimer);
  noteTimer = setTimeout(() => {
    noteEl.style.opacity = 0;
  }, 3600);
}

let audioCtx = null;
function honk() {
  try {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    const t = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(392, t);
    gain.gain.setValueAtTime(0.06, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
    osc.connect(gain).connect(audioCtx.destination);
    osc.start(t);
    osc.stop(t + 0.35);
  } catch (e) {
    /* audio unavailable */
  }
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
const traffic = new Traffic(scene, (() => {
  let s = 777 >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
})());

const phoneMesh = new THREE.Group();
{
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(0.07, 0.15, 0.012),
    new THREE.MeshStandardMaterial({ color: 0x14171c, roughness: 0.4, metalness: 0.6 })
  );
  const screen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.062, 0.135),
    new THREE.MeshStandardMaterial({ color: 0x0e1420, emissive: 0x3a6ea8, emissiveIntensity: 0.7 })
  );
  screen.position.z = 0.007;
  phoneMesh.add(body, screen);
  phoneMesh.position.set(0.24, -0.5, -0.42);
  phoneMesh.rotation.set(0.35, -0.25, 0.1);
  camera.add(phoneMesh);
}

const FOG_DAY = new THREE.Color(0x9db8cc);
const FOG_NIGHT = new THREE.Color(0x070b14);
const SUN_DAY = new THREE.Color(0xfff2dd);
const SUN_NIGHT = new THREE.Color(0x7d8fc4);
scene.fog = new THREE.Fog(FOG_DAY.clone(), 60, 300);

const BONES = ['left arm', 'right arm', 'left leg', 'right leg', 'two ribs', 'nose'];

const hooks = {
  onHonk: honk,
  onAccident({ speed, severe }) {
    const lucky = !severe && Math.random() < 0.3;
    if (lucky) {
      game.limpUntil = game.time + 20;
      notify('A car clipped you — lucky, nothing broken');
      return;
    }
    const count = severe ? 2 + Math.floor(Math.random() * 2) : 1;
    const picked = [];
    while (picked.length < count) {
      const b = BONES[Math.floor(Math.random() * BONES.length)];
      if (!picked.includes(b)) picked.push(b);
    }
    game.injuries = picked;
    game.limpUntil = game.time + (severe ? 150 : 80);
    const bill = severe ? 520 : 260;
    game.wallet = Math.max(0, game.wallet - bill);
    notify(`Run over at ${Math.round(speed * 3.6)} km/h — broken ${picked.join(', ')}. Hospital bill: $${bill}`);
    fadeEl.style.opacity = 1;
    setTimeout(() => {
      player.pos.set(city.clinicSpawn.x, 0, city.clinicSpawn.z);
      phoneUp = false;
      renderPhone();
      setTimeout(() => {
        fadeEl.style.opacity = 0;
      }, 500);
    }, 900);
  }
};

const DAY_LENGTH = 480;
let timeOfDay = 0.32;
const sunDir = new THREE.Vector3();
const DEG = Math.PI / 180;

let chat = null;

function renderChat() {
  if (!chat) return;
  chatLog.innerHTML = chat.log
    .map(m => `<div class="msg ${m.who === 'you' ? 'you' : ''}"><span class="who">${m.who === 'you' ? 'You' : m.who}:</span> ${m.text}</div>`)
    .join('');
  chatLog.scrollTop = chatLog.scrollHeight;
  chatReplies.innerHTML = chat.replies
    .map((r, i) => `<button class="rep" data-i="${i}"><b>[${i + 1}]</b>${r.label}</button>`)
    .join('');
}

function openChat(npc) {
  npc.chatPause = true;
  npc.chatFace = { x: player.pos.x, z: player.pos.z };
  chat = {
    npc,
    log: [{ who: npc.name, text: greetingFor(game) }],
    replies: topicsFor()
  };
  chatName.textContent = npc.name;
  chatEl.style.display = 'block';
  renderChat();
}

function closeChat() {
  if (chat) chat.npc.chatPause = false;
  chat = null;
  chatEl.style.display = 'none';
}

function chatReply(i) {
  if (!chat) return;
  const r = chat.replies[i];
  if (!r) return;
  chat.log.push({ who: 'you', text: r.label });
  chat.log.push({ who: chat.npc.name, text: lineFrom(r.pool) });
  chat.replies = r.end ? [] : topicsFor().slice(0, 3);
  if (r.end) {
    renderChat();
    setTimeout(closeChat, 700);
  } else {
    renderChat();
  }
}

let phoneUp = false;
let phoneApp = null;

function clockString() {
  const h = (timeOfDay * 24 + 2) % 24;
  const hh = Math.floor(h);
  const mm = Math.floor((h - hh) * 60);
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

const HOUSES_META = [
  { name: '12 Alder Street', price: 2400 },
  { name: '8 Birch Lane', price: 3200 },
  { name: '21 Cedar Court', price: 4100 }
];

function renderPhone() {
  player.setPhone(phoneUp);
  phoneEl.classList.toggle('up', phoneUp);
  if (!phoneUp) return;
  let html = '';
  if (!phoneApp) {
    html += '<div id="phone-title">Life Phone</div><div id="apps-grid">';
    html += '<div class="app" data-app="bank"><div class="ico">🏦</div><div class="lbl">Bank [1]</div></div>';
    html += '<div class="app" data-app="maps"><div class="ico">🗺️</div><div class="lbl">Maps [2]</div></div>';
    html += '<div class="app" data-app="health"><div class="ico">🩺</div><div class="lbl">Health [3]</div></div>';
    html += '<div class="app" data-app="homes"><div class="ico">🏠</div><div class="lbl">Homes [4]</div></div>';
    html += '</div><div id="phone-back">Tab to pocket the phone</div>';
  } else if (phoneApp === 'bank') {
    html += '<div id="phone-title">Bank</div>';
    html += `<div class="row"><span>Balance</span><b>$${game.wallet.toLocaleString()}</b></div>`;
    html += `<div class="row"><span>Shift pay</span><span class="tag">$140 / shift</span></div>`;
    html += `<div class="row"><span>Hospital debt</span><span class="tag">paid on the spot</span></div>`;
    html += '<div id="phone-back">[0] back</div>';
  } else if (phoneApp === 'health') {
    html += '<div id="phone-title">Health</div>';
    if (game.time < game.limpUntil && game.injuries.length) {
      const left = Math.max(0, Math.ceil(game.limpUntil - game.time));
      html += `<div class="row"><span>Recovering</span><span class="tag">${left}s</span></div>`;
      for (const b of game.injuries) html += `<div class="row"><span>Broken ${b}</span><span class="tag">healing</span></div>`;
    } else {
      html += '<div class="row"><span>Status</span><b>Healthy</b></div>';
      html += '<div class="row"><span>Advice</span><span class="tag">look both ways</span></div>';
    }
    html += '<div id="phone-back">[0] back</div>';
  } else if (phoneApp === 'homes') {
    html += '<div id="phone-title">Real Estate</div>';
    for (const hm of HOUSES_META) {
      const isOwned = city.ownedHouses.includes(hm.name);
      html += `<div class="row"><span>${hm.name}</span><span class="tag">${isOwned ? 'OWNED' : '$' + hm.price.toLocaleString()}</span></div>`;
    }
    html += '<div id="phone-back">[0] back — visit the sign to buy</div>';
  } else if (phoneApp === 'maps') {
    html += '<div id="phone-title">Maps</div><canvas id="phone-map" width="220" height="300"></canvas>';
    html += '<div id="phone-back">[0] back</div>';
  }
  phoneBody.innerHTML = html;
}

function drawMap() {
  const cv = document.getElementById('phone-map');
  if (!cv) return;
  const g = cv.getContext('2d');
  const W = cv.width;
  const H = cv.height;
  const scale = Math.min(W, H * 0.74) / 270;
  const toX = x => W / 2 + x * scale;
  const toY = z => H / 2 + z * scale;
  g.fillStyle = '#10141b';
  g.fillRect(0, 0, W, H);
  g.fillStyle = '#232a34';
  for (let i = -2; i <= 2; i++) {
    for (let j = -2; j <= 2; j++) {
      const c = blockCenterLocal(i, j);
      g.fillRect(toX(c.x - 18), toY(c.z - 18), 36 * scale, 36 * scale);
    }
  }
  g.fillStyle = '#2e6e46';
  g.fillRect(toX(-9), toY(-6), 18 * scale, 12 * scale);
  g.fillStyle = '#b03030';
  g.fillRect(toX(48 - 7), toY(48 - 5), 14 * scale, 10 * scale);
  g.fillStyle = '#b8912f';
  for (const h of HOUSES_META) {
    if (city.ownedHouses && city.ownedHouses.includes(h.name)) {
      const c = houseCenter(h.name);
      if (c) g.fillRect(toX(c.x - 5.5), toY(c.z - 4.5), 11 * scale, 9 * scale);
    }
  }
  g.fillStyle = '#ffd76a';
  for (const car of traffic.cars) {
    g.beginPath();
    g.arc(toX(car.x), toY(car.z), 2, 0, 7);
    g.fill();
  }
  g.fillStyle = '#ffffff';
  g.beginPath();
  g.arc(toX(player.pos.x), toY(player.pos.z), 3.4, 0, 7);
  g.fill();
}

function blockCenterLocal(i, j) {
  return { x: i * 48, z: j * 48 };
}

const HOUSE_CENTERS = {
  '12 Alder Street': { x: 0, z: -48 },
  '8 Birch Lane': { x: 48, z: 0 },
  '21 Cedar Court': { x: -48, z: 0 },
  '3 Dogwood Row': { x: 0, z: 48 }
};
function houseCenter(name) {
  return HOUSE_CENTERS[name] || null;
}

function togglePhone(force) {
  phoneUp = force !== undefined ? force : !phoneUp;
  if (!phoneUp) phoneApp = null;
  renderPhone();
}

window.addEventListener('keydown', (e) => {
  if (e.code === 'Tab') {
    e.preventDefault();
    togglePhone();
    return;
  }
  if (!phoneUp) return;
  if (e.code === 'Digit0') {
    phoneApp = null;
    renderPhone();
  } else if (e.code === 'Digit1') {
    phoneApp = 'bank';
    renderPhone();
  } else if (e.code === 'Digit2') {
    phoneApp = 'maps';
    renderPhone();
  } else if (e.code === 'Digit3') {
    phoneApp = 'health';
    renderPhone();
  } else if (e.code === 'Digit4') {
    phoneApp = 'homes';
    renderPhone();
  }
});

window.addEventListener('keydown', (e) => {
  if (chat) {
    if (e.code === 'Digit1' || e.code === 'Numpad1') chatReply(0);
    else if (e.code === 'Digit2' || e.code === 'Numpad2') chatReply(1);
    else if (e.code === 'Digit3' || e.code === 'Numpad3') chatReply(2);
    else if (e.code === 'Digit4' || e.code === 'Numpad4') chatReply(3);
    else if (e.code === 'KeyE' || e.code === 'Escape') closeChat();
    return;
  }
  if (e.code !== 'KeyE' || phoneUp) return;
  let bestNpc = null;
  let bestNpcDist = Infinity;
  for (const n of npcs) {
    const d = Math.hypot(player.pos.x - n.pos.x, player.pos.z - n.pos.y);
    if (d < 2.4 && d < bestNpcDist) {
      bestNpc = n;
      bestNpcDist = d;
    }
  }
  if (bestNpc) {
    openChat(bestNpc);
    return;
  }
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
    if (phoneApp === 'homes' || phoneApp === 'bank') renderPhone();
  }
});

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

const clock = new THREE.Clock();
let lastBatt = 87;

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
  game.isNight = nightFactor > 0.5;

  sun.intensity = 0.18 + dayFactor * 2.1;
  sun.color.copy(SUN_NIGHT).lerp(SUN_DAY, dayFactor);
  hemi.intensity = 0.1 + dayFactor * 0.85;

  scene.fog.color.copy(FOG_NIGHT).lerp(FOG_DAY, dayFactor);
  starMat.opacity = nightFactor * 0.9;

  for (const m of city.windowMats) m.emissiveIntensity = nightFactor * 0.75;
  city.bulbMat.emissiveIntensity = 0.15 + nightFactor * 2.6;
  for (const pl of city.streetPointLights) pl.intensity = nightFactor * 22;
  carHeadlightMat.emissiveIntensity = 0.35 + nightFactor * 2.4;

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

  for (const door of city.doors) {
    if (door.auto && door !== city.doors[0]) {
      let open = Math.hypot(player.pos.x - door.x, player.pos.z - door.z) < 3.2;
      if (!open) {
        for (const n of npcs) {
          if (Math.hypot(n.pos.x - door.x, n.pos.z - door.z) < 2.6) {
            open = true;
            break;
          }
        }
      }
      door.target = open ? door.openOffset : 0;
    }
  }

  if (chat) {
    const d = Math.hypot(player.pos.x - chat.npc.pos.x, player.pos.z - chat.npc.pos.y);
    if (d > 4.5) closeChat();
    else chat.npc.chatFace = { x: player.pos.x, z: player.pos.z };
  }

  const dynamic = [];
  for (const door of city.doors) {
    door.update(dt);
    const c = door.collider();
    if (c) dynamic.push(c);
  }
  player.colliders = city.colliders.concat(dynamic);

  traffic.update(dt, player, game, hooks);
  player.update(dt);
  for (const npc of npcs) npc.update(dt, game.time);

  const phoneTargetY = phoneUp ? -0.24 : -0.5;
  phoneMesh.position.y += (phoneTargetY - phoneMesh.position.y) * Math.min(1, dt * 9);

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
  promptEl.style.opacity = prompt && !phoneUp ? 1 : 0;

  phoneEl.querySelector('#ph-clock').textContent = clockString();
  if (Math.random() < dt * 0.05) lastBatt = Math.max(5, lastBatt - 1);
  phoneEl.querySelector('#ph-batt').textContent = `${lastBatt}%`;

  if (phoneUp && phoneApp === 'maps') drawMap();

  renderer.render(scene, camera);
}

animate();
