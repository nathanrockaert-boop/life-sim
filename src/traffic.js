import * as THREE from 'three';
import { makeCar } from './city.js';

const HEADS = [Math.PI / 2, 0, -Math.PI / 2, Math.PI];
const BRAKE = 7;
const ACCEL = 4;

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

export class Traffic {
  constructor(scene, rand) {
    this.cars = [];
    const spawn = (r, count, speed, dir) => {
      for (let k = 0; k < count; k++) {
        const mesh = makeCar(rand);
        scene.add(mesh);
        this.cars.push({
          mesh,
          r,
          dir,
          cruise: speed,
          v: speed,
          p: (k * 8 * r) / count,
          x: 0,
          z: 0,
          honkAt: -10
        });
      }
    };
    spawn(122.75, 5, 10, 1);
    spawn(74.75, 3, 8, -1);
  }

  update(dt, player, game, hooks) {
    for (const car of this.cars) {
      const pos0 = ringPos(car.r, car.p);
      const h = HEADS[pos0.i] + (car.dir === -1 ? Math.PI : 0);
      const fx = Math.sin(h);
      const fz = Math.cos(h);
      const dx = player.pos.x - car.x;
      const dz = player.pos.z - car.z;
      const fwd = dx * fx + dz * fz;
      const lat = Math.abs(dx * Math.cos(h) - dz * Math.sin(h));
      let obstacle = Infinity;
      if (fwd > 0 && fwd < 45 && lat < 2.6) obstacle = fwd - 3;
      const per = 8 * car.r;
      for (const other of this.cars) {
        if (other === car || other.r !== car.r) continue;
        let gap = ((other.p - car.p) * car.dir) % per;
        if (gap < 0) gap += per;
        if (gap < 16 && gap - 6 < obstacle) obstacle = gap - 6;
      }

      const stopDist = (car.v * car.v) / (2 * BRAKE);
      let target = car.cruise;
      if (game.time < (car.resumeAt || 0)) target = 0;
      else if (obstacle < Infinity) {
        const cannotStop = obstacle < stopDist + 0.5 && obstacle > 2 && car.v > 5;
        if (cannotStop) {
          if (obstacle < 10 && game.time > car.honkAt + 2) {
            car.honkAt = game.time;
            hooks.onHonk();
          }
        } else {
          const vSafe = obstacle <= 1.5 ? 0 : Math.sqrt(2 * BRAKE * (obstacle - 1.5));
          target = Math.min(car.cruise, vSafe);
        }
      }
      if (car.v > target) car.v = Math.max(target, car.v - BRAKE * dt);
      else car.v = Math.min(car.cruise, car.v + ACCEL * dt);

      car.p += car.v * car.dir * dt;
      const pos = ringPos(car.r, car.p);
      const rx = Math.cos(h) * 2.6;
      const rz = -Math.sin(h) * 2.6;
      car.x = pos.x + rx;
      car.z = pos.z + rz;
      car.mesh.position.set(car.x, 0, car.z);
      car.mesh.rotation.y = h;

      const dist = Math.hypot(player.pos.x - car.x, player.pos.z - car.z);
      if (dist < 2.4 && car.v > 3.5) {
        if (game.time > (game.accidentCooldown || 0)) {
          game.accidentCooldown = game.time + 3;
          const impact = car.v;
          car.resumeAt = game.time + 12;
          car.v = 0;
          hooks.onAccident({ speed: impact, severe: impact > 8.5 });
        }
      } else if (dist < 2.4 && car.v > 0.2 && dist > 0.001) {
        const px = player.pos.x - car.x;
        const pz = player.pos.z - car.z;
        player.pos.x = car.x + (px / dist) * 2.4;
        player.pos.z = car.z + (pz / dist) * 2.4;
      }
    }
  }
}
