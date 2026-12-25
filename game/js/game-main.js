// game-main.js — Shearhaven boot, input, camera and the run loop:
// shear the ringed sheep, choose your route, deliver before dusk.
// One job: wiring. World, flock, skier, quests, render and HUD live
// in their own files and are only orchestrated from here.
"use strict";

const VIEW = { w: 1280, h: 720 };
const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

const game = {
  mode: "title",            // title | playing | paused | finished
  time: 0, player: createSkier(), flock: spawnFlock(66), quest: createQuestState(), clock: createDuskClock(240),
  cam: { x: 0, y: 0 }, input: { left: false, right: false, tuck: false, brake: false },
  rally: 0,                 // seconds of wide shear reach after a flip
  showMap: false,
  yarnFlights: [],          // yarn balls arcing from sheep to basket
  woolParticles: [],        // burst of loose wool the instant shears bite
  floaters: [],             // "+1 PINK WOOL" rising off a fresh shear
  shotMode: 0,
};

function resetRun() {
  game.player = createSkier();
  game.flock = spawnFlock(66);
  game.quest = createQuestState();
  game.clock = createDuskClock(240);
  game.rally = 0;
  game.yarnFlights = [];
  game.woolParticles = [];
  game.floaters = [];
  game.mode = "playing";
}

// Camera looks ahead of the skier so landmarks and route bends enter
// the frame before you reach them — distance is the invitation.
function updateCamera(dt) {
  const p = game.player;
  const lookX = p.x + p.vx * 0.55 - VIEW.w / 2;
  const lookY = p.y + p.vy * 0.55 - VIEW.h / 2;
  const k = Math.min(1, dt * 3.2);
  game.cam.x += (lookX - game.cam.x) * k;
  game.cam.y += (lookY - game.cam.y) * k;
  game.cam.x = Math.max(0, Math.min(WORLD.width - VIEW.w, game.cam.x));
  game.cam.y = Math.max(0, Math.min(WORLD.height - VIEW.h, game.cam.y));
}

function shearAt(x, y, reach) {
  const got = shearNearestSheep(game.flock, x, y, reach);
  if (!got) return false;
  const kind = addYarnToBasket(game.quest, got.color);
  spawnShearBurst(got.x, got.y, got.color, kind === "needed");
  game.yarnFlights.push({
    x: got.x, y: got.y - 30, color: got.color, t: 0, needed: kind === "needed",
  });
  if (orderIsComplete(game.quest) && game.quest.messageTimer <= 0) {
    const place = landmarkById(currentOrder(game.quest).deliverTo);
    game.quest.message = `Basket full — ski to ${place.label}!`;
    game.quest.messageTimer = 2.6;
  }
  return true;
}

// Shear moment made visible: wool burst + "+1 COLOUR WOOL" floater (shot 2 stages this).
function spawnShearBurst(x, y, color, needed) {
  const wool = woolById(color); for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2 + (i % 3) * 0.35;
    const sp = 78 + (i % 5) * 34; game.woolParticles.push({
      x: x + Math.cos(a) * 18, y: y - 18 + Math.sin(a) * 10, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * 0.55 - 72,
      life: 0.95, size: 5.5 + (i % 4) * 2.4, body: i % 3 === 0 ? wool.shade : wool.body,
    });
  }
  game.floaters.push({ x, y: y - 96, life: 1.25, text: needed ? `+1 ${wool.name.toUpperCase()} WOOL` : "+1 WOOL", color: wool.body,
  });
}

function updateShearEffects(dt) { for (const pt of game.woolParticles) { pt.life -= dt; pt.x += pt.vx * dt; pt.y += pt.vy * dt;
    pt.vy += 300 * dt; pt.vx *= Math.pow(0.25, dt);
  }
  game.woolParticles = game.woolParticles.filter(pt => pt.life > 0); for (const f of game.floaters) { f.life -= dt; f.y -= 44 * dt; }
  game.floaters = game.floaters.filter(f => f.life > 0);
}

function drawShearEffects() { for (const pt of game.woolParticles) { const x = pt.x - game.cam.x, y = pt.y - game.cam.y; ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, pt.life * 1.6)); ctx.fillStyle = pt.body;
    ctx.beginPath(); ctx.arc(x, y, pt.size, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = "rgba(255,255,255,0.9)"; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.arc(x, y, pt.size, 0.5, 2.7); ctx.stroke(); ctx.restore();
  }
  for (const f of game.floaters) { const x = f.x - game.cam.x, y = f.y - game.cam.y; ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, f.life * 1.8)); ctx.font = "900 30px system-ui, sans-serif"; ctx.textAlign = "center";
    ctx.lineWidth = 7; ctx.strokeStyle = "rgba(38,54,78,0.92)"; ctx.strokeText(f.text, x, y); ctx.fillStyle = f.color;
    ctx.fillText(f.text, x, y); ctx.restore();
  }
}

function updateGame(dt) {
  game.time += dt;
  if (game.mode !== "playing") return;
  const p = game.player;
  updateSkier(p, game.input, dt);
  updateFlock(game.flock, p, dt, game.time);
  updateDuskClock(game.clock, game.quest, dt);
  if (game.rally > 0) game.rally -= dt;
  if (game.quest.messageTimer > 0) game.quest.messageTimer -= dt;

  // Landing a flip rallies the flock: wider shear reach for a while.
  if (p.landedFlip !== undefined && p.landedFlip !== 0) {
    if (p.landedFlip > 0) {
      game.rally = 7;
      game.quest.styleYarn += p.landedFlip;
      game.quest.score += 150 * p.landedFlip;
      game.quest.message = p.landedFlip > 1 ? "Double flip — flock rallied!" : "Flip landed — flock rallied!";
    } else {
      game.quest.message = "Face-plant! Shake off the snow";
    }
    game.quest.messageTimer = 2.2;
    p.landedFlip = 0;
  }

  // Skiing through a ringed sheep at carving speed shears it on the pass.
  if (p.airborne <= 0 && p.tumble <= 0 && p.speed > 170) {
    shearAt(p.x, p.y, game.rally > 0 ? 118 : 74);
  }
  tryDeliverOrder(game.quest, p);
  updateShearEffects(dt);
  for (const f of game.yarnFlights) f.t += dt * 1.7;
  game.yarnFlights = game.yarnFlights.filter(f => f.t < 1);
  updateCamera(dt);
  if (game.quest.finished) game.mode = "finished";
}

function drawYarnFlights() {
  for (const f of game.yarnFlights) {
    const sx = f.x - game.cam.x, sy = f.y - game.cam.y;
    const tx = 132, ty = 112; // toward the order card basket
    const t = f.t;
    const x = sx + (tx - sx) * t;
    const y = sy + (ty - sy) * t - Math.sin(t * Math.PI) * 120;
    ctx.fillStyle = woolById(f.color).body;
    ctx.beginPath(); ctx.arc(x, y, f.needed ? 17 : 12, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = woolById(f.color).shade; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(x, y, 10, 0.4, 2.6); ctx.stroke();
  }
}

function drawTitle() {
  // The valley itself is the title backdrop; only name and START on top.
  // Framed on Rainbow Meadow and Shearhaven Barn so place reads at once.
  game.cam.x = 620; game.cam.y = 1560;
  drawScene(0);
  ctx.fillStyle = "rgba(30,44,68,0.28)";
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  ctx.textAlign = "center";
  ctx.font = "900 104px system-ui, sans-serif";
  ctx.lineWidth = 14; ctx.strokeStyle = "rgba(38,54,78,0.85)";
  ctx.strokeText("SHEARHAVEN", 640, 238);
  ctx.fillStyle = "#ffffff";
  ctx.fillText("SHEARHAVEN", 640, 238);
  roundedPanel(ctx, 520, 300, 240, 76, 38, "#f08c2e");
  ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.roundRect(520, 300, 240, 76, 38); ctx.stroke();
  ctx.fillStyle = "#ffffff"; ctx.font = "900 40px system-ui, sans-serif";
  ctx.fillText("START", 640, 352);
}

function drawFinished() {
  drawScene(game.time);
  ctx.fillStyle = "rgba(30,44,68,0.45)";
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  ctx.textAlign = "center"; ctx.fillStyle = "#ffffff";
  ctx.font = "900 72px system-ui, sans-serif";
  ctx.fillText(game.quest.won ? "FESTIVAL READY!" : "DUSK IN SHEARHAVEN", 640, 268);
  ctx.font = "700 30px system-ui, sans-serif";
  ctx.fillText(`Orders delivered ${game.quest.delivered}/${ORDER_BOOK.length} · Flips ${game.quest.styleYarn} · Score ${game.quest.score}`, 640, 330);
  roundedPanel(ctx, 500, 386, 280, 72, 36, "#f08c2e");
  ctx.fillStyle = "#ffffff"; ctx.font = "900 34px system-ui, sans-serif";
  ctx.fillText("SKI AGAIN", 640, 433);
}

function drawScene(time) {
  const dusk = duskFraction(game.clock);
  drawValley(ctx, game.cam, VIEW, time, dusk);
  // Depth order: landmarks and pines behind, flock and skier sorted by y.
  const gold = goldenHour(dusk);
  const actors = [];
  for (const pine of PINE_FOREST) {
    if (inView(pine.x, pine.y, game.cam, VIEW, 140)) {
      // Fake depth: pines lower in frame draw larger, far ones smaller.
      const depth = 0.82 + Math.max(0, Math.min(1, (pine.y - game.cam.y) / VIEW.h)) * 0.34;
      actors.push({ y: pine.y, draw: () => drawPine(ctx, pine.x - game.cam.x, pine.y - game.cam.y, pine.scale * depth, pine.shade, gold) });
    }
  }
  for (const pine of FOREGROUND_PINES) {
    if (inView(pine.x, pine.y, game.cam, VIEW, 320))
      actors.push({ y: pine.y, draw: () => drawPine(ctx, pine.x - game.cam.x, pine.y - game.cam.y, pine.scale, pine.shade, gold) });
  }
  const order = currentOrder(game.quest);
  for (const sheep of game.flock) {
    const needed = (order.needs[sheep.color] || 0) > basketCount(game.quest, sheep.color);
    actors.push({ y: sheep.y, draw: () => drawSheep(ctx, sheep, game.cam, needed && game.mode === "playing", gold) });
  }
  actors.push({ y: game.player.y + 1, draw: () => drawSkier(ctx, game.player, game.cam, time, gold) });
  actors.sort((a, b) => a.y - b.y).forEach(a => a.draw());
  if (game.mode === "playing") {
    drawQuestBeacon(ctx, game.cam, landmarkById(order.deliverTo), time, orderIsComplete(game.quest));
  }
  if (dusk > 0.72) { // last light: indigo settles, lanterns take over
    ctx.fillStyle = `rgba(52,48,104,${(dusk - 0.72) * 0.42})`;
    ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  }
}

function drawFrame() {
  if (game.mode === "title") { drawTitle(); return; }
  if (game.mode === "finished") { drawFinished(); return; }
  drawScene(game.time);
  drawShearEffects();
  drawYarnFlights();
  if (!game.showMap) drawOrderCard(ctx, game.quest, game.clock, game.player);
  drawMinimap(ctx, game.player, game.quest, game.showMap);
  drawDeliveryArrow(ctx, game.player, game.quest, game.cam, VIEW);
  drawCenterMessage(ctx, game.quest);
  if (game.rally > 0) {
    ctx.fillStyle = "#f08c2e"; ctx.font = "bold 19px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(`FLOCK RALLIED ${Math.ceil(game.rally)}s — wide shear reach`, 640, 64);
  }
  drawControlsHint(ctx);
  if (game.mode === "paused") {
    ctx.fillStyle = "rgba(30,44,68,0.45)"; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
    ctx.fillStyle = "#ffffff"; ctx.font = "900 64px system-ui, sans-serif";
    ctx.textAlign = "center"; ctx.fillText("PAUSED", 640, 372);
  }
}

// ---- Input: keyboard carves, mouse shears and starts. Desktop first. ----
const KEYMAP = {
  ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right",
  ArrowUp: "tuck", KeyW: "tuck", ArrowDown: "brake", KeyS: "brake",
};
window.addEventListener("keydown", e => {
  if (KEYMAP[e.code]) { game.input[KEYMAP[e.code]] = true; e.preventDefault(); }
  if (e.code === "Space") {
    e.preventDefault();
    if (game.mode === "title" || game.mode === "finished") resetRun();
    else if (game.mode === "playing") launchSkier(game.player, 0.82);
  }
  if (e.code === "KeyE" && game.mode === "playing") {
    shearAt(game.player.x, game.player.y, game.rally > 0 ? 150 : 104);
  }
  if (e.code === "KeyM") game.showMap = !game.showMap;
  if (e.code === "KeyP" || e.code === "Escape") {
    if (game.mode === "playing") game.mode = "paused";
    else if (game.mode === "paused") game.mode = "playing";
  }
  if (e.code === "Enter" && (game.mode === "title" || game.mode === "finished")) resetRun();
});
window.addEventListener("keyup", e => {
  if (KEYMAP[e.code]) game.input[KEYMAP[e.code]] = false;
});
canvas.addEventListener("pointerdown", e => {
  const rect = canvas.getBoundingClientRect();
  const mx = (e.clientX - rect.left) * VIEW.w / rect.width;
  const my = (e.clientY - rect.top) * VIEW.h / rect.height;
  if (game.mode === "title" || game.mode === "finished") { resetRun(); return; }
  if (game.mode !== "playing") return;
  // Clicking a sheep shears it if it is within a generous reach of you.
  const wx = mx + game.cam.x, wy = my + game.cam.y;
  if (Math.hypot(wx - game.player.x, wy - game.player.y) < 230) shearAt(wx, wy, 92);
});

// ---- Screenshot staging: ?shot=1..4 poses real gameplay states so the
// maker screenshots are true renders of this code, composed on purpose.
// Deterministic carve spray for staged shots: same particles the live
// skier kicks up, laid along the line just skied.
function stageSpray(p, count) {
  p.spray = [];
  for (let i = 0; i < count; i++) {
    const back = 18 + i * 13;
    p.spray.push({
      x: p.x - Math.cos(p.heading) * back + Math.sin(i * 2.7) * 16,
      y: p.y - Math.sin(p.heading) * back * 0.72 + 16 + Math.cos(i * 1.9) * 8,
      vx: 0, vy: 0, life: 0.92 - i * 0.055, size: 4 + (i % 4) * 2.2,
    });
  }
}

function stageShot(n) {
  resetRun();
  game.shotMode = n;
  const p = game.player;
  if (n === 1) {          // Cover: carving the Windmill Drop fork — windmill
                          // and miller's cottage above, signpost and flock
                          // beside, delivery arrow naming the barn ahead.
    p.x = 2440; p.y = 915; p.heading = 0.82; p.vx = 250; p.vy = 280; p.speed = 375;
    p.carveLean = 0.85;
    stageSpray(p, 13);
    game.quest.basket = { pink: 1 };
    game.quest.score = 350;
    game.clock.left = 92; // golden hour: warm ridge, long shadows, lit lanterns
    placeFlockNear(2310, 1010, 12);
    game.cam.x = 2030; game.cam.y = 360; // windmill clear of the minimap
  } else if (n === 2) {   // Shear burst, open south bank: shorn sheep, wool
                          // in the air, ringed teal next, river+bridge behind.
    p.x = 1310; p.y = 1605; p.heading = 0.62; p.vx = 255; p.vy = 185; p.speed = 315;
    p.carveLean = 0.72;
    stageSpray(p, 11);
    game.quest.orderIndex = 1; game.quest.basket = { sky: 2, teal: 1 };
    game.quest.score = 900;
    game.clock.left = 96;
    placeFlockNear(1130, 1710, 9);
    for (const sheep of game.flock) { // nobody stands on the deck or the skier
      if (Math.abs(sheep.x - RIVER.bridgeX) < 170 && Math.abs(sheep.y - RIVER.y) < 170)
        sheep.x -= 330;
      if (Math.hypot(sheep.x - p.x, sheep.y - p.y) < 170) sheep.x -= 260;
    }
    // The sheep just shorn: crew-cut, burst frozen mid-air, yarn arcing
    // to the basket. Staged with the same spawnShearBurst live play uses.
    const shorn = game.flock[0];
    shorn.x = 1445; shorn.y = 1695; shorn.color = "sky";
    shorn.shorn = true; shorn.regrow = 26; shorn.facing = 1; shorn.scale = 1.12;
    const nextTarget = game.flock[1];
    nextTarget.x = 1225; nextTarget.y = 1745; nextTarget.color = "teal";
    nextTarget.shorn = false; nextTarget.facing = -1; nextTarget.scale = 1.08;
    spawnShearBurst(shorn.x, shorn.y, "sky", true);
    for (const pt of game.woolParticles) { // advance the burst a beat
      pt.x += pt.vx * 0.3; pt.y += pt.vy * 0.3 + 16;
    }
    game.yarnFlights.push({ x: shorn.x, y: shorn.y - 34, color: "sky", t: 0.3, needed: true });
    for (const sheep of game.flock.slice(2)) { // keep the focal pair clear
      if (Math.hypot(sheep.x - p.x, sheep.y - p.y) < 190 ||
          Math.hypot(sheep.x - shorn.x, sheep.y - shorn.y) < 190) sheep.x -= 300;
    }
    game.cam.x = 880; game.cam.y = 1240;
  } else if (n === 3) {   // Flip off the barn ramp with a full basket: ramp,
                          // airborne skier, landing ring, and the delivery
                          // beacon burning over Shearhaven Barn village.
    p.x = 1120; p.y = 1780; p.heading = 0.95; p.vx = 210; p.vy = 300; p.speed = 366;
    launchSkier(p, 0.9); p.airborne = 0.5; p.airHeight = 108; p.flipAngle = 2.6;
    game.quest.basket = { pink: 2, yellow: 1 };
    game.quest.score = 950;
    game.yarnFlights.push({ x: 980, y: 1860, color: "yellow", t: 0.25, needed: true });
game.clock.left = 122;
    placeFlockNear(900, 1980, 10);
    for (const sheep of game.flock) { // sheep graze yards, never rooftops
      if (Math.abs(sheep.x - 1180) < 200 && sheep.y > 1860) sheep.x -= 340;
      if (Math.hypot(sheep.x - 1410, sheep.y - 1980) < 130) sheep.x += 230;
      if (Math.hypot(sheep.x - 960, sheep.y - 1960) < 110) sheep.y += 130;
    }
    game.cam.x = 420; game.cam.y = 1540;
  } else if (n === 4) {   // Full valley map: terrain, named routes and the
                          // dashed quest line to Festival Green.
    p.x = 2030; p.y = 1930; p.heading = 0.55; p.vx = 235; p.vy = 125; p.speed = 266;
    game.quest.orderIndex = 2; game.quest.basket = { cream: 2, red: 1, pink: 1 };
    game.quest.delivered = 2; game.quest.score = 1850;
    game.clock.left = 92;
    game.showMap = true;
    placeFlockNear(2380, 2220, 8);
    game.cam.x = Math.max(0, Math.min(WORLD.width - VIEW.w, p.x - VIEW.w / 2));
    game.cam.y = Math.max(0, Math.min(WORLD.height - VIEW.h, p.y - VIEW.h / 2));
  }
  for (const sheep of game.flock) { // staged sheep graze banks, never the river
    if (Math.abs(sheep.y - RIVER.y) < 95 && Math.abs(sheep.x - RIVER.bridgeX) > 130)
      sheep.y -= 200;
  }
  updateFlock(game.flock, p, 0.016, 0);
}

function placeFlockNear(cx, cy, count) {
  game.flock.slice(0, count).forEach((sheep, i) => {
    const a = i / count * Math.PI * 2;
    const r = 190 + (i % 4) * 105;
    sheep.x = cx + Math.cos(a) * r;
    sheep.y = cy + Math.sin(a) * r * 0.6;
    sheep.facing = Math.cos(a) > 0 ? -1 : 1;
    sheep.color = WOOL_COLORS[i % WOOL_COLORS.length].id;
    sheep.shorn = false;
  });
}

const shotParam = new URLSearchParams(location.search).get("shot");
if (shotParam) stageShot(Math.max(1, Math.min(4, parseInt(shotParam, 10) || 1)));

let lastStamp = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - lastStamp) / 1000);
  lastStamp = now;
  if (!game.shotMode) updateGame(dt);
  else game.time += dt * 0.25; // gentle windmill and river motion in shots
  drawFrame();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Test hooks: automated play assertions drive the same code paths.
window.__shearhaven = { game, resetRun, shearAt, stageShot, launchSkier, updateGame };
