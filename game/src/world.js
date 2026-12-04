// world.js — procedural star map for Starlight Cartographer.
// All names, planets and factions are original inventions for this game.

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const SYSTEM_NAMES = [
  "Velmar Reach", "Kestrel Drift", "Thorne Hollow", "Aurel Gate",
  "Nixie Shallows", "Bastion Verge", "The Ember Choir",
];

const PLANET_NAMES = [
  "Sable", "Ione", "Marlowe", "Tess", "Orryn", "Vex", "Halcyon",
  "Pell", "Rook", "Mirra", "Cade", "Solenne", "Brine", "Ashka",
];

const PALETTES = [
  ["#e8b06a", "#8a5a2a", "#f2d49a"], ["#7ec8e8", "#2a6a8a", "#bfe8f2"],
  ["#c98ae8", "#6a2a8a", "#e2b8f2"], ["#8ae89a", "#2a8a4a", "#b8f2c8"],
  ["#e88a8a", "#8a2a2a", "#f2b8b8"], ["#e8e88a", "#8a7a2a", "#f2f2b8"],
  ["#9aa8e8", "#3a4a8a", "#c8d0f2"],
];

const ANOMALY_NAMES = [
  "Whisper Signal", "Derelict Ark", "Crystal Bloom", "Void Echo",
  "Old Beacon", "Frozen Choir", "Ion Bloom",
];

const FACTIONS = ["Cartographers' Guild", "Free Miners", "The Quiet Choir", "Driftward Collective"];

export function buildWorld(seed) {
  const rand = mulberry32(seed);
  const systems = [];
  let planetIdx = 0;
  for (let s = 0; s < 7; s++) {
    const cx = 400 + (s % 4) * 900 + rand() * 200;
    const cy = 400 + Math.floor(s / 4) * 900 + rand() * 200;
    const starHue = 30 + Math.floor(rand() * 30);
    const planets = [];
    const nPlanets = 2 + Math.floor(rand() * 2);
    for (let p = 0; p < nPlanets; p++) {
      const ang = rand() * Math.PI * 2;
      const dist = 140 + rand() * 220;
      const pal = PALETTES[(planetIdx + p) % PALETTES.length];
      planets.push({
        id: `p${s}-${p}`,
        name: PLANET_NAMES[(planetIdx + p) % PLANET_NAMES.length],
        x: cx + Math.cos(ang) * dist,
        y: cy + Math.sin(ang) * dist,
        r: 22 + rand() * 26,
        palette: pal,
        resource: ["Helium-3", "Ferrite", "Xeno Flora", "Ice Crystals", "Rare Earths"][Math.floor(rand() * 5)],
        amount: 4 + Math.floor(rand() * 9),
        scanned: false,
        visited: false,
        ring: rand() < 0.35,
      });
    }
    planetIdx += nPlanets;
    const anomalies = [];
    for (let a = 0; a < 2; a++) {
      anomalies.push({
        id: `a${s}-${a}`,
        name: ANOMALY_NAMES[Math.floor(rand() * ANOMALY_NAMES.length)],
        x: cx + (rand() - 0.5) * 700,
        y: cy + (rand() - 0.5) * 700,
        r: 12 + rand() * 8,
        scanned: false,
        faction: FACTIONS[Math.floor(rand() * FACTIONS.length)],
      });
    }
    systems.push({
      id: `sys${s}`,
      name: SYSTEM_NAMES[s],
      x: cx, y: cy,
      starR: 46 + rand() * 18,
      starHue,
      planets,
      anomalies,
      charted: false,
    });
  }
  const hazards = [];
  for (let h = 0; h < 9; h++) {
    hazards.push({
      x: 300 + rand() * 3200, y: 300 + rand() * 1500,
      r: 34 + rand() * 40, drift: (rand() - 0.5) * 12,
    });
  }
  return {
    seed,
    width: 4000, height: 2200,
    systems,
    hazards,
    station: { x: 400, y: 400, r: 34, name: "Guild Anchorage" },
    totalPlanets: systems.reduce((n, s) => n + s.planets.length, 0),
    totalAnomalies: systems.reduce((n, s) => n + s.anomalies.length, 0),
  };
}

export function newGameState(world) {
  return {
    ship: { x: 460, y: 460, vx: 0, vy: 0, angle: -Math.PI / 2, thrust: false },
    fuel: 100, cargo: 0, cargoMax: 40, credits: 0,
    scannedPlanets: 0, scannedAnomalies: 0,
    chartedSystems: 0,
    log: [
      "Survey ship Lumen launched from Guild Anchorage.",
      "Objective: chart all 7 systems of the Velmar Expanse.",
      "WASD to thrust, click to set course, E to scan nearby.",
    ],
    target: null,
    status: "playing", // playing | won | rescued
    message: "",
    time: 0,
    muted: false,
  };
}

export function atlasPercent(world, state) {
  const total = world.totalPlanets + world.totalAnomalies;
  const done = state.scannedPlanets + state.scannedAnomalies;
  return Math.round((done / total) * 100);
}

export function addLog(state, text) {
  state.log.unshift(text);
  if (state.log.length > 7) state.log.length = 7;
}
