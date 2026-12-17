// The star system: a small 2D space game that doubles as site navigation.
import { Game, Sound, SHARD_TOTAL } from "./state.js";

const W = 2600, H = 1500;

const BODIES = [
  { id: "service", label: "Experience", sub: "Your campaign log", x: 430, y: 760, r: 62, color: "#dfe7f5", kind: "home", glyph: "trophy" },
  { id: "armor", label: "ARMOR", sub: "Code layer", x: 1180, y: 430, r: 46, color: "#5b9dff", kind: "fleet", glyph: "armor" },
  { id: "cipher", label: "CIPHER", sub: "Perimeter layer", x: 1700, y: 330, r: 44, color: "#36d6bd", kind: "fleet", glyph: "cipher" },
  { id: "warden", label: "WARDEN", sub: "Identity layer", x: 1960, y: 760, r: 48, color: "#9a7cff", kind: "fleet", glyph: "warden" },
  { id: "cordon", label: "CORDON", sub: "AI agent layer", x: 1500, y: 1010, r: 44, color: "#a8e63a", kind: "fleet", glyph: "cordon" },
  { id: "vera", label: "VERA", sub: "Side quest", x: 800, y: 1180, r: 27, color: "#8fa3c7", kind: "quest" },
  { id: "labh", label: "LABH", sub: "Side quest", x: 1010, y: 1320, r: 25, color: "#8fa3c7", kind: "quest" },
  { id: "orbit", label: "ORBIT", sub: "Side quest", x: 1190, y: 1235, r: 25, color: "#8fa3c7", kind: "quest" },
  { id: "roam", label: "ROAM", sub: "Side quest", x: 1345, y: 1345, r: 25, color: "#8fa3c7", kind: "quest" },
  { id: "skills", label: "Skill tree", sub: "Station", x: 880, y: 250, r: 32, color: "#cbd6ee", kind: "station", glyph: "tree" },
  { id: "credentials", label: "Credentials", sub: "Station", x: 2260, y: 520, r: 32, color: "#cbd6ee", kind: "station", glyph: "star" },
  { id: "contact", label: "Contact", sub: "Open a channel", x: 2330, y: 1180, r: 38, color: "#ffbe4d", kind: "station", glyph: "mail" },
];

const SHARDS = [
  [700, 560], [980, 920], [1380, 700], [1560, 560], [1790, 620], [2100, 300], [1250, 1130],
  [830, 1390], [1720, 1190], [2060, 960], [560, 300], [300, 1150], [1120, 150], [2430, 760],
];

const GLYPHS = {
  armor: ["M12 3 4.5 6v5.5c0 4.6 3.1 8.2 7.5 9.5 4.4-1.3 7.5-4.9 7.5-9.5V6L12 3Z", "m8.8 12 2.4 2.4 4.2-4.6"],
  cipher: ["M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Z", "M12 6.8a5.2 5.2 0 1 0 0 10.4 5.2 5.2 0 0 0 0-10.4Z", "M12 12 18.4 5.6"],
  warden: ["M12 4.4a3.6 3.6 0 1 0 0 7.2 3.6 3.6 0 0 0 0-7.2Z", "M5 20c0-3.9 3.1-6.5 7-6.5s7 2.6 7 6.5"],
  cordon: ["M12 3 20 7.5v9L12 21l-8-4.5v-9L12 3Z", "M12 9.4a2.6 2.6 0 1 0 0 5.2 2.6 2.6 0 0 0 0-5.2Z", "M12 9.4V3M14.3 13.3 20 16.5M9.7 13.3 4 16.5"],
  trophy: ["M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4Z", "M17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3"],
  tree: ["M12 2.8a2.2 2.2 0 1 0 0 4.4 2.2 2.2 0 0 0 0-4.4Z", "M5.5 15.8a2.2 2.2 0 1 0 0 4.4 2.2 2.2 0 0 0 0-4.4Z", "M18.5 15.8a2.2 2.2 0 1 0 0 4.4 2.2 2.2 0 0 0 0-4.4Z", "M12 7.2V11M12 11l-6 5M12 11l6 5"],
  star: ["M12 3l2.4 5 5.4.7-4 3.8 1 5.4L12 15.2 7.2 17.9l1-5.4-4-3.8 5.4-.7L12 3Z"],
  mail: ["M5.5 5.5h13a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2v-9a2 2 0 0 1 2-2Z", "m4 7 8 6 8-6"],
};
const PATHS = {};
Object.keys(GLYPHS).forEach(k => { PATHS[k] = GLYPHS[k].map(d => new Path2D(d)); });

const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const rgba = (h, a) => { const c = hex(h); return `rgba(${c[0]},${c[1]},${c[2]},${a})`; };
const mixTo = (h, t, a) => { const c = hex(h); return `rgb(${c.map(v => Math.round(v + (t - v) * a)).join(",")})`; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const norm = a => { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; };

function rng(seed) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }

export function initHub({ onDock, reduced }) {
  const stage = document.getElementById("hub-stage");
  const canvas = document.getElementById("hub-canvas");
  const mini = document.getElementById("hub-map");
  const dockBtn = document.getElementById("dock-btn");
  const intro = document.getElementById("hub-intro");
  const hudShards = document.getElementById("hud-shards");
  const hudSpeed = document.getElementById("hud-speed");
  if (!stage || !canvas) return null;

  const ctx = canvas.getContext("2d");
  const mctx = mini.getContext("2d");

  let vw = 0, vh = 0, dpr = 1, zoom = 1;
  const cam = { x: 0, y: 0 };
  const ship = { x: 250, y: 760, vx: 0, vy: 0, angle: 0 };
  const keys = new Set();
  const touch = { left: false, right: false, thrust: false };
  let auto = null;
  let inRange = null;
  let dockLock = 0;
  let particles = [];
  let shards = [];
  let tiles = [];
  let visible = true, running = false, last = 0, frame = 0, t = 0;
  let thrusting = false, boosting = false;
  let engaged = Game.s.introSeen;
  let hyper = 0; // konami hyperdrive seconds left

  function resetShards() {
    const got = new Set(Game.s.shards);
    shards = SHARDS.map((p, i) => ({ id: "s" + i, x: p[0], y: p[1], ox: p[0], oy: p[1], got: got.has("s" + i) }));
    updateShardHud();
  }
  function updateShardHud() { if (hudShards) hudShards.textContent = Game.s.shards.length + "/" + SHARD_TOTAL; }

  /* ---------- sizing, tiles ---------- */
  function makeTile(seed, n, maxR, size) {
    const c = document.createElement("canvas");
    c.width = Math.round(size * dpr); c.height = Math.round(size * dpr);
    const g = c.getContext("2d"); g.scale(dpr, dpr);
    const r = rng(seed);
    for (let i = 0; i < n; i++) {
      const x = r() * size, y = r() * size, rad = 0.4 + r() * maxR, a = 0.25 + r() * 0.65;
      const tint = r();
      g.fillStyle = tint > .93 ? `rgba(255,190,77,${a})` : tint > .86 ? `rgba(120,170,255,${a})` : `rgba(225,235,255,${a})`;
      g.beginPath(); g.arc(x, y, rad, 0, 7); g.fill();
    }
    return c;
  }
  const TILE = 720;
  function resize() {
    const r = stage.getBoundingClientRect();
    vw = Math.max(200, r.width); vh = Math.max(200, r.height);
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(vw * dpr); canvas.height = Math.round(vh * dpr);
    zoom = clamp(vw / 1250, 0.62, 1.15);
    tiles = [
      { f: 0.12, c: makeTile(11, 90, 1.0, TILE) },
      { f: 0.3, c: makeTile(23, 55, 1.3, TILE) },
      { f: 0.6, c: makeTile(37, 32, 1.8, TILE) },
    ];
    placeCamera(true);
    if (!running) render();
  }

  function placeCamera(snap) {
    const viewW = vw / zoom, viewH = vh / zoom;
    let tx = ship.x - viewW / 2, ty = ship.y - viewH / 2;
    tx = viewW >= W ? (W - viewW) / 2 : clamp(tx, 0, W - viewW);
    ty = viewH >= H ? (H - viewH) / 2 : clamp(ty, 0, H - viewH);
    if (snap) { cam.x = tx; cam.y = ty; } else { cam.x += (tx - cam.x) * 0.1; cam.y += (ty - cam.y) * 0.1; }
  }

  /* ---------- particles ---------- */
  function burst(x, y, color, n, speed) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.283, s = speed * (0.3 + Math.random());
      particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 1, decay: 0.012 + Math.random() * 0.02, size: 1.5 + Math.random() * 2.5, color });
    }
  }
  function flame(dt) {
    const back = ship.angle + Math.PI;
    const n = boosting ? 3 : 1;
    for (let i = 0; i < n; i++) {
      const spread = (Math.random() - 0.5) * 0.5;
      const sp = 1.6 + Math.random() * 1.6;
      particles.push({
        x: ship.x + Math.cos(back) * 14, y: ship.y + Math.sin(back) * 14,
        vx: ship.vx * .4 + Math.cos(back + spread) * sp, vy: ship.vy * .4 + Math.sin(back + spread) * sp,
        life: 1, decay: 0.045 + Math.random() * 0.03, size: 1.6 + Math.random() * 2.2, color: hyper > 0 ? "#a8e63a" : (boosting ? "#ffe29a" : "#ffbe4d"),
      });
    }
  }

  /* ---------- input ---------- */
  function engage() {
    if (engaged) return;
    engaged = true; Game.set("introSeen", true);
    intro && intro.classList.add("gone");
  }
  if (engaged && intro) intro.classList.add("gone");

  const KEYMAP = {
    ArrowLeft: "left", a: "left", A: "left",
    ArrowRight: "right", d: "right", D: "right",
    ArrowUp: "up", w: "up", W: "up",
    ArrowDown: "down", s: "down", S: "down",
    Shift: "boost",
  };
  stage.addEventListener("keydown", e => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const k = KEYMAP[e.key];
    if (k) { keys.add(k); auto = null; engage(); e.preventDefault(); wake(); return; }
    if (e.key === "e" || e.key === "E" || e.key === "Enter" || e.key === " ") {
      e.preventDefault(); engage();
      if (inRange) dockAt(inRange);
    }
  });
  stage.addEventListener("keyup", e => { const k = KEYMAP[e.key]; if (k) keys.delete(k); });
  stage.addEventListener("blur", () => keys.clear());

  const bind = (id, key) => {
    const el = document.getElementById(id); if (!el) return;
    const on = e => { e.preventDefault(); touch[key] = true; auto = null; engage(); stage.focus({ preventScroll: true }); wake(); };
    const off = e => { e && e.preventDefault(); touch[key] = false; };
    el.addEventListener("pointerdown", on); el.addEventListener("pointerup", off);
    el.addEventListener("pointercancel", off); el.addEventListener("pointerleave", off);
  };
  bind("tc-left", "left"); bind("tc-right", "right"); bind("tc-thrust", "thrust");

  function toWorld(cx, cy) {
    const r = canvas.getBoundingClientRect();
    return { x: cam.x + (cx - r.left) / zoom, y: cam.y + (cy - r.top) / zoom };
  }
  function bodyAt(w, pad = 22) {
    let hit = null, best = 1e9;
    BODIES.forEach(b => { const d = Math.hypot(w.x - b.x, w.y - b.y); if (d <= b.r + pad && d < best) { best = d; hit = b; } });
    return hit;
  }
  // Mouse and pen act on press. Touch acts on a tap only, so vertical swipes still scroll the page.
  let tap = null;
  canvas.addEventListener("pointerdown", e => {
    if (e.pointerType === "touch") { tap = { x: e.clientX, y: e.clientY, t: performance.now(), id: e.pointerId }; return; }
    pointerAct(e);
  });
  canvas.addEventListener("pointerup", e => {
    if (e.pointerType !== "touch" || !tap || tap.id !== e.pointerId) return;
    const moved = Math.hypot(e.clientX - tap.x, e.clientY - tap.y), dt = performance.now() - tap.t;
    tap = null;
    if (moved < 12 && dt < 600) pointerAct(e);
  });
  canvas.addEventListener("pointercancel", () => { tap = null; });

  function pointerAct(e) {
    if (e.button && e.button !== 0) return;
    stage.focus({ preventScroll: true });
    engage();
    const w = toWorld(e.clientX, e.clientY);
    const b = bodyAt(w);
    if (reduced) { if (b) { Game.visit(b.id, b.kind === "fleet"); onDock(b); } return; }
    if (b) {
      const ang = Math.atan2(ship.y - b.y, ship.x - b.x);
      auto = { x: b.x + Math.cos(ang) * (b.r + 34), y: b.y + Math.sin(ang) * (b.r + 34), body: b };
    } else {
      auto = { x: clamp(w.x, 40, W - 40), y: clamp(w.y, 40, H - 40), body: null };
    }
    Sound.play("ui"); wake();
  }
  canvas.addEventListener("pointermove", e => {
    if (e.pointerType === "touch") return;
    stage.style.cursor = bodyAt(toWorld(e.clientX, e.clientY)) ? "pointer" : "crosshair";
  });
  dockBtn && dockBtn.addEventListener("click", () => { if (inRange) dockAt(inRange); });

  function dockAt(b) {
    const now = performance.now();
    if (now < dockLock) return;
    dockLock = now + 2200;
    auto = null;
    burst(b.x, b.y, b.color, 34, 3.4);
    Sound.play("dock");
    onDock(b);
  }

  /* ---------- physics ---------- */
  function physics(dt) {
    const up = keys.has("up") || touch.thrust;
    boosting = (keys.has("boost") || hyper > 0) && (up || !!auto);
    const ACC = boosting ? 0.34 : 0.17;
    const MAX = boosting ? (hyper > 0 ? 17 : 12) : 7.2;
    thrusting = false;

    if (auto) {
      const dx = auto.x - ship.x, dy = auto.y - ship.y, dist = Math.hypot(dx, dy);
      const speed = Math.hypot(ship.vx, ship.vy);
      if (auto.body && dist < auto.body.r + 52) { dockAt(auto.body); auto = null; }
      else if (!auto.body && dist < 30 && speed < 1.4) auto = null;
      else {
        const diff = norm(Math.atan2(dy, dx) - ship.angle);
        ship.angle += clamp(diff, -0.1 * dt, 0.1 * dt);
        const brake = speed * speed / (2 * ACC) + 26;
        if (Math.abs(diff) < 0.7 && dist > brake) {
          ship.vx += Math.cos(ship.angle) * ACC * 1.25 * dt; ship.vy += Math.sin(ship.angle) * ACC * 1.25 * dt; thrusting = true;
        } else if (dist <= brake) { const f = Math.pow(0.9, dt); ship.vx *= f; ship.vy *= f; }
      }
    } else {
      if (keys.has("left") || touch.left) ship.angle -= 0.068 * dt;
      if (keys.has("right") || touch.right) ship.angle += 0.068 * dt;
      if (up) { ship.vx += Math.cos(ship.angle) * ACC * dt; ship.vy += Math.sin(ship.angle) * ACC * dt; thrusting = true; }
      if (keys.has("down")) { const f = Math.pow(0.94, dt); ship.vx *= f; ship.vy *= f; }
    }

    const sp = Math.hypot(ship.vx, ship.vy);
    if (sp > MAX) { ship.vx *= MAX / sp; ship.vy *= MAX / sp; }
    const fr = Math.pow(0.988, dt); ship.vx *= fr; ship.vy *= fr;
    ship.x += ship.vx * dt; ship.y += ship.vy * dt;
    if (ship.x < 30) { ship.x = 30; ship.vx = Math.abs(ship.vx) * 0.4; }
    if (ship.x > W - 30) { ship.x = W - 30; ship.vx = -Math.abs(ship.vx) * 0.4; }
    if (ship.y < 30) { ship.y = 30; ship.vy = Math.abs(ship.vy) * 0.4; }
    if (ship.y > H - 30) { ship.y = H - 30; ship.vy = -Math.abs(ship.vy) * 0.4; }
    if (thrusting) flame(dt);
    if (hyper > 0) hyper -= dt / 60;

    // docking range
    let near = null, nd = 1e9;
    BODIES.forEach(b => { const d = Math.hypot(b.x - ship.x, b.y - ship.y); if (d < b.r + 78 && d < nd) { nd = d; near = b; } });
    inRange = near;

    // shards: magnetism and pickup
    shards.forEach(s => {
      if (s.got) return;
      const d = Math.hypot(s.x - ship.x, s.y - ship.y);
      if (d < 130) { s.x += (ship.x - s.x) * 0.07 * dt; s.y += (ship.y - s.y) * 0.07 * dt; }
      if (d < 30) {
        s.got = true;
        burst(s.x, s.y, "#ffbe4d", 16, 2.6);
        Sound.play("shard");
        Game.collectShard(s.id);
        updateShardHud();
      }
    });

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.985; p.vy *= 0.985; p.life -= p.decay * dt;
      if (p.life <= 0) particles.splice(i, 1);
    }
    if (particles.length > 500) particles.splice(0, particles.length - 500);
  }

  /* ---------- drawing ---------- */
  function drawStars() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    tiles.forEach(l => {
      const ox = -((cam.x * l.f * zoom) % TILE), oy = -((cam.y * l.f * zoom) % TILE);
      for (let x = ox - TILE; x < vw; x += TILE) for (let y = oy - TILE; y < vh; y += TILE) {
        if (x + TILE < 0 || y + TILE < 0) continue;
        ctx.drawImage(l.c, x, y, TILE, TILE);
      }
    });
  }
  function drawNebula() {
    [[700, 520, "#9a7cff", 900, .12], [1900, 1100, "#36d6bd", 1000, .09], [1300, 260, "#5b9dff", 800, .1], [2350, 320, "#a8e63a", 650, .05], [500, 1250, "#5b9dff", 700, .07]].forEach(n => {
      const g = ctx.createRadialGradient(n[0], n[1], 0, n[0], n[1], n[3]);
      g.addColorStop(0, rgba(n[2], n[4])); g.addColorStop(1, rgba(n[2], 0));
      ctx.fillStyle = g; ctx.fillRect(n[0] - n[3], n[1] - n[3], n[3] * 2, n[3] * 2);
    });
  }
  function drawGrid() {
    const f = BODIES.filter(b => b.kind === "fleet");
    ctx.save();
    ctx.setLineDash([7, 12]); ctx.lineDashOffset = -t * 0.02; ctx.lineWidth = 1.4;
    ctx.strokeStyle = "rgba(190,205,240,.13)";
    ctx.beginPath(); f.forEach((b, i) => i ? ctx.lineTo(b.x, b.y) : ctx.moveTo(b.x, b.y)); ctx.closePath(); ctx.stroke();
    ctx.restore();
  }
  function seen(x, y, pad) {
    return x > cam.x - pad && x < cam.x + vw / zoom + pad && y > cam.y - pad && y < cam.y + vh / zoom + pad;
  }
  function drawBody(b) {
    if (!seen(b.x, b.y, b.r * 3.2)) return;
    const { x, y, r, color } = b;
    const near = inRange === b;
    const visited = Game.s.visited[b.id];
    let g = ctx.createRadialGradient(x, y, r * 0.5, x, y, r * (near ? 3.2 : 2.5));
    g.addColorStop(0, rgba(color, near ? .42 : .26)); g.addColorStop(1, rgba(color, 0));
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r * 3.2, 0, 7); ctx.fill();

    if (b.kind === "station") {
      // hexagonal station
      ctx.save(); ctx.translate(x, y); ctx.rotate(t * 0.0003);
      ctx.beginPath(); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); } ctx.closePath();
      g = ctx.createLinearGradient(-r, -r, r, r); g.addColorStop(0, mixTo(color, 255, .1)); g.addColorStop(1, mixTo(color, 0, .72));
      ctx.fillStyle = g; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = rgba(color, .95); ctx.stroke();
      ctx.beginPath(); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; ctx.lineTo(Math.cos(a) * r * 1.35, Math.sin(a) * r * 1.35); } ctx.closePath();
      ctx.setLineDash([3, 7]); ctx.lineWidth = 1; ctx.strokeStyle = rgba(color, .45); ctx.stroke(); ctx.setLineDash([]);
      ctx.restore();
    } else {
      g = ctx.createRadialGradient(x - r * .38, y - r * .42, r * .08, x, y, r);
      g.addColorStop(0, mixTo(color, 255, .45)); g.addColorStop(.5, mixTo(color, 0, .45)); g.addColorStop(1, mixTo(color, 0, .8));
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
      ctx.lineWidth = 1.6; ctx.strokeStyle = rgba(color, .9); ctx.stroke();
      if (b.kind === "fleet" || b.kind === "home") {
        ctx.save(); ctx.translate(x, y); ctx.rotate(-0.42);
        ctx.beginPath(); ctx.ellipse(0, 0, r * 1.75, r * .46, 0, 0, 7);
        ctx.lineWidth = 1.5; ctx.strokeStyle = rgba(color, .55); ctx.stroke();
        const a = t * (b.kind === "home" ? .0006 : .0009) + b.x;
        ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(Math.cos(a) * r * 1.75, Math.sin(a) * r * .46, 3.2, 0, 7); ctx.fill();
        ctx.restore();
      } else {
        ctx.save(); ctx.translate(x, y); ctx.setLineDash([2, 6]); ctx.lineWidth = 1; ctx.strokeStyle = rgba(color, .5);
        ctx.beginPath(); ctx.arc(0, 0, r + 11, 0, 7); ctx.stroke(); ctx.restore();
      }
    }
    if (b.glyph) {
      const k = (b.kind === "station" ? r * .62 : r * .78) / 12;
      ctx.save(); ctx.translate(x - 12 * k, y - 12 * k); ctx.scale(k, k);
      ctx.lineWidth = 1.7; ctx.lineCap = "round"; ctx.lineJoin = "round"; ctx.strokeStyle = "rgba(255,255,255,.95)";
      PATHS[b.glyph].forEach(p => ctx.stroke(p)); ctx.restore();
    }
    if (near) {
      ctx.save(); ctx.setLineDash([5, 7]); ctx.lineDashOffset = -t * 0.03; ctx.lineWidth = 2; ctx.strokeStyle = rgba(color, .95);
      ctx.beginPath(); ctx.arc(x, y, r + 26 + Math.sin(t * 0.006) * 4, 0, 7); ctx.stroke(); ctx.restore();
    }
    if (visited) {
      const cx = x + r * .78, cy = y - r * .78;
      ctx.fillStyle = "#ffbe4d"; ctx.beginPath(); ctx.arc(cx, cy, 9, 0, 7); ctx.fill();
      ctx.lineWidth = 2; ctx.strokeStyle = "#1d1403"; ctx.lineCap = "round"; ctx.lineJoin = "round";
      ctx.beginPath(); ctx.moveTo(cx - 4, cy); ctx.lineTo(cx - 1, cy + 3); ctx.lineTo(cx + 4.5, cy - 3); ctx.stroke();
    }
  }
  function drawLabel(b) {
    const sx = (b.x - cam.x) * zoom, sy = (b.y - cam.y) * zoom;
    if (sx < -120 || sx > vw + 120 || sy < -80 || sy > vh + 80) return;
    const near = inRange === b;
    const y = sy + (b.r + (b.kind === "fleet" ? 30 : 24)) * zoom;
    ctx.textAlign = "center";
    ctx.font = (b.kind === "fleet" ? "700 13px" : "600 12.5px") + " Unbounded, sans-serif";
    ctx.fillStyle = near ? "#fff" : "rgba(232,237,247,.9)";
    ctx.fillText(b.label, sx, y);
    ctx.font = "500 11.5px 'Instrument Sans', sans-serif";
    ctx.fillStyle = near ? rgba(b.color, 1) : "rgba(163,176,201,.85)";
    ctx.fillText(b.sub, sx, y + 16);
  }
  function drawShards() {
    shards.forEach((s, i) => {
      if (s.got || !seen(s.x, s.y, 40)) return;
      const bob = Math.sin(t * 0.003 + i) * 4;
      let g = ctx.createRadialGradient(s.x, s.y + bob, 0, s.x, s.y + bob, 26);
      g.addColorStop(0, "rgba(255,190,77,.45)"); g.addColorStop(1, "rgba(255,190,77,0)");
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(s.x, s.y + bob, 26, 0, 7); ctx.fill();
      ctx.save(); ctx.translate(s.x, s.y + bob); ctx.rotate(t * 0.0016 + i);
      ctx.beginPath(); ctx.moveTo(0, -10); ctx.lineTo(7, 0); ctx.lineTo(0, 10); ctx.lineTo(-7, 0); ctx.closePath();
      ctx.fillStyle = "#ffd27a"; ctx.fill(); ctx.lineWidth = 1.2; ctx.strokeStyle = "#fff"; ctx.stroke(); ctx.restore();
    });
  }
  function drawParticles() {
    particles.forEach(p => {
      if (!seen(p.x, p.y, 20)) return;
      ctx.fillStyle = rgba(p.color, Math.max(0, p.life));
      ctx.beginPath(); ctx.arc(p.x, p.y, p.size * Math.max(.3, p.life), 0, 7); ctx.fill();
    });
  }
  function drawGuide() {
    let tgt = null, td = 1e9;
    BODIES.forEach(b => { if (Game.s.visited[b.id]) return; const d = Math.hypot(b.x - ship.x, b.y - ship.y); if (d < td) { td = d; tgt = b; } });
    if (!tgt || td < 260) return;
    const a = Math.atan2(tgt.y - ship.y, tgt.x - ship.x);
    ctx.save(); ctx.translate(ship.x + Math.cos(a) * 62, ship.y + Math.sin(a) * 62); ctx.rotate(a);
    ctx.fillStyle = rgba(tgt.color, .85); ctx.beginPath(); ctx.moveTo(9, 0); ctx.lineTo(-5, -6.5); ctx.lineTo(-2, 0); ctx.lineTo(-5, 6.5); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  function drawShip() {
    ctx.save(); ctx.translate(ship.x, ship.y); ctx.rotate(ship.angle); ctx.scale(1.15, 1.15);
    if (thrusting) {
      const len = (boosting ? 26 : 15) + Math.random() * 6;
      const g = ctx.createLinearGradient(-8, 0, -8 - len, 0);
      g.addColorStop(0, hyper > 0 ? "rgba(168,230,58,.95)" : "rgba(255,226,154,.95)"); g.addColorStop(1, "rgba(255,150,40,0)");
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-7, -4.5); ctx.lineTo(-8 - len, 0); ctx.lineTo(-7, 4.5); ctx.closePath(); ctx.fill();
    }
    ctx.beginPath(); ctx.moveTo(21, 0); ctx.lineTo(-11, -12); ctx.lineTo(-5, 0); ctx.lineTo(-11, 12); ctx.closePath();
    const g2 = ctx.createLinearGradient(-11, -12, 21, 0); g2.addColorStop(0, "#9fb3d9"); g2.addColorStop(1, "#ffffff");
    ctx.fillStyle = g2; ctx.fill(); ctx.lineWidth = 1; ctx.strokeStyle = "rgba(255,190,77,.9)"; ctx.stroke();
    ctx.fillStyle = "#ffbe4d"; ctx.beginPath(); ctx.ellipse(5, 0, 4.2, 2.4, 0, 0, 7); ctx.fill();
    ctx.restore();
  }
  function drawMini() {
    const w = mini.width, h = mini.height, sx = w / W, sy = h / H;
    mctx.clearRect(0, 0, w, h);
    mctx.strokeStyle = "rgba(143,163,199,.25)"; mctx.lineWidth = 1; mctx.strokeRect(.5, .5, w - 1, h - 1);
    BODIES.forEach(b => {
      mctx.fillStyle = Game.s.visited[b.id] ? rgba(b.color, 1) : rgba(b.color, .55);
      mctx.beginPath(); mctx.arc(b.x * sx, b.y * sy, Math.max(3, b.r * sx * 1.1), 0, 7); mctx.fill();
    });
    shards.forEach(s => { if (s.got) return; mctx.fillStyle = "#ffbe4d"; mctx.fillRect(s.x * sx - 1.5, s.y * sy - 1.5, 3, 3); });
    mctx.strokeStyle = "rgba(255,255,255,.5)"; mctx.lineWidth = 1.2;
    mctx.strokeRect(cam.x * sx, cam.y * sy, (vw / zoom) * sx, (vh / zoom) * sy);
    mctx.save(); mctx.translate(ship.x * sx, ship.y * sy); mctx.rotate(ship.angle);
    mctx.fillStyle = "#fff"; mctx.beginPath(); mctx.moveTo(6, 0); mctx.lineTo(-4, -3.5); mctx.lineTo(-4, 3.5); mctx.closePath(); mctx.fill(); mctx.restore();
  }

  function render() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, vw, vh);
    drawStars();
    ctx.setTransform(dpr * zoom, 0, 0, dpr * zoom, -cam.x * dpr * zoom, -cam.y * dpr * zoom);
    drawNebula(); drawGrid();
    BODIES.forEach(drawBody);
    drawShards(); drawParticles(); drawGuide(); drawShip();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    BODIES.forEach(drawLabel);
    drawMini();
    // dock prompt
    if (dockBtn) {
      if (inRange && !reduced) {
        const b = inRange;
        const sx = (b.x - cam.x) * zoom, sy = (b.y - cam.y) * zoom - b.r * zoom - 6;
        dockBtn.hidden = false;
        dockBtn.style.left = clamp(sx, 90, vw - 90) + "px"; dockBtn.style.top = clamp(sy, 60, vh) + "px";
        dockBtn.style.setProperty("--accent", b.color);
        const label = "Dock at " + b.label;
        if (dockBtn.dataset.for !== b.id) { dockBtn.innerHTML = `<span>${label}</span><kbd>E</kbd>`; dockBtn.dataset.for = b.id; }
      } else if (!dockBtn.hidden) { dockBtn.hidden = true; dockBtn.dataset.for = ""; }
    }
  }

  /* ---------- loop ---------- */
  function loop(now) {
    if (!running) return;
    const dt = Math.min(2.5, (now - last) / 16.667 || 1); last = now; t = now;
    physics(dt); placeCamera(false); render();
    if ((frame++ & 7) === 0 && hudSpeed) hudSpeed.textContent = Math.round(Math.hypot(ship.vx, ship.vy) * 18);
    requestAnimationFrame(loop);
  }
  function wake() {
    if (reduced || running || !visible || document.hidden) return;
    running = true; last = performance.now(); requestAnimationFrame(loop);
  }
  function sleep() { running = false; }
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(es => { visible = es[0].isIntersecting; visible ? wake() : sleep(); }, { threshold: 0.05 }).observe(stage);
  }
  document.addEventListener("visibilitychange", () => document.hidden ? sleep() : wake());
  new ResizeObserver(() => { resize(); }).observe(stage);

  Game.on("reset", () => { resetShards(); render(); });
  Game.on("change", () => { updateShardHud(); if (!running) render(); });

  resetShards();
  resize();
  if (!reduced) wake(); else render();

  return {
    bodies: BODIES,
    hyperdrive() { hyper = 20; Sound.play("rank"); },
    flyTo(id) { const b = BODIES.find(x => x.id === id); if (b) { engage(); const a = Math.atan2(ship.y - b.y, ship.x - b.x); auto = { x: b.x + Math.cos(a) * (b.r + 34), y: b.y + Math.sin(a) * (b.r + 34), body: b }; wake(); } },
  };
}

export { BODIES };
