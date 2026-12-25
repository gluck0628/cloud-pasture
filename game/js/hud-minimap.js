// hud-minimap.js — order card, dusk clock, yarn basket, and the minimap
// that mirrors the valley exactly (same landmark registry, same routes).
// One job: heads-up display. World drawing lives in render-world.js.
"use strict";

function roundedPanel(ctx, x, y, w, h, r, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill();
}

function drawOrderCard(ctx, quest, clock, player) {
  const order = currentOrder(quest); const place = landmarkById(order.deliverTo); const dist = player
    ? Math.round(Math.hypot(player.x - place.x, player.y - place.y) / 2 / 10) * 10
    : 0;
  // Big-type system proof: readable shrunk to a cover thumbnail.
  roundedPanel(ctx, 18, 16, 396, 156, 18, "rgba(255,252,244,0.95)"); ctx.strokeStyle = "rgba(120,90,50,0.35)"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(18, 16, 396, 156, 18); ctx.stroke(); ctx.fillStyle = "#33415c";
  ctx.font = "900 25px system-ui, sans-serif"; ctx.textAlign = "left"; ctx.fillText(order.title, 38, 50);
  ctx.font = "900 16px system-ui, sans-serif"; ctx.fillStyle = "#b06a1e"; ctx.textAlign = "right";
  ctx.fillText(`ORDER ${Math.min(quest.orderIndex + 1, ORDER_BOOK.length)}/${ORDER_BOOK.length}`, 394, 50);
  ctx.textAlign = "left"; ctx.font = "700 17.5px system-ui, sans-serif"; ctx.fillStyle = "#5a6b82";
  const shortPlace = place.label.replace("Shearhaven ", ""); ctx.fillText(orderIsComplete(quest)
    ? `Deliver to ${shortPlace} · ${dist}m →`
    : `Shear ringed sheep → ${shortPlace} · ${dist}m`, 38, 78);
  // Needed colours as big yarn balls, counts, and a tick when filled.
  let x = 58; for (const [color, count] of Object.entries(order.needs)) { const wool = woolById(color);
    const have = Math.min(count, basketCount(quest, color)); const done = have >= count; ctx.fillStyle = wool.body;
    ctx.beginPath(); ctx.arc(x, 112, 20, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = wool.shade; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(x, 112, 13, 0.4, 2.4); ctx.stroke();
    ctx.beginPath(); ctx.arc(x, 112, 7, 2.2, 4.6); ctx.stroke(); ctx.fillStyle = done ? "#1e8a72" : "#33415c";
    ctx.font = "900 23px system-ui, sans-serif"; ctx.fillText(done ? `${have}/${count} ✓` : `${have}/${count}`, x + 26, 120); x += 118;
  }
  // Basket slots: one per yarn needed, filled in colour order.
  ctx.fillStyle = "#8a6a3a"; ctx.font = "900 14px system-ui, sans-serif"; ctx.fillText("BASKET", 38, 156);
  const slotColors = []; for (const [color, count] of Object.entries(order.needs))
    for (let i = 0; i < count; i++)
      slotColors.push(i < basketCount(quest, color) ? woolById(color) : null); slotColors.forEach((wool, i) => {
    const sx = 132 + i * 38; if (wool) { ctx.fillStyle = wool.body; ctx.beginPath(); ctx.arc(sx, 150, 15, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = wool.shade; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(sx, 150, 9, 0.4, 2.6); ctx.stroke();
    } else { ctx.strokeStyle = "rgba(120,90,50,0.55)"; ctx.lineWidth = 2.5; ctx.setLineDash([5, 4]);
      ctx.beginPath(); ctx.arc(sx, 150, 15, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
    }
  }); const filled = slotColors.filter(Boolean).length;
  ctx.fillStyle = "#33415c"; ctx.font = "900 19px system-ui, sans-serif"; ctx.textAlign = "right";
  ctx.fillText(`${filled}/${slotColors.length}`, 394, 157); ctx.textAlign = "left";
  // Dusk clock bar under the card, sun sliding toward the festival red.
  roundedPanel(ctx, 18, 180, 396, 24, 12, "rgba(38,54,78,0.60)");
  const frac = Math.max(0, clock.left / clock.total); const grad = ctx.createLinearGradient(18, 0, 414, 0);
  grad.addColorStop(0, "#f6cf4b"); grad.addColorStop(0.6, "#f08c2e"); grad.addColorStop(1, "#e4574d");
  if (frac > 0.01) roundedPanel(ctx, 18, 180, Math.max(24, 396 * frac), 24, 12, grad);
  const mm = Math.floor(clock.left / 60); const ss = String(Math.min(59, Math.ceil(clock.left % 60))).padStart(2, "0");
  ctx.fillStyle = "#ffffff"; ctx.font = "900 16.5px system-ui, sans-serif"; ctx.fillText(`☀ DUSK ${mm}:${ss}`, 30, 197);
  ctx.textAlign = "right"; ctx.fillText(`SCORE ${quest.score}`, 402, 197); ctx.textAlign = "left";
}

// Tiny white glyphs inside the big-map dots, one per landmark kind, so
// places are recognisable before their labels are read.
function drawLandmarkIcon(ctx, kind, x, y) {
  ctx.save(); ctx.translate(x, y);
  ctx.strokeStyle = "#ffffff"; ctx.fillStyle = "#ffffff";
  ctx.lineWidth = 2.4; ctx.lineCap = "round";
  if (kind === "windmill") {
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2 + 0.6;
      ctx.beginPath(); ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * 9, Math.sin(a) * 9); ctx.stroke();
    }
  } else if (kind === "lodge" || kind === "barn") {
    ctx.beginPath();
    ctx.moveTo(-8, 1); ctx.lineTo(0, -8); ctx.lineTo(8, 1); ctx.stroke();
    ctx.fillRect(-5, 1, 10, 7);
  } else if (kind === "pines") {
    ctx.beginPath();
    ctx.moveTo(-7, 7); ctx.lineTo(0, -9); ctx.lineTo(7, 7); ctx.closePath(); ctx.fill();
  } else if (kind === "bridge") {
    ctx.beginPath(); ctx.arc(0, 6, 9, Math.PI, 0); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-10, 6); ctx.lineTo(10, 6); ctx.stroke();
  } else if (kind === "festival") {
    ctx.beginPath(); ctx.moveTo(-9, -7); ctx.quadraticCurveTo(0, -1, 9, -7); ctx.stroke();
    for (const fx of [-6, 0, 6]) {
      ctx.beginPath();
      ctx.moveTo(fx - 3, -5 + Math.abs(fx) * -0.2); ctx.lineTo(fx + 3, -5);
      ctx.lineTo(fx, 2); ctx.closePath(); ctx.fill();
    }
  } else { // meadow flower
    for (let i = 0; i < 5; i++) {
      const a = i / 5 * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * 5, Math.sin(a) * 5, 3.4, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();
}

// The minimap is the world registry drawn small: same routes, river,
// landmarks and colours, so map and valley always agree.
function drawMinimap(ctx, player, quest, big) {
  const w = big ? 760 : 252, h = big ? 548 : 196;
  const x0 = big ? (1280 - w) / 2 : 1280 - w - 18;
  const y0 = big ? 58 : 16;
  const sx = w / WORLD.width, sy = h / WORLD.height;
  roundedPanel(ctx, x0 - 8, y0 - 8, w + 16, h + 16, 18, "rgba(38,54,78,0.82)");
  ctx.save();
  ctx.beginPath(); ctx.roundRect(x0, y0, w, h, 12); ctx.clip();
  ctx.fillStyle = "#e8f1f8"; ctx.fillRect(x0, y0, w, h);
  // Terrain first, so the map is the valley in miniature: northern peaks,
  // Rainbow Meadow, Windmill pasture, pine forest, then the river.
  ctx.fillStyle = "rgba(167,190,214,0.75)";
  for (let px = 160; px < WORLD.width; px += 360) {
    const mx = x0 + px * sx, my = y0 + 290 * sy;
    ctx.beginPath();
    ctx.moveTo(mx - 165 * sx, my); ctx.lineTo(mx, my - 245 * sy);
    ctx.lineTo(mx + 165 * sx, my); ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = "rgba(168,216,160,0.65)";
  ctx.beginPath(); ctx.ellipse(x0 + 760 * sx, y0 + 1420 * sy, 520 * sx, 360 * sy, -0.3, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "rgba(196,220,170,0.55)";
  ctx.beginPath(); ctx.ellipse(x0 + 2880 * sx, y0 + 760 * sy, 540 * sx, 360 * sy, 0.25, 0, Math.PI * 2); ctx.fill();
  if (big) { // forest texture on the full map only; the minimap stays clean
    ctx.fillStyle = "rgba(30,107,79,0.30)";
    for (const pine of PINE_FOREST) {
      ctx.beginPath();
      ctx.arc(x0 + pine.x * sx, y0 + pine.y * sy, 2.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.fillStyle = "#7fc4e8";
  ctx.fillRect(x0, y0 + (RIVER.y - RIVER.halfWidth) * sy, w, RIVER.halfWidth * 2 * sy);
  ctx.fillStyle = "#b9854d"; // Fordbridge deck across the river band
  ctx.fillRect(x0 + (RIVER.bridgeX - 74) * sx, y0 + (RIVER.y - RIVER.halfWidth - 34) * sy,
               148 * sx, (RIVER.halfWidth * 2 + 68) * sy);
  ctx.strokeStyle = "#ffffff"; ctx.lineCap = "round";
  for (const route of SKI_ROUTES) {
    ctx.lineWidth = big ? 13 : 6;
    ctx.beginPath();
    route.points.forEach(([px, py], i) =>
      i === 0 ? ctx.moveTo(x0 + px * sx, y0 + py * sy)
              : ctx.lineTo(x0 + px * sx, y0 + py * sy));
    ctx.stroke();
  }
  if (big) { // named routes: choosing a road is choosing a destination
    ctx.font = "bold 15.5px system-ui, sans-serif"; ctx.textAlign = "center";
    const routeLabels = [
      ["Summit Run", 1610, 1010], ["Pine Traverse", 1040, 690],
      ["Windmill Drop", 2400, 405], ["Meadow Link", 1460, 1215],
      ["Bridge Road", 2160, 1870], ["Barn Return", 1780, 2300], ];
    for (const [label, px, py] of routeLabels) {
      const lx = x0 + px * sx, ly = y0 + py * sy;
      const tw = ctx.measureText(label).width + 14;
      roundedPanel(ctx, lx - tw / 2, ly - 12, tw, 21, 10, "rgba(255,252,244,0.88)");
      ctx.fillStyle = "#5a6b82"; ctx.fillText(label, lx, ly + 3);
    }
  }
  // Dashed quest line from skier to delivery landmark, over the routes.
  const questTarget = landmarkById(currentOrder(quest).deliverTo);
  ctx.strokeStyle = "rgba(240,140,46,0.95)";
  ctx.lineWidth = big ? 4 : 2.5;
  ctx.setLineDash([9, 7]);
  ctx.beginPath();
  ctx.moveTo(x0 + player.x * sx, y0 + player.y * sy);
  ctx.lineTo(x0 + questTarget.x * sx, y0 + questTarget.y * sy);
  ctx.stroke();
  ctx.setLineDash([]);
  for (const lm of LANDMARKS) {
    const lx = x0 + lm.x * sx, ly = y0 + lm.y * sy;
    ctx.fillStyle = lm.mapColor;
    ctx.beginPath(); ctx.arc(lx, ly, big ? 13 : 7, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 2.5; ctx.stroke();
    if (big) {
      drawLandmarkIcon(ctx, lm.kind, lx, ly);
      ctx.fillStyle = "#26364e"; ctx.font = "bold 19px system-ui, sans-serif";
      ctx.textAlign = "center";
      // Southern labels sit below their dot, clear of the player arrow.
      const below = lm.kind === "festival" || lm.kind === "barn";
      ctx.fillText(lm.label, lx, below ? ly + 34 : ly - 20);
    }
  }
  // Delivery target pulses so the route choice is always informed.
  const order = currentOrder(quest);
  const target = landmarkById(order.deliverTo);
  const pulse = 12 + Math.sin(performance.now() / 240) * 4;
  ctx.strokeStyle = "#f08c2e"; ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.arc(x0 + target.x * sx, y0 + target.y * sy, (big ? pulse + 8 : pulse), 0, Math.PI * 2);
  ctx.stroke();
  // Player arrow, rotated to heading.
  ctx.save();
  ctx.translate(x0 + player.x * sx, y0 + player.y * sy);
  ctx.rotate(player.heading);
  ctx.fillStyle = "#d94f3d";
  ctx.beginPath();
  const s = big ? 17 : 11;
  ctx.moveTo(s, 0); ctx.lineTo(-s * 0.75, s * 0.62); ctx.lineTo(-s * 0.4, 0); ctx.lineTo(-s * 0.75, -s * 0.62);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 2; ctx.stroke();
  ctx.restore();
  ctx.restore();
  if (big) { // legend strip under the map: four glyphs, no small print
    const ly = y0 + h + 26; roundedPanel(ctx, x0 + 60, ly - 22, w - 120, 38, 19, "rgba(38,54,78,0.85)");
    ctx.font = "bold 16px system-ui, sans-serif"; ctx.textAlign = "left"; let lx = x0 + 92; ctx.strokeStyle = "#f08c2e"; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(lx, ly - 3, 9, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = "#ffffff"; ctx.fillText("Delivery", lx + 16, ly + 3); lx += 128;
    ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 6; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(lx - 14, ly - 3); ctx.lineTo(lx + 14, ly - 3); ctx.stroke();
    ctx.fillText("Ski route", lx + 22, ly + 3); lx += 142; ctx.fillStyle = "#7fc4e8"; ctx.fillRect(lx - 16, ly - 9, 32, 12);
    ctx.fillStyle = "#ffffff"; ctx.fillText("River · Fordbridge", lx + 24, ly + 3); lx += 212; ctx.fillStyle = "#d94f3d";
    ctx.beginPath(); ctx.moveTo(lx + 11, ly - 3); ctx.lineTo(lx - 8, ly + 5); ctx.lineTo(lx - 8, ly - 11);
    ctx.closePath(); ctx.fill(); ctx.fillStyle = "#ffffff"; ctx.fillText("You", lx + 18, ly + 3);
  }
  // Label sits inside the panel so it can never clip off-screen.
  ctx.font = "bold 14px system-ui, sans-serif"; ctx.textAlign = "left";
  const label = big ? "SHEARHAVEN VALLEY — M to close" : "M  MAP";
  const labelW = ctx.measureText(label).width + 20;
  roundedPanel(ctx, x0 + 8, y0 + h - 30, labelW, 22, 11, "rgba(38,54,78,0.78)");
  ctx.fillStyle = "#ffffff";
  ctx.fillText(label, x0 + 18, y0 + h - 15);
}

// Off-screen delivery arrow at the screen edge, always on while the
// target is out of frame: gathering or delivering, the goal has a
// direction and a distance, so navigation is a visible decision.
function drawDeliveryArrow(ctx, player, quest, cam, view) {
  const target = landmarkById(currentOrder(quest).deliverTo);
  const tx = target.x - cam.x, ty = target.y - cam.y;
  if (tx > 60 && tx < view.w - 60 && ty > 60 && ty < view.h - 60) return;
  const cx = view.w / 2, cy = view.h / 2;
  const angle = Math.atan2(ty - cy, tx - cx);
  const ex = cx + Math.cos(angle) * (view.w / 2 - 92);
  const ey = cy + Math.sin(angle) * (view.h / 2 - 78);
  const dist = Math.round(Math.hypot(player.x - target.x, player.y - target.y) / 2 / 10) * 10;
  ctx.save(); ctx.translate(ex, ey);
  ctx.save(); ctx.rotate(angle);
  ctx.fillStyle = orderIsComplete(quest) ? "#f08c2e" : "rgba(240,140,46,0.82)";
  ctx.beginPath();
  ctx.moveTo(28, 0); ctx.lineTo(-15, 17); ctx.lineTo(-6, 0); ctx.lineTo(-15, -17);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 3; ctx.stroke();
  ctx.restore();
  ctx.font = "bold 15px system-ui, sans-serif"; ctx.textAlign = "center";
  const label = `${target.label} ${dist}m`;
  const w = ctx.measureText(label).width + 22;
  const lx = Math.max(-ex + w / 2 + 8, Math.min(view.w - ex - w / 2 - 8, 0));
  const ly = ey > cy ? -34 : 40;
  roundedPanel(ctx, lx - w / 2, ly - 15, w, 26, 13, "rgba(38,54,78,0.82)");
  ctx.fillStyle = "#ffffff";
  ctx.fillText(label, lx, ly + 3);
  ctx.restore();
}

function drawCenterMessage(ctx, quest) {
  if (quest.messageTimer <= 0 || !quest.message) return;
  ctx.save();
  ctx.font = "bold 34px system-ui, sans-serif"; ctx.textAlign = "center";
  const w = ctx.measureText(quest.message).width + 56;
  roundedPanel(ctx, (1280 - w) / 2, 222, w, 58, 29, "rgba(38,54,78,0.85)");
  ctx.fillStyle = "#ffffff";
  ctx.fillText(quest.message, 640, 261);
  ctx.restore();
}

function drawControlsHint(ctx) {
  ctx.save();
  ctx.font = "600 14.5px system-ui, sans-serif"; ctx.textAlign = "center";
  const text = "A/D carve · W tuck · S brake · SPACE jump · E shear · click sheep · M map · P pause";
  const w = ctx.measureText(text).width + 36;
  roundedPanel(ctx, (1280 - w) / 2, 720 - 40, w, 30, 15, "rgba(38,54,78,0.55)");
  ctx.fillStyle = "#ffffff";
  ctx.fillText(text, 640, 720 - 20);
  ctx.restore();
}
