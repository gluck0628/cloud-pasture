// world-map.js — the open snow-pasture world: terrain, landmarks, routes.
// One job: describe WHERE everything is. No player, sheep or HUD logic here.
"use strict";

const WORLD = {
  width: 3400,
  height: 2600,
  name: "Shearhaven Valley",
};

// Landmarks pull the player forward and anchor the minimap. Each has a
// world position, a short label drawn in-world, and a minimap colour.
const LANDMARKS = [
  { id: "summit",   label: "Summit Lodge", x: 1700, y: 240,  kind: "lodge",    mapColor: "#8a5a2b" },
  { id: "pines",    label: "Pinewatch",    x: 520,  y: 760,  kind: "pines",    mapColor: "#1e6b4f" },
  { id: "windmill", label: "Windmill Hill",x: 2880, y: 720,  kind: "windmill", mapColor: "#c96f2e" },
  { id: "meadow",   label: "Rainbow Meadow",x: 760, y: 1420, kind: "meadow",   mapColor: "#e56aa0" },
  { id: "bridge",   label: "Fordbridge",   x: 1980, y: 1500, kind: "bridge",   mapColor: "#3e7fbf" },
  { id: "barn",     label: "Shearhaven Barn",x: 1180,y: 2050, kind: "barn",     mapColor: "#b33a3a" },
  { id: "festival", label: "Festival Green",x: 2380,y: 2220, kind: "festival", mapColor: "#7a4fb3" },
];

// Ski routes are wide groomed ribbons. Riding one is faster and safer;
// leaving it trades speed for shortcuts and stray sheep.
const SKI_ROUTES = [
  { name: "Summit Run",   points: [[1700,300],[1560,760],[1500,1180],[1620,1560],[1900,1900],[2280,2160]] },
  { name: "Pine Traverse",points: [[1700,300],[1100,560],[620,820],[700,1240],[940,1700],[1180,2000]] },
  // Windmill Drop and Meadow Link both funnel onto Fordbridge: the bridge
  // is the fast, dry crossing, while Summit Run fords the river slowly.
  { name: "Windmill Drop",points: [[1700,300],[2320,520],[2840,760],[2620,1240],[1980,1500]] },
  { name: "Meadow Link",  points: [[760,1420],[1180,1360],[1620,1340],[1980,1500]] },
  { name: "Bridge Road",  points: [[1980,1500],[2060,1860],[2320,2160]] },
  { name: "Barn Return",  points: [[1180,2050],[1680,2220],[2380,2220]] },
];

// Wooden signposts stand at the forks where a route choice is made.
// Each board names a real landmark and points the way it lies, so the
// choice reads in a screenshot and helps in play.
const SIGNPOSTS = [
  { x: 2840, y: 1080, boards: [["Windmill Hill", 1], ["Fordbridge", -1]] },
  { x: 2180, y: 1330, boards: [["Fordbridge", -1], ["Windmill Hill", 1]] },
  { x: 1580, y: 1120, boards: [["Summit Lodge", -1], ["Festival Green", 1]] },
  { x: 1010, y: 1640, boards: [["Shearhaven Barn", 1], ["Pinewatch", -1]] },
  { x: 2150, y: 1980, boards: [["Festival Green", 1], ["Shearhaven Barn", -1]] },
];

// The river cuts the valley in two; Fordbridge is the fast crossing,
// wading elsewhere is slow and soaks your skis.
const RIVER = { y: 1520, halfWidth: 46, bridgeX: 1980, bridgeHalfWidth: 90 };

// Jump ramps: hit one at speed (or press Space) to fly, flip, and land
// for style yarn. Positions sit on route bends where speed is highest.
const RAMPS = [
  { x: 1500, y: 1040 }, { x: 700, y: 1120 }, { x: 2620, y: 1120 },
  { x: 1620, y: 1720 }, { x: 940, y: 1820 }, { x: 2160, y: 1740 },
];

// Deterministic decoration so every run (and every screenshot) shows the
// same valley: pines, rocks and snow drifts scattered by a seeded walk.
function seededScatter(count, seed, avoid) {
  const items = [];
  let s = seed >>> 0;
  const next = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  let guard = 0;
  while (items.length < count && guard++ < count * 30) {
    const x = 80 + next() * (WORLD.width - 160);
    const y = 120 + next() * (WORLD.height - 240);
    if (Math.abs(y - RIVER.y) < RIVER.halfWidth + 30) continue;
    if (avoid.some(a => Math.hypot(a.x - x, a.y - y) < a.r)) continue;
    items.push({ x, y, scale: 0.75 + next() * 0.7, shade: next() });
  }
  return items;
}

// Oversized foreground pines near the Windmill Drop fork: dark framing
// silhouettes that give the cover view depth. Pure scenery, no collision,
// drawn in y order with the actors so the skier can pass behind them.
const FOREGROUND_PINES = [
  { x: 2065, y: 800, scale: 2.45, shade: 0.92 },
  { x: 2135, y: 1140, scale: 2.1, shade: 0.85 },
  { x: 3250, y: 1020, scale: 2.35, shade: 0.95 },
  { x: 760, y: 1980, scale: 2.2, shade: 0.9 },
];

const LANDMARK_CLEARINGS = LANDMARKS.map(l => ({ x: l.x, y: l.y, r: 210 }));
const PINE_FOREST = seededScatter(240, 20261224, LANDMARK_CLEARINGS);
const SNOW_ROCKS = seededScatter(90, 987654, LANDMARK_CLEARINGS);
const FLOWER_PATCHES = seededScatter(70, 13579, [])
  .filter(p => p.x < 1250 && p.y > 1050 && p.y < 1800);

// Distance from a point to the nearest groomed route ribbon.
function distanceToNearestRoute(x, y) {
  let best = Infinity;
  for (const route of SKI_ROUTES) {
    const pts = route.points;
    for (let i = 0; i < pts.length - 1; i++) {
      const [ax, ay] = pts[i], [bx, by] = pts[i + 1];
      const dx = bx - ax, dy = by - ay;
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
      const d = Math.hypot(x - (ax + dx * t), y - (ay + dy * t));
      if (d < best) best = d;
    }
  }
  return best;
}

// Cottages cluster round the landmarks: the valley is lived in and
// farmed. Coordinates live here so rendering and sheep behaviour agree
// on where the buildings stand. x, y, wall colour, roof colour.
const COTTAGES = [
  [1470, 330, "#e8dcc4", "#8a5a2b"], [1930, 360, "#f0e2cc", "#b33a3a"],
  [960, 1960, "#e8dcc4", "#b33a3a"], [1410, 1980, "#f3e6cf", "#7a4fb3"],
  [1030, 2190, "#f0e2cc", "#3e7fbf"],
  [2140, 2080, "#e8dcc4", "#e4574d"], [2660, 2060, "#f3e6cf", "#1e6b4f"],
  [2620, 860, "#f0e2cc", "#c96f2e"],
  [330, 900, "#e8dcc4", "#1e6b4f"],
];

// Solid footprints sheep graze around, never through or over: landmark
// buildings and cottages. The meadow arch, bridge and pines stay open.
const BUILDING_FOOTPRINTS = [
  ...LANDMARKS
    .filter(l => ["lodge", "barn", "windmill", "festival"].includes(l.kind))
    .map(l => ({ x: l.x, y: l.y, r: l.kind === "festival" ? 175 : 125 })),
  ...COTTAGES.map(([x, y]) => ({ x, y, r: 80 })),
];

function landmarkById(id) { return LANDMARKS.find(l => l.id === id); }

// Terrain drag: groomed snow is quick, deep powder is slow, river is worst.
function terrainDragAt(x, y) {
  if (Math.abs(y - RIVER.y) < RIVER.halfWidth &&
      Math.abs(x - RIVER.bridgeX) > RIVER.bridgeHalfWidth) return 2.6;
  const d = distanceToNearestRoute(x, y);
  if (d < 70) return 0.55;
  if (d < 150) return 0.95;
  return 1.45;
}
