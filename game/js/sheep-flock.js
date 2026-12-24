// sheep-flock.js — the coloured sheep of Shearhaven: flocking, fleeing,
// and being shorn into yarn. Sheep are companions and charges, never mounts.
// One job: sheep state and behaviour. Drawing lives in render-world.js.
"use strict";

const WOOL_COLORS = [
  { id: "pink",  name: "Pink",  body: "#f49ac1", shade: "#d96f9e" },
  { id: "red",   name: "Red",   body: "#e4574d", shade: "#c23a32" },
  { id: "sky",   name: "Sky",   body: "#6fc3e7", shade: "#4798c4" },
  { id: "teal",  name: "Teal",  body: "#3fbfae", shade: "#2a9687" },
  { id: "yellow",name: "Yellow",body: "#f6cf4b", shade: "#d9ab26" },
  { id: "cream", name: "Cream", body: "#f7ecd4", shade: "#ddc99e" },
];
const woolById = id => WOOL_COLORS.find(c => c.id === id);

// Each grazing ground favours different colours, so an order sends you
// across the map instead of farming one spot.
const GRAZING_GROUNDS = [
  { x: 760,  y: 1420, r: 430, colors: ["pink", "red", "yellow"] },   // Rainbow Meadow
  { x: 520,  y: 760,  r: 400, colors: ["sky", "teal", "cream"] },    // Pinewatch
  { x: 2880, y: 720,  r: 420, colors: ["cream", "yellow", "pink"] }, // Windmill Hill
  { x: 1980, y: 1180, r: 380, colors: ["teal", "sky", "red"] },      // north bank
  { x: 1500, y: 2050, r: 460, colors: ["red", "pink", "teal"] },     // south pasture
  { x: 2600, y: 1900, r: 400, colors: ["yellow", "sky", "cream"] },  // festival fields
];

// Sheep graze round buildings, never through walls or over roofs:
// nudge any sheep inside a footprint back out to its edge.
function pushOutOfBuildings(sheep) {
  for (const b of BUILDING_FOOTPRINTS) {
    const dx = sheep.x - b.x, dy = sheep.y - b.y;
    const d = Math.hypot(dx, dy);
    if (d < b.r) {
      const push = d > 1 ? b.r / d : 1;
      sheep.x = b.x + (d > 1 ? dx * push : b.r);
      sheep.y = b.y + (d > 1 ? dy * push : 0);
    }
  }
}

let sheepSeed = 424242;
function sheepRandom() {
  sheepSeed = (sheepSeed * 1103515245 + 12345) >>> 0;
  return sheepSeed / 4294967296;
}

function spawnFlock(count) {
  const flock = [];
  for (let i = 0; i < count; i++) {
    const ground = GRAZING_GROUNDS[i % GRAZING_GROUNDS.length];
    const angle = sheepRandom() * Math.PI * 2;
    const dist = Math.sqrt(sheepRandom()) * ground.r;
    flock.push({
      id: i,
      x: ground.x + Math.cos(angle) * dist,
      y: ground.y + Math.sin(angle) * dist * 0.72,
      vx: 0, vy: 0,
      color: ground.colors[i % ground.colors.length],
      home: ground,
      shorn: false,
      regrow: 0,
      hopPhase: sheepRandom() * Math.PI * 2,
      facing: sheepRandom() < 0.5 ? -1 : 1,
      scale: 0.85 + sheepRandom() * 0.35,
    });
  }
  for (const sheep of flock) pushOutOfBuildings(sheep);
  // The big cream ewe leads the north-bank flock: slow and fearless,
  // a living landmark. She is a companion, never a mount.
  flock.push({
    id: count, x: 1560, y: 900, vx: 0, vy: 0, color: "cream",
    home: GRAZING_GROUNDS[3], shorn: false, regrow: 0,
    hopPhase: 0, facing: 1, scale: 1.65, flockLeader: true,
  });
  return flock;
}

// Sheep drift home, keep apart, and scatter downhill when a skier
// charges in — herding them toward a fence line is the quiet skill.
function updateFlock(flock, player, dt, time) {
  for (const sheep of flock) {
    if (sheep.regrow > 0) {
      sheep.regrow -= dt;
      if (sheep.regrow <= 0) sheep.shorn = false;
    }
    let ax = (sheep.home.x - sheep.x) * 0.012;
    let ay = (sheep.home.y - sheep.y) * 0.012;
    const dx = sheep.x - player.x, dy = sheep.y - player.y;
    const distSq = dx * dx + dy * dy;
    const panicRadius = sheep.flockLeader ? 60 : 210;
    if (distSq < panicRadius * panicRadius && player.airborne <= 0) {
      const d = Math.max(24, Math.sqrt(distSq));
      const flee = sheep.flockLeader ? 26 : 300;
      ax += (dx / d) * flee;
      ay += (dy / d) * flee + 130; // sheep bolt downhill, like everyone here
    }
    sheep.vx = (sheep.vx + ax * dt) * Math.pow(0.12, dt);
    sheep.vy = (sheep.vy + ay * dt) * Math.pow(0.12, dt);
    sheep.x += sheep.vx * dt;
    sheep.y += sheep.vy * dt;
    sheep.x = Math.max(60, Math.min(WORLD.width - 60, sheep.x));
    sheep.y = Math.max(90, Math.min(WORLD.height - 70, sheep.y));
    if (Math.abs(sheep.vx) > 14) sheep.facing = sheep.vx > 0 ? 1 : -1;
    sheep.hopPhase += dt * (4 + Math.hypot(sheep.vx, sheep.vy) * 0.045);
    sheep.bob = Math.abs(Math.sin(sheep.hopPhase)) * Math.min(7, Math.hypot(sheep.vx, sheep.vy) * 0.03);
  }
  // Gentle separation so the flock reads as individuals, not a blob.
  for (let i = 0; i < flock.length; i++) {
    for (let j = i + 1; j < flock.length; j++) {
      const a = flock[i], b = flock[j];
      const dx = b.x - a.x, dy = b.y - a.y;
      const d2 = dx * dx + dy * dy;
      if (d2 > 1 && d2 < 62 * 62) {
        const d = Math.sqrt(d2), push = (62 - d) * 0.32;
        a.x -= dx / d * push; a.y -= dy / d * push;
        b.x += dx / d * push; b.y += dy / d * push;
      }
    }
  }
  for (const sheep of flock) pushOutOfBuildings(sheep);
}

// Shear the nearest unshorn sheep inside reach. Returns its colour id,
// or null. The sheep keeps its dignity and a cream crew-cut.
function shearNearestSheep(flock, x, y, reach) {
  let best = null, bestDist = reach;
  for (const sheep of flock) {
    if (sheep.shorn || sheep.flockLeader) continue;
    const d = Math.hypot(sheep.x - x, sheep.y - y);
    if (d < bestDist) { best = sheep; bestDist = d; }
  }
  if (!best) return null;
  best.shorn = true;
  best.regrow = 26;
  best.vx += best.facing * 130;
  best.vy += 90;
  return { color: best.color, x: best.x, y: best.y };
}

// Where is the flock leader? Her grazing ground is the cream-wool hint
// the order card never spells out — noticing the world is rewarded.
function flockLeaderPosition(flock) {
  const ewe = flock.find(s => s.flockLeader);
  return ewe ? { x: ewe.x, y: ewe.y } : null;
}
