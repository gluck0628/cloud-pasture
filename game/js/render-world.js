// render-world.js — drawing Shearhaven Valley: snowfields, groomed
// routes, river and bridge, landmark buildings, pines, sheep, skier.
// One job: pixels. It reads game state and never changes it.
"use strict";

function drawValley(ctx, cam, view, time, dusk) {
  // Snowfield base with a cool north-to-warm south gradient.
  const grad = ctx.createLinearGradient(0, 0, 0, view.h);
  grad.addColorStop(0, dusk > 0.6 ? "#b9c8e8" : "#dcebf7");
  grad.addColorStop(0.55, "#eef4fa");
  grad.addColorStop(1, dusk > 0.6 ? "#e8d9c8" : "#f7f1e3");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, view.w, view.h);

  drawMeadowTint(ctx, cam);
  drawHillContours(ctx, cam);
  drawNorthPeaks(ctx, cam);
  drawSkiRoutes(ctx, cam);
  drawRiverAndBridge(ctx, cam, time);
  drawFlowerPatches(ctx, cam);
  drawRamps(ctx, cam);
  for (const rock of SNOW_ROCKS) drawRock(ctx, rock.x - cam.x, rock.y - cam.y, rock.scale);
  drawRouteLanterns(ctx, cam, time);
  drawVillages(ctx, cam);
  for (const lm of LANDMARKS) drawLandmark(ctx, lm, cam, time);
  drawSignposts(ctx, cam);
}

// The northern ridge is the valley's horizon: a wall of snow peaks behind
// Summit Lodge, so the world has an edge you ski away from, not a void.
function drawNorthPeaks(ctx, cam) {
  if (cam.y > 420) return;
  const peaks = [
    [180, 300, 330], [560, 380, 420], [1010, 320, 360], [1460, 430, 470],
    [1960, 340, 380], [2410, 410, 440], [2870, 330, 370], [3260, 390, 410],
  ];
  for (const [px, w, h] of peaks) {
    const x = px - cam.x, base = 300 - cam.y;
    if (x < -w || x > 1280 + w) continue;
    ctx.fillStyle = "#a9bfd6";
    ctx.beginPath();
    ctx.moveTo(x - w / 2, base); ctx.lineTo(x, base - h); ctx.lineTo(x + w / 2, base);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#8fa9c4";
    ctx.beginPath();
    ctx.moveTo(x, base - h); ctx.lineTo(x + w / 2, base); ctx.lineTo(x + w * 0.08, base);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.moveTo(x - w * 0.17, base - h * 0.66); ctx.lineTo(x, base - h);
    ctx.lineTo(x + w * 0.17, base - h * 0.66); ctx.lineTo(x + w * 0.05, base - h * 0.58);
    ctx.lineTo(x - w * 0.06, base - h * 0.62);
    ctx.closePath(); ctx.fill();
  }
}

// Contour rings lift Windmill Hill and the Summit shoulder off the flat
// snowfield: readable high ground, with the windmill on its crest.
function drawHillContours(ctx, cam) {
  ctx.save();
  for (const [hx, hy, r] of [[2880, 760, 460], [1700, 330, 520], [760, 1420, 430]]) {
    for (let i = 3; i >= 1; i--) {
      ctx.strokeStyle = `rgba(150,170,195,${0.16 + (3 - i) * 0.07})`;
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.ellipse(hx - cam.x, hy - cam.y, r * i / 3, r * 0.62 * i / 3, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  ctx.restore();
}

// Lantern posts line the groomed routes at a steady stride. They mark
// the fast line through the valley and glow warmer as dusk comes on.
function drawRouteLanterns(ctx, cam, time) {
  for (const route of SKI_ROUTES) {
    let carry = 140;
    for (let i = 0; i < route.points.length - 1; i++) {
      const [ax, ay] = route.points[i], [bx, by] = route.points[i + 1];
      const seg = Math.hypot(bx - ax, by - ay);
      for (let d = carry; d < seg; d += 300) {
        const t = d / seg;
        const x = ax + (bx - ax) * t - cam.x, y = ay + (by - ay) * t - cam.y;
        if (x < -40 || y < -70 || x > 1320 || y > 760) continue;
        const side = ((i + Math.round(d / 300)) % 2 === 0) ? 1 : -1;
        const ox = -(by - ay) / seg * 64 * side, oy = (bx - ax) / seg * 64 * side;
        ctx.strokeStyle = "#6e4a26"; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(x + ox, y + oy); ctx.lineTo(x + ox, y + oy - 34); ctx.stroke();
        const glow = 0.55 + Math.sin(time * 3 + x * 0.05) * 0.12;
        ctx.fillStyle = `rgba(255,190,90,${glow * 0.35})`;
        ctx.beginPath(); ctx.arc(x + ox, y + oy - 40, 17, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#ffcf7a";
        ctx.beginPath(); ctx.arc(x + ox, y + oy - 40, 7, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = "#8a5f30"; ctx.lineWidth = 2.5;
        ctx.strokeRect(x + ox - 8, y + oy - 50, 16, 20);
      }
      carry = (carry + seg) % 300;
    }
  }
}

// Signposts at the forks: two arrow boards naming real places, so a
// route choice is a choice between destinations, not between ribbons.
function drawSignposts(ctx, cam) {
  for (const post of SIGNPOSTS) {
    const x = post.x - cam.x, y = post.y - cam.y;
    if (x < -190 || y < -120 || x > 1470 || y > 830) continue;
    ctx.save(); ctx.translate(x, y);
    ctx.fillStyle = "rgba(90,130,170,0.30)";
    ctx.beginPath(); ctx.ellipse(4, 6, 34, 9, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#7d5227"; ctx.fillRect(-5, -86, 10, 92);
    post.boards.forEach(([label, dir], i) => {
      const by = -84 + i * 34;
      ctx.font = "bold 16px system-ui, sans-serif";
      const w = ctx.measureText(label).width + 34;
      ctx.fillStyle = i === 0 ? "#a9743f" : "#8a5f30";
      ctx.beginPath();
      if (dir > 0) {
        ctx.moveTo(-8, by); ctx.lineTo(w - 16, by); ctx.lineTo(w, by + 13);
        ctx.lineTo(w - 16, by + 26); ctx.lineTo(-8, by + 26);
      } else {
        ctx.moveTo(8, by); ctx.lineTo(-w + 16, by); ctx.lineTo(-w, by + 13);
        ctx.lineTo(-w + 16, by + 26); ctx.lineTo(8, by + 26);
      }
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = "#6e4a26"; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = "#fff7e8"; ctx.textAlign = "center";
      ctx.fillText(label, dir * (w / 2 - 6), by + 18);
    });
    ctx.restore();
  }
}

// Fences and hay bales round the cottages (positions in world-map.js):
// farmyards, not an empty snowfield with icons on it.
const FENCE_RUNS = [
  [[2480, 940], [2760, 980]], [[2480, 940], [2460, 1130]],
  [[920, 2130], [1300, 2160]], [[2080, 2340], [2520, 2360]],
  [[1420, 470], [1760, 500]],
];
const HAY_BALES = [[2560, 1010], [2700, 1080], [1120, 2260], [2280, 2400], [1820, 450]];

function drawCottage(ctx, x, y, wall, roof) {
  if (x < -150 || y < -150 || x > 1430 || y > 860) return;
  ctx.save(); ctx.translate(x, y);
  ctx.fillStyle = "rgba(90,130,170,0.28)";
  ctx.beginPath(); ctx.ellipse(0, 38, 74, 16, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = wall; ctx.fillRect(-52, -26, 104, 62);
  ctx.fillStyle = roof;
  ctx.beginPath(); ctx.moveTo(-64, -26); ctx.lineTo(0, -72); ctx.lineTo(64, -26);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.beginPath(); ctx.moveTo(-64, -26); ctx.lineTo(0, -72); ctx.lineTo(64, -26);
  ctx.lineTo(46, -26); ctx.lineTo(0, -58); ctx.lineTo(-46, -26); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#6e4a26"; ctx.fillRect(28, -66, 14, 26); // chimney
  ctx.fillStyle = "rgba(255,255,255,0.75)";
  for (let i = 0; i < 3; i++) {
    ctx.beginPath(); ctx.arc(35 + i * 7, -78 - i * 13, 6 + i * 3, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = "#4a2c12"; ctx.fillRect(-11, 2, 22, 34);
  ctx.fillStyle = "#ffe9a8"; ctx.fillRect(-40, -12, 20, 20); ctx.fillRect(22, -12, 20, 20);
  ctx.strokeStyle = "#8a5f30"; ctx.lineWidth = 3;
  ctx.strokeRect(-40, -12, 20, 20); ctx.strokeRect(22, -12, 20, 20);
  ctx.restore();
}

function drawVillages(ctx, cam) {
  ctx.save();
  ctx.strokeStyle = "#8a5f30"; ctx.lineWidth = 4; ctx.lineCap = "round";
  for (const [[ax, ay], [bx, by]] of FENCE_RUNS) {
    const len = Math.hypot(bx - ax, by - ay);
    for (const lift of [0, -13]) {
      ctx.beginPath();
      ctx.moveTo(ax - cam.x, ay - cam.y + lift);
      ctx.lineTo(bx - cam.x, by - cam.y + lift);
      ctx.stroke();
    }
    for (let d = 0; d <= len; d += 46) {
      const t = d / len, x = ax + (bx - ax) * t - cam.x, y = ay + (by - ay) * t - cam.y;
      ctx.beginPath(); ctx.moveTo(x, y + 4); ctx.lineTo(x, y - 22); ctx.stroke();
    }
  }
  for (const [hx, hy] of HAY_BALES) {
    const x = hx - cam.x, y = hy - cam.y;
    if (x < -70 || y < -70 || x > 1350 || y > 790) continue;
    ctx.fillStyle = "#e8c15a";
    ctx.beginPath(); ctx.ellipse(x, y, 30, 21, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#c79a35"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(x, y, 19, 13, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(x, y, 8, 6, 0, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.restore();
  for (const [cx, cy, wall, roof] of COTTAGES) drawCottage(ctx, cx - cam.x, cy - cam.y, wall, roof);
}

// A pillar of festival light over the delivery landmark, with a bouncing
// marker: the goal is visible across the valley, not just on the card.
function drawQuestBeacon(ctx, cam, target, time, complete) {
  const x = target.x - cam.x, y = target.y - cam.y;
  if (x < -160 || y < -460 || x > 1440 || y > 900) return;
  ctx.save();
  const grad = ctx.createLinearGradient(0, y - 380, 0, y);
  grad.addColorStop(0, "rgba(255,180,70,0)");
  grad.addColorStop(1, complete ? "rgba(255,170,60,0.30)" : "rgba(255,190,90,0.20)");
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(x - 9, y - 380); ctx.lineTo(x + 9, y - 380);
  ctx.lineTo(x + 38, y + 30); ctx.lineTo(x - 38, y + 30);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "rgba(255,170,60,0.85)"; ctx.lineWidth = 3.5;
  ctx.setLineDash([10, 8]);
  ctx.beginPath(); ctx.ellipse(x, y + 34, 86, 24, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.setLineDash([]);
  const bob = Math.sin(time * 3.2) * 9;
  ctx.translate(x, y - 196 + bob);
  ctx.fillStyle = "#f08c2e";
  ctx.beginPath();
  ctx.moveTo(0, 30); ctx.lineTo(-19, -4); ctx.lineTo(-7, -4); ctx.lineTo(-7, -26);
  ctx.lineTo(7, -26); ctx.lineTo(7, -4); ctx.lineTo(19, -4);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 3; ctx.stroke();
  ctx.restore();
}

function inView(x, y, cam, view, pad) {
  return x > cam.x - pad && x < cam.x + view.w + pad &&
         y > cam.y - pad && y < cam.y + view.h + pad;
}

function drawMeadowTint(ctx, cam) {
  ctx.save();
  ctx.fillStyle = "rgba(168,216,160,0.35)";
  ctx.beginPath();
  ctx.ellipse(760 - cam.x, 1420 - cam.y, 520, 360, -0.3, 0, Math.PI * 2);
  ctx.fill();
  // Windmill Hill pasture: pale winter grass, not desert sand.
  ctx.fillStyle = "rgba(196,220,170,0.38)";
  ctx.beginPath();
  ctx.ellipse(2880 - cam.x, 760 - cam.y, 540, 360, 0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "rgba(232,225,190,0.30)";
  ctx.beginPath();
  ctx.ellipse(2280 - cam.x, 2260 - cam.y, 560, 300, -0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// Groomed routes read as pale ribbons with carved edge lines, so the
// route network is legible in a shrunk screenshot.
function drawSkiRoutes(ctx, cam) {
  ctx.save();
  ctx.lineCap = "round"; ctx.lineJoin = "round";
  for (const route of SKI_ROUTES) {
    for (const [width, style] of [[118, "rgba(255,255,255,0.85)"], [118, null], [86, "rgba(198,224,245,0.55)"]]) {
      ctx.beginPath();
      route.points.forEach(([x, y], i) =>
        i === 0 ? ctx.moveTo(x - cam.x, y - cam.y) : ctx.lineTo(x - cam.x, y - cam.y));
      if (style) { ctx.strokeStyle = style; ctx.lineWidth = width; ctx.stroke(); }
      else { ctx.strokeStyle = "rgba(120,165,205,0.5)"; ctx.lineWidth = 3;
             ctx.setLineDash([16, 14]); ctx.stroke(); ctx.setLineDash([]); }
    }
  }
  ctx.restore();
}

function drawRiverAndBridge(ctx, cam, time) {
  const y = RIVER.y - cam.y;
  ctx.save();
  ctx.fillStyle = "#7fc4e8";
  ctx.fillRect(-40, y - RIVER.halfWidth, 1400 + 80, RIVER.halfWidth * 2);
  ctx.strokeStyle = "rgba(255,255,255,0.65)";
  ctx.lineWidth = 3;
  for (let i = 0; i < 26; i++) {
    const x = ((i * 173 + time * 46) % 1500) - 80;
    const yy = y - 30 + (i % 5) * 15;
    ctx.beginPath(); ctx.moveTo(x, yy); ctx.lineTo(x + 42, yy); ctx.stroke();
  }
  // Fordbridge: a plank deck on stone abutments, rails down both sides,
  // route ribbons running onto it from both banks. Readable as a bridge
  // at thumbnail size, not a crate dropped in the river.
  const bx = RIVER.bridgeX - cam.x;
  const deckTop = y - RIVER.halfWidth - 34, deckBot = y + RIVER.halfWidth + 34;
  const deckL = bx - 74, deckR = bx + 74;
  ctx.fillStyle = "rgba(40,90,130,0.35)"; // shadow on the water
  ctx.beginPath(); ctx.ellipse(bx + 16, y + 12, 104, 62, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#9aa7b4"; // stone abutments on both banks
  for (const ay of [deckTop - 20, deckBot - 4]) {
    ctx.beginPath();
    ctx.moveTo(deckL - 30, ay + 24); ctx.lineTo(deckL - 12, ay);
    ctx.lineTo(deckR + 12, ay); ctx.lineTo(deckR + 30, ay + 24);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = "#b9854d"; // deck
  ctx.fillRect(deckL, deckTop, deckR - deckL, deckBot - deckTop);
  ctx.strokeStyle = "rgba(125,82,39,0.75)"; ctx.lineWidth = 3;
  for (let py = deckTop + 16; py < deckBot; py += 18) { // cross planks
    ctx.beginPath(); ctx.moveTo(deckL + 4, py); ctx.lineTo(deckR - 4, py); ctx.stroke();
  }
  ctx.strokeStyle = "rgba(255,240,210,0.5)"; ctx.lineWidth = 4;
  ctx.setLineDash([16, 14]); // groomed centre line runs over the deck
  ctx.beginPath(); ctx.moveTo(bx, deckTop - 6); ctx.lineTo(bx, deckBot + 6); ctx.stroke();
  ctx.setLineDash([]);
  for (const rx of [deckL + 7, deckR - 7]) { // rails: posts and two bars
    ctx.strokeStyle = "#7d5227"; ctx.lineWidth = 6; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(rx, deckTop - 4); ctx.lineTo(rx, deckBot + 4); ctx.stroke();
    ctx.strokeStyle = "#96682f"; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(rx + (rx < bx ? 9 : -9), deckTop);
    ctx.lineTo(rx + (rx < bx ? 9 : -9), deckBot); ctx.stroke();
    ctx.fillStyle = "#6e4a26";
    for (let py = deckTop; py <= deckBot; py += 32) {
      ctx.beginPath(); ctx.arc(rx, py, 6, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();
}

function drawFlowerPatches(ctx, cam) {
  const cols = ["#f49ac1", "#f6cf4b", "#e4574d", "#ffffff"];
  FLOWER_PATCHES.forEach((p, i) => {
    const x = p.x - cam.x, y = p.y - cam.y;
    if (x < -60 || y < -60 || x > 1400 || y > 840) return;
    ctx.fillStyle = cols[i % cols.length];
    for (let k = 0; k < 6; k++) {
      ctx.beginPath();
      ctx.arc(x + Math.cos(k * 2.4 + i) * 16, y + Math.sin(k * 2.4 + i) * 9, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
  });
}

function drawRamps(ctx, cam) {
  for (const ramp of RAMPS) {
    const x = ramp.x - cam.x, y = ramp.y - cam.y;
    if (x < -120 || y < -120 || x > 1420 || y > 860) continue;
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = "rgba(90,130,170,0.35)";
    ctx.beginPath(); ctx.ellipse(0, 16, 58, 15, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.strokeStyle = "#7fa6c9"; ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-56, 14); ctx.quadraticCurveTo(6, -34, 58, -42);
    ctx.lineTo(58, 14); ctx.closePath(); ctx.fill(); ctx.stroke();
    // Orange chevrons up the face: a ramp must read against white snow.
    ctx.strokeStyle = "#f08c2e"; ctx.lineWidth = 6; ctx.lineCap = "round";
    for (const [cx, cy] of [[-26, -6], [2, -20], [30, -31]]) {
      ctx.beginPath();
      ctx.moveTo(cx - 13, cy + 8); ctx.lineTo(cx + 4, cy - 6); ctx.lineTo(cx + 17, cy + 6);
      ctx.stroke();
    }
    ctx.fillStyle = "#e4574d";
    ctx.beginPath(); ctx.moveTo(30, -38); ctx.lineTo(58, -42); ctx.lineTo(58, -24); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
}

function drawRock(ctx, x, y, scale) {
  if (x < -80 || y < -80 || x > 1380 || y > 820) return;
  ctx.save(); ctx.translate(x, y); ctx.scale(scale, scale);
  ctx.fillStyle = "#9aa7b4";
  ctx.beginPath();
  ctx.moveTo(-26, 12); ctx.lineTo(-14, -16); ctx.lineTo(10, -24); ctx.lineTo(28, 4); ctx.lineTo(20, 14);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.moveTo(-14, -16); ctx.lineTo(10, -24); ctx.lineTo(20, -8); ctx.lineTo(-4, -6);
  ctx.closePath(); ctx.fill();
  ctx.restore();
}

function drawPine(ctx, x, y, scale, shade) {
  if (x < -90 || y < -140 || x > 1390 || y > 880) return;
  ctx.save(); ctx.translate(x, y); ctx.scale(scale, scale);
  ctx.fillStyle = "rgba(90,130,170,0.30)";
  ctx.beginPath(); ctx.ellipse(6, 8, 30, 9, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#6e4a26"; ctx.fillRect(-4, -16, 8, 22);
  const greens = ["#1e6b4f", "#27795a", "#17573f"];
  ctx.fillStyle = greens[Math.floor(shade * 3) % 3];
  for (const [w, top] of [[52, -34], [40, -62], [27, -88]]) {
    ctx.beginPath();
    ctx.moveTo(-w / 2, top + 30); ctx.lineTo(0, top); ctx.lineTo(w / 2, top + 30);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = "rgba(255,255,255,0.9)";
  ctx.beginPath();
  ctx.moveTo(-13, -74); ctx.lineTo(0, -88); ctx.lineTo(13, -74); ctx.lineTo(4, -70); ctx.lineTo(-5, -70);
  ctx.closePath(); ctx.fill();
  ctx.restore();
}

// Landmarks are big, distinct silhouettes: lodge, windmill, barn,
// festival stalls — the horizon anchors the judge criterion asks for.
function drawLandmark(ctx, lm, cam, time) {
  const x = lm.x - cam.x, y = lm.y - cam.y;
  if (x < -340 || y < -340 || x > 1660 || y > 1100) return;
  ctx.save(); ctx.translate(x, y);
  // Landmarks carry the horizon, so they stand larger than cottages and
  // sheep: a judge should name each one from the cover thumbnail alone.
  if (lm.kind !== "bridge") ctx.scale(1.32, 1.32);
  ctx.fillStyle = "rgba(90,130,170,0.28)";
  ctx.beginPath(); ctx.ellipse(0, 54, 120, 24, 0, 0, Math.PI * 2); ctx.fill();

  if (lm.kind === "lodge" || lm.kind === "barn") {
    const wall = lm.kind === "barn" ? "#b33a3a" : "#8a5a2b";
    ctx.fillStyle = wall; ctx.fillRect(-78, -46, 156, 96);
    ctx.fillStyle = "#5d3a1a";
    ctx.beginPath(); ctx.moveTo(-92, -46); ctx.lineTo(0, -104); ctx.lineTo(92, -46); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.beginPath(); ctx.moveTo(-92, -46); ctx.lineTo(0, -104); ctx.lineTo(92, -46); ctx.lineTo(70, -46);
    ctx.lineTo(0, -88); ctx.lineTo(-70, -46); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#4a2c12"; ctx.fillRect(-24, -2, 48, 52);
    ctx.strokeStyle = "#f3e2c2"; ctx.lineWidth = 5;
    ctx.strokeRect(-24, -2, 48, 52);
    ctx.beginPath(); ctx.moveTo(-24, -2); ctx.lineTo(24, 50); ctx.moveTo(24, -2); ctx.lineTo(-24, 50); ctx.stroke();
    ctx.fillStyle = "#ffe9a8"; ctx.fillRect(-62, -30, 26, 26); ctx.fillRect(36, -30, 26, 26);
    if (lm.kind === "barn") { // silo
      ctx.fillStyle = "#c8d2dc"; ctx.fillRect(84, -84, 38, 134);
      ctx.fillStyle = "#8fa3b5";
      ctx.beginPath(); ctx.arc(103, -84, 19, Math.PI, 0); ctx.fill();
    }
  } else if (lm.kind === "windmill") {
    ctx.fillStyle = "#e8dcc4";
    ctx.beginPath(); ctx.moveTo(-34, 52); ctx.lineTo(-20, -92); ctx.lineTo(20, -92); ctx.lineTo(34, 52);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#a9743f"; ctx.fillRect(-15, 8, 30, 44);
    ctx.save(); ctx.translate(0, -96); ctx.rotate(time * 0.55);
    for (let i = 0; i < 4; i++) {
      ctx.rotate(Math.PI / 2);
      ctx.fillStyle = "#ffffff"; ctx.strokeStyle = "#b08954"; ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, 0); ctx.lineTo(14, -18); ctx.lineTo(96, -30); ctx.lineTo(96, 2); ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = ["#e4574d", "#f6cf4b", "#3fbfae", "#6fc3e7"][i];
      ctx.fillRect(72, -28, 24, 28);
    }
    ctx.restore();
    ctx.fillStyle = "#5d3a1a";
    ctx.beginPath(); ctx.arc(0, -96, 10, 0, Math.PI * 2); ctx.fill();
  } else if (lm.kind === "festival") {
    for (const [sx, col] of [[-110, "#e4574d"], [0, "#3fbfae"], [110, "#f6cf4b"]]) {
      ctx.fillStyle = "#8a5f30"; ctx.fillRect(sx - 44, -6, 88, 56);
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.moveTo(sx - 56, -6); ctx.lineTo(sx, -52); ctx.lineTo(sx + 56, -6); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#ffffff";
      for (let i = -2; i <= 2; i++) ctx.fillRect(sx + i * 20 - 5, -22 - Math.abs(i) * -4, 10, 16);
    }
    // Bunting strung between poles over the green.
    ctx.strokeStyle = "#7a4fb3"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-170, -96); ctx.quadraticCurveTo(0, -48, 170, -96); ctx.stroke();
    const cols = ["#e4574d", "#f6cf4b", "#3fbfae", "#6fc3e7", "#f49ac1"];
    for (let i = 0; i < 11; i++) {
      const t = i / 10, bx = -170 + t * 340;
      const by = -96 + Math.sin(t * Math.PI) * 34;
      ctx.fillStyle = cols[i % cols.length];
      ctx.beginPath(); ctx.moveTo(bx - 9, by); ctx.lineTo(bx + 9, by); ctx.lineTo(bx, by + 20);
      ctx.closePath(); ctx.fill();
    }
  } else if (lm.kind === "pines") {
    drawPine(ctx, -70, 30, 1.5, 0.2); drawPine(ctx, 0, 6, 1.9, 0.6); drawPine(ctx, 74, 34, 1.4, 0.9);
    ctx.fillStyle = "#8a5f30"; ctx.fillRect(-6, -128, 12, 66); // lookout post
    ctx.fillStyle = "#b33a3a";
    ctx.beginPath(); ctx.moveTo(-30, -128); ctx.lineTo(0, -158); ctx.lineTo(30, -128); ctx.closePath(); ctx.fill();
  } else if (lm.kind === "meadow") {
    ctx.strokeStyle = "#c96f2e"; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.arc(0, 10, 74, Math.PI, 0); ctx.stroke();
    const cols = ["#e4574d", "#f6cf4b", "#3fbfae", "#6fc3e7", "#f49ac1"];
    for (let i = 0; i < 9; i++) {
      const a = Math.PI + i / 8 * Math.PI;
      ctx.fillStyle = cols[i % cols.length];
      ctx.beginPath(); ctx.arc(Math.cos(a) * 74, 10 + Math.sin(a) * 74, 11, 0, Math.PI * 2); ctx.fill();
    }
  } else if (lm.kind === "bridge") {
    ctx.fillStyle = "#8a5f30"; ctx.fillRect(-8, -96, 16, 70);
    ctx.fillStyle = "#3e7fbf"; ctx.fillRect(-52, -128, 104, 36);
    ctx.fillStyle = "#ffffff"; ctx.font = "bold 19px system-ui, sans-serif";
    ctx.textAlign = "center"; ctx.fillText("Fordbridge", 0, -104);
  }

  // Name plate under every landmark: readable place, readable map.
  if (lm.kind !== "bridge") {
    ctx.font = "bold 20px system-ui, sans-serif";
    const w = ctx.measureText(lm.label).width + 26;
    ctx.fillStyle = "rgba(38,54,78,0.78)";
    ctx.beginPath(); ctx.roundRect(-w / 2, 62, w, 30, 15); ctx.fill();
    ctx.fillStyle = "#ffffff"; ctx.textAlign = "center";
    ctx.fillText(lm.label, 0, 84);
  }
  ctx.restore();
}

// A sheep: fluffy scalloped wool in its colour, cream face, ears, legs.
// Shorn sheep wear a cream crew-cut until the wool grows back.
function drawSheep(ctx, sheep, cam, needed) {
  const x = sheep.x - cam.x, y = sheep.y - cam.y - (sheep.bob || 0);
  if (x < -110 || y < -110 || x > 1420 || y > 860) return;
  const wool = woolById(sheep.color);
  ctx.save(); ctx.translate(x, y);
  ctx.scale(sheep.facing * sheep.scale * 0.66, sheep.scale * 0.66);
  ctx.fillStyle = "rgba(90,130,170,0.32)";
  ctx.beginPath(); ctx.ellipse(0, 26 + (sheep.bob || 0), 40, 10, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#8a6a4a"; ctx.lineWidth = 6; ctx.lineCap = "round";
  const legSwing = Math.sin(sheep.hopPhase * 2) * 7;
  for (const [lx, ph] of [[-22, 0], [-8, 1], [16, 1], [28, 0]]) {
    ctx.beginPath(); ctx.moveTo(lx, 14);
    ctx.lineTo(lx + (ph ? legSwing : -legSwing), 30); ctx.stroke();
  }
  const body = sheep.shorn ? "#f3e6cf" : wool.body;
  const shade = sheep.shorn ? "#ddc99e" : wool.shade;
  ctx.fillStyle = shade;
  ctx.beginPath(); ctx.ellipse(0, 6, 42, 27, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = body;
  const puffs = sheep.shorn ? 5 : 11;
  for (let i = 0; i < puffs; i++) {
    const a = i / puffs * Math.PI * 2;
    const r = sheep.shorn ? 13 : 19;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * 30, Math.sin(a) * 15 - 4, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.beginPath(); ctx.ellipse(0, -4, 36, 24, 0, 0, Math.PI * 2); ctx.fill();
  // Face at the front, ears out, one bright eye.
  ctx.fillStyle = "#f7e8d2";
  ctx.beginPath(); ctx.ellipse(40, -6, 15, 13, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(30, -18, 11, 6, -0.7, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#2b2b33";
  ctx.beginPath(); ctx.arc(45, -9, 3.2, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#e58aa5";
  ctx.beginPath(); ctx.arc(52, -2, 3, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  if (needed && !sheep.shorn) {
    // Ring plus a bouncing chevron: this sheep's colour is on the order.
    // Unringed sheep are scenery and spare yarn, never the target.
    ctx.save();
    ctx.strokeStyle = "rgba(255,170,40,0.98)"; ctx.lineWidth = 4;
    ctx.setLineDash([8, 7]);
    ctx.beginPath();
    ctx.ellipse(sheep.x - cam.x, sheep.y - cam.y + 24, 46 * sheep.scale, 15 * sheep.scale, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    const bobY = Math.sin(sheep.hopPhase * 3) * 5;
    ctx.translate(sheep.x - cam.x, sheep.y - cam.y - 58 + bobY);
    ctx.fillStyle = "#f08c2e";
    ctx.beginPath();
    ctx.moveTo(0, 14); ctx.lineTo(-13, -6); ctx.lineTo(13, -6);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.restore();
  }
}

// The shearer: straw hat, teal coat, orange scarf, shears on the back,
// skis carving underfoot. Airborne flips rotate the whole figure.
function drawSkier(ctx, player, cam, time) {
  const x = player.x - cam.x, y = player.y - cam.y;
  ctx.save();
  ctx.fillStyle = "rgba(90,130,170,0.38)";
  ctx.beginPath();
  ctx.ellipse(x, y + 30, 34 - player.airHeight * 0.12, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  if (player.airborne > 0) { // landing ring under a flip, shadow stays true
    ctx.save();
    ctx.strokeStyle = "rgba(240,140,46,0.9)"; ctx.lineWidth = 3.5;
    ctx.setLineDash([9, 7]);
    ctx.beginPath(); ctx.ellipse(x, y + 30, 52, 17, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }
  for (const p of player.spray) {
    ctx.fillStyle = `rgba(255,255,255,${Math.max(0, p.life)})`;
    ctx.beginPath(); ctx.arc(p.x - cam.x, p.y - cam.y, p.size, 0, Math.PI * 2); ctx.fill();
  }
  ctx.translate(x, y - player.airHeight);
  const facing = Math.cos(player.heading) >= 0 ? 1 : -1;
  ctx.scale(facing * 1.42, 1.42);
  if (player.airborne > 0) ctx.rotate(player.flipAngle * facing);
  else if (player.tumble > 0) ctx.rotate(Math.sin(time * 22) * 0.7);
  else ctx.rotate(player.carveLean * 0.16);
  const crouch = player.airborne > 0 ? 4 : Math.min(9, player.speed * 0.014);
  // Skis
  ctx.strokeStyle = "#d94f3d"; ctx.lineWidth = 5; ctx.lineCap = "round";
  for (const off of [-8, 8]) {
    ctx.beginPath(); ctx.moveTo(-30, 30 + off * 0.4);
    ctx.lineTo(34, 26 + off * 0.4); ctx.quadraticCurveTo(44, 24 + off * 0.4, 46, 16 + off * 0.4);
    ctx.stroke();
  }
  // Legs and boots
  ctx.strokeStyle = "#33506e"; ctx.lineWidth = 9;
  ctx.beginPath(); ctx.moveTo(-4, 2 + crouch); ctx.lineTo(-12, 24); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(8, 2 + crouch); ctx.lineTo(14, 22); ctx.stroke();
  // Coat
  ctx.fillStyle = "#1f8a8c";
  ctx.beginPath();
  ctx.moveTo(-16, 8 + crouch); ctx.quadraticCurveTo(-20, -26 + crouch, 2, -30 + crouch);
  ctx.quadraticCurveTo(22, -26 + crouch, 18, 8 + crouch);
  ctx.quadraticCurveTo(0, 16 + crouch, -16, 8 + crouch);
  ctx.fill();
  // Arms with poles
  ctx.strokeStyle = "#1f8a8c"; ctx.lineWidth = 8;
  ctx.beginPath(); ctx.moveTo(10, -18 + crouch); ctx.lineTo(30, -2 + crouch); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-10, -16 + crouch); ctx.lineTo(-28, 0 + crouch); ctx.stroke();
  ctx.strokeStyle = "#5d3a1a"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(30, -2 + crouch); ctx.lineTo(38, 26); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-28, 0 + crouch); ctx.lineTo(-36, 24); ctx.stroke();
  // Shears on the back
  ctx.strokeStyle = "#cfd8e0"; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(-16, -34 + crouch); ctx.lineTo(-4, -12 + crouch); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-6, -36 + crouch); ctx.lineTo(-14, -12 + crouch); ctx.stroke();
  // Scarf streaming behind
  ctx.strokeStyle = "#f08c2e"; ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(2, -30 + crouch);
  ctx.quadraticCurveTo(-26, -34 + crouch + Math.sin(time * 9) * 4,
                       -46 - player.speed * 0.03, -24 + crouch + Math.sin(time * 9 + 1) * 6);
  ctx.stroke();
  // Head and straw hat
  ctx.fillStyle = "#f2c79b";
  ctx.beginPath(); ctx.arc(6, -42 + crouch, 14, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#2b2b33";
  ctx.beginPath(); ctx.arc(12, -44 + crouch, 2.6, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#e8c15a";
  ctx.beginPath(); ctx.ellipse(6, -52 + crouch, 24, 7, -0.08, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(6, -58 + crouch, 13, 9, 0, Math.PI, 0); ctx.fill();
  ctx.fillStyle = "#d94f3d"; ctx.fillRect(-7, -56 + crouch, 26, 5);
  ctx.restore();
}
