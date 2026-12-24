// hud-minimap.js — order card, dusk clock, yarn basket, and the minimap
// that mirrors the valley exactly (same landmark registry, same routes).
// One job: heads-up display. World drawing lives in render-world.js.
"use strict";

function roundedPanel(ctx, x, y, w, h, r, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill();
}

function drawOrderCard(ctx, quest, clock) {
  const order = currentOrder(quest);
  const place = landmarkById(order.deliverTo);
  roundedPanel(ctx, 18, 16, 352, 118, 16, "rgba(255,252,244,0.94)");
  ctx.strokeStyle = "rgba(120,90,50,0.35)"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(18, 16, 352, 118, 16); ctx.stroke();
  ctx.fillStyle = "#33415c";
  ctx.font = "bold 21px system-ui, sans-serif"; ctx.textAlign = "left";
  ctx.fillText(order.title, 36, 46);
  ctx.font = "600 15.5px system-ui, sans-serif"; ctx.fillStyle = "#6b7a90";
  ctx.fillText(orderIsComplete(quest)
    ? `Deliver to ${place.label} →`
    : `Shear ringed sheep → ${place.label}`, 36, 70);
  // Needed colours as yarn balls with counts.
  let x = 52;
  for (const [color, count] of Object.entries(order.needs)) {
    const wool = woolById(color);
    const have = Math.min(count, basketCount(quest, color));
    ctx.fillStyle = wool.body;
    ctx.beginPath(); ctx.arc(x, 102, 17, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = wool.shade; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(x, 102, 11, 0.4, 2.4); ctx.stroke();
    ctx.beginPath(); ctx.arc(x, 102, 6, 2.2, 4.6); ctx.stroke();
    ctx.fillStyle = have >= count ? "#2a9687" : "#33415c";
    ctx.font = "bold 19px system-ui, sans-serif";
    ctx.fillText(`${have}/${count}`, x + 22, 109);
    x += 104;
  }
  // Dusk clock bar under the card.
  roundedPanel(ctx, 18, 142, 352, 16, 8, "rgba(38,54,78,0.55)");
  const frac = Math.max(0, clock.left / clock.total);
  const grad = ctx.createLinearGradient(18, 0, 370, 0);
  grad.addColorStop(0, "#f6cf4b"); grad.addColorStop(1, "#e4574d");
  roundedPanel(ctx, 18, 142, 352 * frac, 16, 8, grad);
  ctx.fillStyle = "#ffffff"; ctx.font = "bold 13px system-ui, sans-serif";
  ctx.fillText(`DUSK ${Math.ceil(clock.left)}s`, 28, 155);
  ctx.textAlign = "right";
  ctx.fillText(`SCORE ${quest.score}`, 360, 155);
  ctx.textAlign = "left";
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
  ctx.fillStyle = "rgba(168,216,160,0.6)";
  ctx.beginPath(); ctx.ellipse(x0 + 760 * sx, y0 + 1420 * sy, 520 * sx, 360 * sy, -0.3, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#7fc4e8";
  ctx.fillRect(x0, y0 + (RIVER.y - RIVER.halfWidth) * sy, w, RIVER.halfWidth * 2 * sy);
  ctx.strokeStyle = "#ffffff"; ctx.lineCap = "round";
  for (const route of SKI_ROUTES) {
    ctx.lineWidth = big ? 13 : 6;
    ctx.beginPath();
    route.points.forEach(([px, py], i) =>
      i === 0 ? ctx.moveTo(x0 + px * sx, y0 + py * sy)
              : ctx.lineTo(x0 + px * sx, y0 + py * sy));
    ctx.stroke();
  }
  for (const lm of LANDMARKS) {
    const lx = x0 + lm.x * sx, ly = y0 + lm.y * sy;
    ctx.fillStyle = lm.mapColor;
    ctx.beginPath(); ctx.arc(lx, ly, big ? 13 : 7, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 2.5; ctx.stroke();
    if (big) {
      ctx.fillStyle = "#26364e"; ctx.font = "bold 19px system-ui, sans-serif";
      ctx.textAlign = "center"; ctx.fillText(lm.label, lx, ly - 20);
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
  // Label sits inside the panel so it can never clip off-screen.
  ctx.font = "bold 14px system-ui, sans-serif"; ctx.textAlign = "left";
  const label = big ? "SHEARHAVEN VALLEY — M to close" : "M  MAP";
  const labelW = ctx.measureText(label).width + 20;
  roundedPanel(ctx, x0 + 8, y0 + h - 30, labelW, 22, 11, "rgba(38,54,78,0.78)");
  ctx.fillStyle = "#ffffff";
  ctx.fillText(label, x0 + 18, y0 + h - 15);
}

// Off-screen delivery arrow at the screen edge, pointing the way home.
function drawDeliveryArrow(ctx, player, quest, cam, view) {
  if (!orderIsComplete(quest)) return;
  const target = landmarkById(currentOrder(quest).deliverTo);
  const tx = target.x - cam.x, ty = target.y - cam.y;
  if (tx > 60 && tx < view.w - 60 && ty > 60 && ty < view.h - 60) return;
  const cx = view.w / 2, cy = view.h / 2;
  const angle = Math.atan2(ty - cy, tx - cx);
  const ex = cx + Math.cos(angle) * (view.w / 2 - 64);
  const ey = cy + Math.sin(angle) * (view.h / 2 - 64);
  ctx.save(); ctx.translate(ex, ey); ctx.rotate(angle);
  ctx.fillStyle = "#f08c2e";
  ctx.beginPath();
  ctx.moveTo(26, 0); ctx.lineTo(-14, 16); ctx.lineTo(-6, 0); ctx.lineTo(-14, -16);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 3; ctx.stroke();
  ctx.restore();
}

function drawCenterMessage(ctx, quest) {
  if (quest.messageTimer <= 0 || !quest.message) return;
  ctx.save();
  ctx.font = "bold 34px system-ui, sans-serif"; ctx.textAlign = "center";
  const w = ctx.measureText(quest.message).width + 56;
  roundedPanel(ctx, (1280 - w) / 2, 96, w, 58, 29, "rgba(38,54,78,0.85)");
  ctx.fillStyle = "#ffffff";
  ctx.fillText(quest.message, 640, 135);
  ctx.restore();
}

function drawControlsHint(ctx) {
  ctx.save();
  ctx.font = "600 16px system-ui, sans-serif"; ctx.textAlign = "center";
  const text = "A/D carve · W tuck · S brake · SPACE jump · E shear · click sheep · M map · P pause";
  const w = ctx.measureText(text).width + 40;
  roundedPanel(ctx, (1280 - w) / 2, 720 - 46, w, 34, 17, "rgba(38,54,78,0.62)");
  ctx.fillStyle = "#ffffff";
  ctx.fillText(text, 640, 720 - 24);
  ctx.restore();
}
