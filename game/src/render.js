// render.js — all art drawn procedurally on canvas, no image assets.

import { mulberry32 } from "./world.js";

function makeStars(seed, count, w, h) {
  const rand = mulberry32(seed);
  const stars = [];
  for (let i = 0; i < count; i++) {
    stars.push({ x: rand() * w, y: rand() * h, r: 0.5 + rand() * 1.6, tw: rand() * Math.PI * 2 });
  }
  return stars;
}

const LAYERS = [
  makeStars(11, 220, 4000, 2200),
  makeStars(22, 160, 4000, 2200),
  makeStars(33, 90, 4000, 2200),
];

const NEBULAE = [
  { x: 900, y: 500, r: 520, c: "90,60,180" },
  { x: 2600, y: 1500, r: 640, c: "20,110,140" },
  { x: 3300, y: 420, r: 460, c: "170,70,60" },
  { x: 1500, y: 1900, r: 560, c: "40,90,60" },
];

export function drawWorld(ctx, world, state, cam, time) {
  ctx.fillStyle = "#04060f";
  ctx.fillRect(0, 0, 1280, 800);

  // Nebulae (screen-space parallax, faint)
  for (const n of NEBULAE) {
    const sx = n.x - cam.x * 0.15, sy = n.y - cam.y * 0.15;
    const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, n.r);
    g.addColorStop(0, `rgba(${n.c},0.20)`);
    g.addColorStop(1, `rgba(${n.c},0)`);
    ctx.fillStyle = g;
    ctx.fillRect(sx - n.r, sy - n.r, n.r * 2, n.r * 2);
  }

  // Parallax starfield
  LAYERS.forEach((stars, li) => {
    const par = 0.25 + li * 0.25;
    for (const s of stars) {
      const sx = (s.x - cam.x * par) % 4000;
      const sy = (s.y - cam.y * par) % 2200;
      const px = sx < 0 ? sx + 4000 : sx;
      const py = sy < 0 ? sy + 2200 : sy;
      if (px < -4 || px > 1284 || py < -4 || py > 804) continue;
      const a = 0.35 + 0.4 * Math.abs(Math.sin(time * 0.001 + s.tw));
      ctx.globalAlpha = a;
      ctx.fillStyle = li === 2 ? "#cfe0ff" : "#8fa8d8";
      ctx.beginPath(); ctx.arc(px, py, s.r, 0, Math.PI * 2); ctx.fill();
    }
  });
  ctx.globalAlpha = 1;

  const toScreen = (x, y) => [x - cam.x, y - cam.y];

  // Hazards (asteroid fields)
  for (const h of world.hazards) {
    const [sx, sy] = toScreen(h.x + Math.sin(time * 0.0002 + h.r) * h.drift, h.y);
    if (sx < -80 || sx > 1360 || sy < -80 || sy > 880) continue;
    ctx.strokeStyle = "rgba(255,154,126,0.55)";
    ctx.setLineDash([6, 6]);
    ctx.beginPath(); ctx.arc(sx, sy, h.r, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = "rgba(255,154,126,0.16)";
    ctx.beginPath(); ctx.arc(sx, sy, h.r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#ff9a7e";
    ctx.font = "11px sans-serif"; ctx.textAlign = "center";
    ctx.fillText("ASTEROID FIELD", sx, sy - h.r - 6);
  }

  // Systems: star, orbit rings, planets, anomalies
  for (const sys of world.systems) {
    const [sx, sy] = toScreen(sys.x, sys.y);
    if (sx < -600 || sx > 1900 || sy < -600 || sy > 1400) continue;
    // system boundary
    ctx.strokeStyle = sys.charted ? "rgba(182,255,126,0.35)" : "rgba(126,224,255,0.18)";
    ctx.beginPath(); ctx.arc(sx, sy, 380, 0, Math.PI * 2); ctx.stroke();
    // star glow
    const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, sys.starR * 3);
    g.addColorStop(0, `hsla(${sys.starHue},100%,70%,0.55)`);
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(sx, sy, sys.starR * 3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = `hsl(${sys.starHue},100%,72%)`;
    ctx.beginPath(); ctx.arc(sx, sy, sys.starR, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#dfe8ff";
    ctx.font = "bold 14px sans-serif"; ctx.textAlign = "center";
    ctx.fillText(sys.name, sx, sy - sys.starR - 12);
    if (sys.charted) {
      ctx.fillStyle = "#b6ff7e";
      ctx.font = "11px sans-serif";
      ctx.fillText("CHARTED", sx, sy - sys.starR - 28);
    }

    for (const p of sys.planets) {
      const [px, py] = toScreen(p.x, p.y);
      if (px < -120 || px > 1400 || py < -120 || py > 920) continue;
      ctx.strokeStyle = "rgba(160,190,255,0.25)";
      ctx.beginPath(); ctx.arc(sx, sy, Math.hypot(p.x - sys.x, p.y - sys.y), 0, Math.PI * 2); ctx.stroke();
      if (p.ring) {
        ctx.strokeStyle = p.palette[2];
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.ellipse(px, py, p.r * 1.7, p.r * 0.5, -0.4, 0, Math.PI * 2); ctx.stroke();
        ctx.lineWidth = 1;
      }
      const pg = ctx.createRadialGradient(px - p.r * 0.3, py - p.r * 0.3, p.r * 0.1, px, py, p.r);
      pg.addColorStop(0, p.palette[2]);
      pg.addColorStop(0.6, p.palette[0]);
      pg.addColorStop(1, p.palette[1]);
      ctx.fillStyle = pg;
      ctx.beginPath(); ctx.arc(px, py, p.r, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = p.scanned ? "#b6ff7e" : "#ffd76a";
      ctx.lineWidth = p.scanned ? 2 : 1;
      ctx.beginPath(); ctx.arc(px, py, p.r + 4, 0, Math.PI * 2); ctx.stroke();
      ctx.lineWidth = 1;
      ctx.fillStyle = "#ffffff";
      ctx.font = "12px sans-serif";
      const labelX = Math.max(60, Math.min(1220, px));
      ctx.fillText(p.name + (p.scanned ? " ✓" : ""), labelX, py - p.r - 10);
      ctx.fillStyle = "#9db8e8";
      ctx.font = "11px sans-serif";
      ctx.fillText(p.resource, labelX, py + p.r + 16);
    }

    for (const a of sys.anomalies) {
      const [ax, ay] = toScreen(a.x, a.y);
      if (ax < -60 || ax > 1340 || ay < -60 || ay > 860) continue;
      const pulse = 0.5 + 0.5 * Math.sin(time * 0.004 + a.x);
      ctx.strokeStyle = a.scanned ? "rgba(182,255,126,0.9)" : `rgba(126,224,255,${0.5 + pulse * 0.5})`;
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(ax, ay, a.r + pulse * 6, 0, Math.PI * 2); ctx.stroke();
      ctx.lineWidth = 1;
      ctx.fillStyle = "#7ee0ff";
      ctx.beginPath();
      ctx.moveTo(ax, ay - a.r); ctx.lineTo(ax + a.r * 0.6, ay); ctx.lineTo(ax, ay + a.r); ctx.lineTo(ax - a.r * 0.6, ay);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#7ee0ff";
      ctx.font = "11px sans-serif";
      const aLabelX = Math.max(60, Math.min(1220, ax));
      ctx.fillText(a.scanned ? a.name + " ✓" : "??? ANOMALY", aLabelX, ay - a.r - 10);
    }
  }

  // Guild station
  const [stx, sty] = toScreen(world.station.x, world.station.y);
  ctx.fillStyle = "#b6ff7e";
  ctx.strokeStyle = "#2a8a4a";
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(stx, sty, world.station.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.lineWidth = 1;
  ctx.fillStyle = "#04060f";
  ctx.font = "bold 11px sans-serif";
  ctx.fillText("GUILD", stx, sty + 4);
  ctx.fillStyle = "#b6ff7e";
  ctx.font = "12px sans-serif";
  ctx.fillText("Guild Anchorage — refuel here", stx, sty - world.station.r - 10);

  // Course line to target
  if (state.target) {
    const [tx, ty] = toScreen(state.target.x, state.target.y);
    const [hx, hy] = toScreen(state.ship.x, state.ship.y);
    ctx.strokeStyle = "rgba(255,215,106,0.7)";
    ctx.setLineDash([8, 6]);
    ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(tx, ty); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = "#ffd76a";
    ctx.beginPath(); ctx.arc(tx, ty, 6, 0, Math.PI * 2); ctx.fill();
  }

  // Ship
  const [shx, shy] = toScreen(state.ship.x, state.ship.y);
  ctx.save();
  ctx.translate(shx, shy);
  ctx.rotate(state.ship.angle + Math.PI / 2);
  if (state.ship.thrust) {
    const fl = 14 + Math.random() * 10;
    ctx.fillStyle = "#ff9a3a";
    ctx.beginPath(); ctx.moveTo(-6, 12); ctx.lineTo(0, 12 + fl); ctx.lineTo(6, 12); ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = "#e8eefc";
  ctx.beginPath(); ctx.moveTo(0, -16); ctx.lineTo(10, 10); ctx.lineTo(0, 5); ctx.lineTo(-10, 10); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#3a7bff";
  ctx.beginPath(); ctx.arc(0, -4, 4, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  ctx.fillStyle = "#ffffff";
  ctx.font = "12px sans-serif";
  ctx.fillText("SS LUMEN", shx, shy + 28);

  // Minimap (bottom-right)
  const mw = 220, mh = 122, mx = 1280 - mw - 12, my = 800 - mh - 46;
  ctx.fillStyle = "rgba(8,16,38,0.85)";
  ctx.strokeStyle = "#2c4a7a";
  ctx.fillRect(mx, my, mw, mh);
  ctx.strokeRect(mx, my, mw, mh);
  const kx = mw / world.width, ky = mh / world.height;
  for (const sys of world.systems) {
    ctx.fillStyle = sys.charted ? "#b6ff7e" : "#ffd76a";
    ctx.beginPath(); ctx.arc(mx + sys.x * kx, my + sys.y * ky, 3.5, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = "#ffffff";
  ctx.beginPath(); ctx.arc(mx + state.ship.x * kx, my + state.ship.y * ky, 3, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#9db8e8";
  ctx.font = "10px sans-serif"; ctx.textAlign = "left";
  ctx.fillText("SECTOR MAP — VELMAR EXPANSE", mx + 6, my + 12);
}
