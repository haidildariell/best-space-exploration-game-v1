// main.js — Starlight Cartographer game loop.
// Pilot the survey ship SS Lumen, chart all 7 systems of the Velmar Expanse.

import { buildWorld, newGameState, atlasPercent, addLog } from "./world.js";
import { drawWorld } from "./render.js";
import { createInput, thrustVector } from "./input.js";
import * as sfx from "./audio.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const params = new URLSearchParams(location.search);
const seed = parseInt(params.get("seed") || "20261204", 10) || 20261204;

const world = buildWorld(seed);
let state = newGameState(world);
const input = createInput(canvas);
const cam = { x: 0, y: 0 };

const el = (id) => document.getElementById(id);
const banner = el("banner");

function showBanner(title, sub) {
  banner.innerHTML = title + (sub ? `<small>${sub}</small>` : "");
  banner.style.display = "block";
}
function hideBanner() { banner.style.display = "none"; }

function updateHud() {
  el("hud-fuel").textContent = Math.max(0, Math.floor(state.fuel));
  el("hud-cargo").textContent = `${state.cargo}/${state.cargoMax}`;
  el("hud-credits").textContent = state.credits;
  el("hud-chart").textContent = atlasPercent(world, state) + "%";
  el("hud-coord").textContent = `${Math.floor(state.ship.x)}, ${Math.floor(state.ship.y)}`;
  el("hud-obj").textContent = state.status === "won"
    ? "Atlas complete!"
    : state.status === "rescued"
      ? "Rescued — press R"
      : `Chart all 7 systems (${state.chartedSystems}/7)`;
  const list = el("log-list");
  list.innerHTML = "";
  for (const line of state.log.slice(0, 7)) {
    const li = document.createElement("li");
    li.textContent = line;
    list.appendChild(li);
  }
}

function dist(ax, ay, bx, by) { return Math.hypot(ax - bx, ay - by); }

function nearestScannable() {
  let best = null, bestD = 170;
  for (const sys of world.systems) {
    for (const p of sys.planets) {
      if (p.scanned) continue;
      const d = dist(state.ship.x, state.ship.y, p.x, p.y);
      if (d < bestD) { bestD = d; best = { kind: "planet", obj: p, sys }; }
    }
    for (const a of sys.anomalies) {
      if (a.scanned) continue;
      const d = dist(state.ship.x, state.ship.y, a.x, a.y);
      if (d < bestD) { bestD = d; best = { kind: "anomaly", obj: a, sys }; }
    }
  }
  return best;
}

function doScan() {
  const hit = nearestScannable();
  if (!hit) {
    addLog(state, "Scan: nothing in range. Fly closer to a planet or anomaly.");
    return;
  }
  sfx.sfxScan();
  if (hit.kind === "planet") {
    const p = hit.obj;
    p.scanned = true; p.visited = true;
    state.scannedPlanets++;
    const gain = Math.min(p.amount, state.cargoMax - state.cargo);
    state.cargo += gain;
    state.credits += 15 + p.amount;
    addLog(state, `Scanned ${p.name}: ${p.resource} +${gain} cargo, +${15 + p.amount} cr.`);
    if (!hit.sys.charted && hit.sys.planets.every((q) => q.scanned) && hit.sys.anomalies.every((q) => q.scanned)) {
      hit.sys.charted = true;
      state.chartedSystems++;
      addLog(state, `System ${hit.sys.name} fully charted! (${state.chartedSystems}/7)`);
    }
  } else {
    const a = hit.obj;
    a.scanned = true;
    state.scannedAnomalies++;
    state.credits += 40;
    addLog(state, `Anomaly logged: ${a.name} — ${a.faction} marker, +40 cr.`);
    if (!hit.sys.charted && hit.sys.planets.every((q) => q.scanned) && hit.sys.anomalies.every((q) => q.scanned)) {
      hit.sys.charted = true;
      state.chartedSystems++;
      addLog(state, `System ${hit.sys.name} fully charted! (${state.chartedSystems}/7)`);
    }
  }
  if (atlasPercent(world, state) >= 100 && state.status === "playing") {
    state.status = "won";
    sfx.sfxWin();
    showBanner("ATLAS COMPLETE", "All 7 systems charted — the Guild salutes you, Cartographer. Press R to sail again.");
    addLog(state, "ATLAS COMPLETE — every system charted. Mission accomplished!");
  }
}

function step(dt) {
  state.time += dt;
  if (state.status !== "playing") {
    if (input.restartPressed) { restart(); }
    input.restartPressed = false;
    return;
  }
  const tv = thrustVector(input.keys);
  const ship = state.ship;
  if (tv && state.fuel > 0) {
    ship.vx += tv.x * 220 * dt;
    ship.vy += tv.y * 220 * dt;
    ship.angle = Math.atan2(tv.y, tv.x);
    ship.thrust = true;
    state.fuel = Math.max(0, state.fuel - 6 * dt);
    sfx.startThrust();
  } else {
    ship.thrust = false;
    sfx.stopThrust();
  }
  // Course autopilot: gentle steering toward clicked target
  if (input.click) {
    state.target = { x: input.click.x + cam.x, y: input.click.y + cam.y };
    sfx.sfxClick();
    input.click = null;
  }
  if (state.target) {
    const dx = state.target.x - ship.x, dy = state.target.y - ship.y;
    const d = Math.hypot(dx, dy);
    if (d < 24 || state.fuel <= 0) { state.target = null; }
    else {
      ship.vx += (dx / d) * 140 * dt;
      ship.vy += (dy / d) * 140 * dt;
      ship.angle = Math.atan2(dy, dx);
      state.fuel = Math.max(0, state.fuel - 3 * dt);
    }
  }
  ship.vx *= Math.pow(0.4, dt);
  ship.vy *= Math.pow(0.4, dt);
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  ship.x = Math.max(40, Math.min(world.width - 40, ship.x));
  ship.y = Math.max(40, Math.min(world.height - 40, ship.y));

  // Hazard damage: drifting into an asteroid field costs fuel
  for (const h of world.hazards) {
    if (dist(ship.x, ship.y, h.x, h.y) < h.r) {
      state.fuel = Math.max(0, state.fuel - 12 * dt);
      if (Math.random() < dt * 2) addLog(state, "Hull scraping asteroids — fuel leaking!");
    }
  }
  // Dock at station: refuel + sell cargo
  const sd = dist(ship.x, ship.y, world.station.x, world.station.y);
  if (sd < world.station.r + 40) {
    if (state.fuel < 100) {
      state.fuel = Math.min(100, state.fuel + 40 * dt);
      if (Math.random() < dt) addLog(state, "Docked at Guild Anchorage — refuelling…");
      sfx.sfxDock();
    }
    if (state.cargo > 0) {
      const sale = state.cargo * 3;
      state.credits += sale;
      addLog(state, `Sold ${state.cargo} cargo for ${sale} credits.`);
      state.cargo = 0;
      sfx.sfxPickup();
    }
  }
  // Fuel empty -> rescue
  if (state.fuel <= 0) {
    state.status = "rescued";
    sfx.stopThrust();
    sfx.sfxAlarm();
    showBanner("OUT OF FUEL", "A Guild tug towed SS Lumen home. The survey continues — press R to relaunch.");
    addLog(state, "Out of fuel — rescued by a Guild tug. Press R to relaunch.");
  }
  if (input.scanPressed) { doScan(); input.scanPressed = false; }
  if (input.restartPressed) { restart(); input.restartPressed = false; }
  if (input.mutePressed) { state.muted = !state.muted; sfx.setMuted(state.muted); input.mutePressed = false; }

  // Camera follows ship
  cam.x = Math.max(0, Math.min(world.width - 1280, ship.x - 640));
  cam.y = Math.max(0, Math.min(world.height - 800, ship.y - 400));
  updateHud();
}

function restart() {
  const fresh = newGameState(world);
  for (const sys of world.systems) {
    sys.charted = false;
    for (const p of sys.planets) { p.scanned = false; p.visited = false; }
    for (const a of sys.anomalies) a.scanned = false;
  }
  state = fresh;
  hideBanner();
  updateHud();
}

// ---- Staged deterministic states for screenshots (?shot=...) ----
function stageShot(name) {
  const sys = world.systems;
  const putShipNear = (x, y, angle) => {
    state.ship.x = x; state.ship.y = y;
    state.ship.vx = 40; state.ship.vy = -20;
    state.ship.angle = angle; state.ship.thrust = true;
  };
  if (name === "cover") {
    // Mid-action: ship in orbit near a ringed planet, HUD + log full
    const p = sys[0].planets[0];
    putShipNear(p.x - 190, p.y - 60, 0.3);
    state.target = { x: p.x, y: p.y };
    state.fuel = 78; state.cargo = 12; state.credits = 340;
    p.scanned = true; state.scannedPlanets = 3; state.scannedAnomalies = 2;
    state.log = [
      "Scanned Sable: Helium-3 +6 cargo, +21 cr.",
      "Anomaly logged: Whisper Signal — Driftward Collective marker, +40 cr.",
      "System Velmar Reach 3/5 charted — keep surveying.",
      "Course set for Sable — closing in.",
      "Survey ship Lumen launched from Guild Anchorage.",
    ];
  } else if (name === "scan") {
    // Ship scanning an anomaly, planet nearby
    const a = sys[1].anomalies[0];
    const p = sys[1].planets[0];
    putShipNear(a.x - 120, a.y + 40, -0.5);
    a.scanned = true; state.scannedAnomalies = 5; state.scannedPlanets = 6;
    p.scanned = true;
    state.fuel = 64; state.cargo = 23; state.credits = 610;
    state.log = [
      "Anomaly logged: Void Echo — The Quiet Choir marker, +40 cr.",
      "Scanned Ione: Xeno Flora +8 cargo, +23 cr.",
      "Anomaly logged: Crystal Bloom — Free Miners marker, +40 cr.",
      "System Kestrel Drift 4/5 charted — one more scan.",
      "Course set for the anomaly — sensors hot.",
    ];
  } else if (name === "atlas") {
    // Near-complete atlas: several systems charted, station in view
    for (let i = 0; i < 5; i++) {
      sys[i].charted = true;
      for (const p of sys[i].planets) p.scanned = true;
      for (const a of sys[i].anomalies) a.scanned = true;
    }
    state.chartedSystems = 5;
    state.scannedPlanets = 11; state.scannedAnomalies = 10;
    putShipNear(world.station.x + 260, world.station.y + 120, -2.4);
    state.fuel = 91; state.cargo = 31; state.credits = 1240;
    state.log = [
      "System Bastion Verge fully charted! (5/7)",
      "System Aurel Gate fully charted! (4/7)",
      "Sold 18 cargo for 54 credits.",
      "Docked at Guild Anchorage — refuelling…",
      "Atlas 84% — two systems remain.",
    ];
  } else if (name === "victory") {
    // Atlas complete: everything charted, banner up
    for (const s of sys) {
      s.charted = true;
      for (const p of s.planets) p.scanned = true;
      for (const a of s.anomalies) a.scanned = true;
    }
    state.chartedSystems = 7;
    state.scannedPlanets = world.totalPlanets;
    state.scannedAnomalies = world.totalAnomalies;
    state.status = "won";
    const p = sys[6].planets[0];
    putShipNear(p.x - 160, p.y - 40, 0.2);
    state.fuel = 55; state.cargo = 7; state.credits = 2480;
    state.log = [
      "ATLAS COMPLETE — every system charted. Mission accomplished!",
      "System The Ember Choir fully charted! (7/7)",
      "Anomaly logged: Frozen Choir — Cartographers' Guild marker, +40 cr.",
      "Scanned Ashka: Rare Earths +9 cargo, +24 cr.",
      "The Guild salutes you, Cartographer.",
    ];
    showBanner("ATLAS COMPLETE", "All 7 systems charted — the Guild salutes you, Cartographer. Press R to sail again.");
  }
  // Staged shots frame the ship near screen centre; allow a small
  // negative camera offset so the ship is not pinned to the left edge.
  cam.x = Math.max(-300, Math.min(world.width - 1280, state.ship.x - 640));
  cam.y = Math.max(-200, Math.min(world.height - 800, state.ship.y - 400));
  updateHud();
}

const shot = params.get("shot");
if (shot) stageShot(shot);

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!shot) step(dt);
  else state.time += dt;
  drawWorld(ctx, world, state, cam, now);
  requestAnimationFrame(frame);
}
updateHud();
requestAnimationFrame(frame);
