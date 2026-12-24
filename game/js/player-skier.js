// player-skier.js — the shearer on skis: carving with weight, jumping,
// flipping, landing and tumbling. The skis are the only vehicle.
// One job: player movement physics. Input mapping lives in game-main.js.
"use strict";

function createSkier() {
  return {
    x: 1700, y: 380, vx: 0, vy: 0,
    heading: Math.PI / 2,       // pointing downhill (south)
    speed: 0,
    airborne: 0,                // seconds left in the air
    airHeight: 0,               // visual height above the snow
    flipAngle: 0, flipCount: 0,
    tumble: 0,                  // seconds spent in a snowdrift after a bad landing
    spray: [],                  // snow particles kicked up while carving
    carveLean: 0,
  };
}

// Downhill is south: gravity always pulls you toward Festival Green.
// Steering carves — heading turns first, velocity follows with lag,
// so fast lines feel committed and wide.
function updateSkier(player, input, dt) {
  if (player.tumble > 0) {
    player.tumble -= dt;
    player.vx *= Math.pow(0.02, dt);
    player.vy *= Math.pow(0.02, dt);
    player.x += player.vx * dt;
    player.y += player.vy * dt;
    return;
  }

  const turnRate = player.airborne > 0 ? 0.55 : 2.35;
  if (input.left) player.heading -= turnRate * dt;
  if (input.right) player.heading += turnRate * dt;
  player.carveLean += (((input.left ? -1 : 0) + (input.right ? 1 : 0)) - player.carveLean) * Math.min(1, dt * 7);

  const drag = terrainDragAt(player.x, player.y);
  let thrust = 0;
  if (player.airborne <= 0) {
    thrust = 255;                                // the slope itself
    if (input.tuck) thrust += 190;               // W / Up: tuck and commit
    if (input.brake) thrust -= 330;              // S / Down: snowplough
  }
  player.vx += Math.cos(player.heading) * thrust * dt;
  player.vy += Math.sin(player.heading) * thrust * dt;
  player.vy += 118 * dt;                          // valley gravity, always south

  // Velocity chases heading: grip is strong on groomed snow, loose in powder.
  const grip = player.airborne > 0 ? 0.25 : (drag < 0.8 ? 3.4 : 1.7);
  const speedNow = Math.hypot(player.vx, player.vy);
  const wantVx = Math.cos(player.heading) * speedNow;
  const wantVy = Math.sin(player.heading) * speedNow;
  player.vx += (wantVx - player.vx) * Math.min(1, grip * dt);
  player.vy += (wantVy - player.vy) * Math.min(1, grip * dt);

  const friction = Math.pow(0.32, dt * drag);
  player.vx *= friction;
  player.vy *= friction;
  player.x += player.vx * dt;
  player.y += player.vy * dt;
  player.x = Math.max(50, Math.min(WORLD.width - 50, player.x));
  player.y = Math.max(70, Math.min(WORLD.height - 60, player.y));
  player.speed = Math.hypot(player.vx, player.vy);

  // Air time: height follows a parabola; holding A/D (or arrows) flips.
  if (player.airborne > 0) {
    player.airborne -= dt;
    const total = player.airTotal || 0.8;
    const phase = 1 - Math.max(0, player.airborne) / total;
    player.airHeight = Math.sin(phase * Math.PI) * (46 + player.speed * 0.055);
    if (input.left) player.flipAngle -= dt * 7.4;
    if (input.right) player.flipAngle += dt * 7.4;
    if (player.airborne <= 0) landSkier(player);
  } else {
    player.airHeight = 0;
    // Ramps launch you without a button press if you arrive with speed.
    for (const ramp of RAMPS) {
      if (player.speed > 240 && Math.hypot(player.x - ramp.x, player.y - ramp.y) < 46) {
        launchSkier(player, 0.95);
        break;
      }
    }
  }

  // Carve spray sells the weight; more speed and lean, more snow.
  if (player.airborne <= 0 && player.speed > 150 && Math.random() < 0.75) {
    player.spray.push({
      x: player.x - Math.cos(player.heading) * 16,
      y: player.y - Math.sin(player.heading) * 10 + 12,
      vx: -player.vx * 0.22 + (Math.random() - 0.5) * 90 - player.carveLean * 120,
      vy: -player.vy * 0.18 + (Math.random() - 0.5) * 60,
      life: 0.55, size: 3 + Math.random() * 6,
    });
  }
  for (const p of player.spray) {
    p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt;
  }
  player.spray = player.spray.filter(p => p.life > 0);
}

function launchSkier(player, seconds) {
  if (player.airborne > 0 || player.tumble > 0) return false;
  player.airborne = seconds;
  player.airTotal = seconds;
  player.flipAngle = 0;
  player.flipCount = 0;
  return true;
}

// Landing judges the flip: near a full turn is style yarn and a boost,
// half a turn is a face-plant in the powder.
function landSkier(player) {
  player.airHeight = 0;
  const turns = Math.abs(player.flipAngle) / (Math.PI * 2);
  const whole = Math.round(turns);
  const error = Math.abs(turns - whole);
  player.flipCount = whole;
  player.flipAngle = 0;
  if (whole >= 1 && error < 0.22) {
    player.vx *= 1.16; player.vy *= 1.16;
    player.landedFlip = whole;
  } else if (turns > 0.3 && error >= 0.22) {
    player.tumble = 1.15;
    player.landedFlip = -1;
  } else {
    player.landedFlip = 0;
  }
}
