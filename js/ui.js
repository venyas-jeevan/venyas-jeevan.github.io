// Page behaviour: HUD, toasts, warp effects, product selector, demo viewer,
// skill tree, command palette, achievements, quick view, easter eggs.
import { Game, Sound, ACHIEVEMENTS, SHIPS, SHARD_TOTAL } from "./state.js";

export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
export const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const isMac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ease = t => 1 - Math.pow(1 - t, 3);

const DEMOS = {
  armor: { name: "ARMOR", url: "https://venyas-jeevan.github.io/armor-demo/", glyph: "#i-armor", color: "var(--armor)" },
  cipher: { name: "CIPHER", url: "https://venyas-jeevan.github.io/cipher-demo/", glyph: "#i-cipher", color: "var(--cipher)" },
  warden: { name: "WARDEN", url: "https://venyas-jeevan.github.io/warden-demo/", glyph: "#i-warden", color: "var(--warden)" },
  cordon: { name: "CORDON", url: "https://venyas-jeevan.github.io/cordon-demo/", glyph: "#i-cordon", color: "var(--cordon)" },
};

/* ================= sky + hyperspace arrival ================= */
export function initSky() {
  const c = $("#sky"); if (!c) return;
  const g = c.getContext("2d");
  let w = 0, h = 0, dpr = 1, stars = [], start = 0, playing = false;

  function build() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = innerWidth; h = innerHeight;
    c.width = Math.round(w * dpr); c.height = Math.round(h * dpr);
    const n = clamp(Math.round(w * h / 6200), 80, 280);
    stars = Array.from({ length: n }, () => {
      const a = Math.random() * 6.283, d = Math.sqrt(Math.random()) * Math.hypot(w, h) * 0.55;
      return { a, d, r: 0.4 + Math.random() * 1.3, o: 0.25 + Math.random() * 0.65, tint: Math.random() };
    });
  }
  function paint(k) {
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h);
    const cx = w / 2, cy = h * 0.42;
    for (const s of stars) {
      const x = cx + Math.cos(s.a) * s.d, y = cy + Math.sin(s.a) * s.d;
      g.fillStyle = s.tint > .94 ? `rgba(255,190,77,${s.o})` : s.tint > .88 ? `rgba(130,170,255,${s.o})` : `rgba(225,235,255,${s.o})`;
      if (k > 0.02) {
        const len = k * s.d * 0.55;
        g.strokeStyle = g.fillStyle; g.lineWidth = s.r;
        g.beginPath(); g.moveTo(x - Math.cos(s.a) * len, y - Math.sin(s.a) * len); g.lineTo(x, y); g.stroke();
      } else { g.beginPath(); g.arc(x, y, s.r, 0, 7); g.fill(); }
    }
  }
  function frame(now) {
    if (!start) start = now;
    const t = clamp((now - start) / 1500, 0, 1);
    paint(Math.pow(1 - ease(t), 2));
    if (t < 1) requestAnimationFrame(frame); else playing = false;
  }
  build();
  let seen = false;
  try { seen = sessionStorage.getItem("jv.warp") === "1"; sessionStorage.setItem("jv.warp", "1"); } catch (e) { /* ignore */ }
  if (reduced || seen || Game.s.quick) paint(0);
  else { playing = true; requestAnimationFrame(frame); }
  let rt = 0;
  addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(() => { build(); if (!playing) paint(0); }, 150); });
}

/* ================= warp transition ================= */
export function warp(cb) {
  if (reduced || Game.s.quick) { cb(false); return; }
  const c = $("#warp"); const g = c.getContext("2d");
  const dpr = Math.min(window.devicePixelRatio || 1, 2), w = innerWidth, h = innerHeight;
  c.width = Math.round(w * dpr); c.height = Math.round(h * dpr);
  c.style.opacity = "1";
  const rays = Array.from({ length: 140 }, () => ({ a: Math.random() * 6.283, s: 0.4 + Math.random() * 0.9, o: 0.3 + Math.random() * 0.7 }));
  const DUR = 640, JUMP = 260; let t0 = 0, fired = false;
  Sound.play("warp");
  (function f(now) {
    if (!t0) t0 = now;
    const t = now - t0, p = clamp(t / DUR, 0, 1), i = Math.sin(Math.PI * p);
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h);
    g.fillStyle = `rgba(6,9,20,${i * 0.78})`; g.fillRect(0, 0, w, h);
    const cx = w / 2, cy = h / 2, max = Math.hypot(w, h) / 2;
    rays.forEach(r => {
      const d0 = max * 0.06 + i * max * 0.15 * r.s, d1 = d0 + i * max * 0.95 * r.s;
      g.strokeStyle = `rgba(210,225,255,${r.o * i})`; g.lineWidth = 1 + r.s * 1.4;
      g.beginPath(); g.moveTo(cx + Math.cos(r.a) * d0, cy + Math.sin(r.a) * d0); g.lineTo(cx + Math.cos(r.a) * d1, cy + Math.sin(r.a) * d1); g.stroke();
    });
    if (!fired && t >= JUMP) { fired = true; cb(true); }
    if (p < 1) requestAnimationFrame(f); else { c.style.opacity = "0"; g.clearRect(0, 0, w, h); }
  })(performance.now());
}

/* ================= toasts ================= */
export function toast({ text, sub, xp, kind }) {
  const box = $("#toasts"); if (!box) return;
  const el = document.createElement("div");
  el.className = "toast" + (kind ? " " + kind : "");
  const lead = kind === "ach" || kind === "rank"
    ? `<span class="medal"><svg class="i" aria-hidden="true"><use href="#i-${kind === "rank" ? "rocket" : "trophy"}"/></svg></span>`
    : (xp ? `<span class="xp">+${xp} XP</span>` : `<span class="medal"><svg class="i" aria-hidden="true"><use href="#i-check"/></svg></span>`);
  el.innerHTML = `${lead}<p>${text}${sub ? `<small>${sub}</small>` : ""}</p>`;
  box.appendChild(el);
  while (box.children.length > 4) box.firstChild.remove();
  setTimeout(() => { el.classList.add("out"); setTimeout(() => el.remove(), 320); }, kind === "ach" || kind === "rank" ? 4600 : 2600);
}

/* ================= HUD + progress rendering ================= */
function fmtNext(p) {
  return p.next ? `Next rank: ${p.next.name} at ${p.next.xp} XP (${p.toNext} to go)` : "Top rank reached. Thanks for exploring.";
}
function renderMedals() {
  const box = $("#medals"); if (!box) return;
  box.innerHTML = ACHIEVEMENTS.map(a => `
    <div class="medal" data-id="${a.id}" data-got="${!!Game.s.ach[a.id]}">
      <span class="m"><svg class="i" aria-hidden="true"><use href="#i-${a.icon}"/></svg></span>
      <span><b>${a.name}</b><small>${a.desc}</small></span>
    </div>`).join("");
}
export function renderAll() {
  const s = Game.s, p = Game.progress(), r = Game.rank();
  const set = (id, v) => { const e = document.getElementById(id); if (e) e.textContent = v; };
  set("rank-name", r.name); set("rank-xp", s.xp + " XP"); set("ring-n", Game.rankIndex() + 1);
  const ring = $("#ring-fg"); if (ring) ring.style.strokeDashoffset = String(81.68 * (1 - p.pct / 100));
  set("m-rank", r.name); set("m-xp", s.xp + " XP"); set("m-next", fmtNext(p));
  const mf = $("#m-fill"); if (mf) mf.style.width = p.pct + "%";
  const mb = $("#m-bar"); if (mb) mb.setAttribute("aria-valuenow", String(p.pct));
  set("d-rank", r.name); set("d-xp", s.xp + " XP"); set("d-next", fmtNext(p));
  const df = $("#d-fill"); if (df) df.style.width = p.pct + "%";
  set("d-count", `${Game.achievementCount()} of ${ACHIEVEMENTS.length}`);
  const ob = Game.objectives();
  $$(".obj").forEach(b => { b.dataset.done = String(!!ob[b.dataset.obj]); });
  set("shard-progress", Math.min(s.shards.length, 3) + "/3");
  $$(".medal[data-id]").forEach(m => { m.dataset.got = String(!!s.ach[m.dataset.id]); });
  $$("#quick-jump a").forEach(a => { a.dataset.visited = String(!!s.visited[a.dataset.body]); });
  const done = Object.values(ob).filter(Boolean).length;
  set("flight-summary", `You are a ${r.name} with ${s.xp} XP, ${done} of 4 objectives done and ${Game.achievementCount()} of ${ACHIEVEMENTS.length} achievements.` + (done < 4 ? " Fly the star system or open a demo to keep going." : " Mission complete. Thanks for looking around."));
}

/* ================= navigation helpers ================= */
const BODY_TARGET = { service: "#experience", armor: "#fleet", cipher: "#fleet", warden: "#fleet", cordon: "#fleet", vera: "#quest-vera", labh: "#quest-labh", orbit: "#quest-orbit", roam: "#quest-roam", skills: "#skills", credentials: "#credentials", contact: "#contact" };

export function ping(el) { if (!el) return; el.classList.add("ping", "flash"); setTimeout(() => el.classList.remove("ping", "flash"), 1800); }

export function goTo(sel, { instant = false } = {}) {
  const el = $(sel); if (!el) return;
  el.scrollIntoView({ behavior: instant || reduced ? "auto" : "smooth", block: "start" });
}

export function dockedAt(body, Fleet) {
  Game.visit(body.id, body.kind === "fleet");
  const sel = BODY_TARGET[body.id];
  warp(instant => {
    if (SHIPS.includes(body.id)) Fleet.select(body.id, { user: true });
    goTo(sel, { instant });
    if (sel.startsWith("#quest")) ping($(sel));
    if (body.id === "service") ping($("#experience .roles"));
  });
}

/* ================= product selector (fleet) ================= */
export function initFleet() {
  const tabs = $$(".ship-tab"), panels = $$(".ship");
  let current = "armor";
  function select(id, { user = true, focus = false } = {}) {
    if (!SHIPS.includes(id)) return;
    current = id;
    tabs.forEach(t => { const on = t.dataset.ship === id; t.setAttribute("aria-selected", String(on)); t.tabIndex = on ? 0 : -1; if (on && focus) t.focus(); });
    panels.forEach(p => { p.hidden = p.dataset.ship !== id; });
    if (user) {
      Game.viewShip(id); Sound.play("ui");
      try { history.replaceState(null, "", "#" + id); } catch (e) { /* ignore */ }
    }
  }
  tabs.forEach(t => {
    t.addEventListener("click", () => select(t.dataset.ship));
    t.addEventListener("keydown", e => {
      const i = SHIPS.indexOf(current); let n = -1;
      if (e.key === "ArrowDown" || e.key === "ArrowRight") n = (i + 1) % SHIPS.length;
      else if (e.key === "ArrowUp" || e.key === "ArrowLeft") n = (i + SHIPS.length - 1) % SHIPS.length;
      else if (e.key === "Home") n = 0; else if (e.key === "End") n = SHIPS.length - 1;
      if (n >= 0) { e.preventDefault(); select(SHIPS[n], { focus: true }); }
    });
  });
  select("armor", { user: false });
  // reading the selected briefing counts once the section has been in view for a moment
  const stage = $("#fleet .stage");
  if (stage && "IntersectionObserver" in window) {
    let timer = 0;
    new IntersectionObserver(es => {
      clearTimeout(timer);
      if (es[0].isIntersecting) timer = setTimeout(() => Game.viewShip(current), 1400);
    }, { threshold: 0.35 }).observe(stage);
  }
  return { select, get current() { return current; } };
}

/* ================= live demo viewer ================= */
export function initDemo() {
  const dlg = $("#dlg-demo"); if (!dlg) return { open() {} };
  const frame = $("#demo-frame"), loading = $("#demo-loading"), stage = $("#demo-stage");
  const shell = $(".demo-shell", dlg);
  const loadText = loading.querySelector("span:last-child");
  let slow = 0;
  function open(id) {
    const d = DEMOS[id]; if (!d) return;
    shell.style.setProperty("--accent", d.color);
    $("#demo-title").textContent = d.name + " live demo";
    $("#demo-glyph").setAttribute("href", d.glyph);
    $("#demo-newtab").href = d.url;
    stage.dataset.w = "desktop";
    $$(".seg button", dlg).forEach(b => b.setAttribute("aria-pressed", String(b.dataset.w === "desktop")));
    loading.classList.remove("done");
    loadText.textContent = "Loading the live demo";
    frame.src = d.url;
    if (!dlg.open) dlg.showModal();
    Game.launchDemo(id); Sound.play("ui");
    clearTimeout(slow);
    slow = setTimeout(() => { loadText.textContent = "Still loading. You can also open it in a new tab."; }, 8000);
  }
  frame.addEventListener("load", () => { if (frame.getAttribute("src") && frame.getAttribute("src") !== "about:blank") { loading.classList.add("done"); clearTimeout(slow); } });
  const close = () => { if (dlg.open) dlg.close(); };
  dlg.addEventListener("close", () => { frame.setAttribute("src", "about:blank"); clearTimeout(slow); });
  $("#demo-close").addEventListener("click", close);
  $$(".seg button", dlg).forEach(b => b.addEventListener("click", () => {
    stage.dataset.w = b.dataset.w;
    $$(".seg button", dlg).forEach(x => x.setAttribute("aria-pressed", String(x === b)));
  }));
  $$("[data-demo]").forEach(b => b.addEventListener("click", () => open(b.dataset.demo)));
  $$("[data-newtab]").forEach(a => a.addEventListener("click", () => { const id = a.dataset.newtab; if (DEMOS[id]) Game.launchDemo(id); }));
  return { open };
}

/* ================= experience log ================= */
export function initExperience() {
  $$(".role").forEach(det => {
    $("summary", det).addEventListener("click", () => setTimeout(() => { if (det.open) Game.openRole(det.dataset.role); }, 0));
  });
}

/* ================= skill tree ================= */
export function initSkills() {
  const tree = $("#tree"); if (!tree) return;
  const nodes = $$(".node", tree), detail = $("#skill-detail");
  nodes.forEach(n => {
    const items = (n.dataset.ev || "").split("|").filter(Boolean);
    const pips = document.createElement("span"); pips.className = "pips"; pips.setAttribute("aria-hidden", "true");
    for (let i = 0; i < 3; i++) { const p = document.createElement("i"); if (i < items.length) p.className = "on"; pips.appendChild(p); }
    n.appendChild(pips);
    n.setAttribute("aria-label", `${n.dataset.skill}, used in ${items.length} place${items.length === 1 ? "" : "s"}`);
    n.addEventListener("click", () => {
      nodes.forEach(x => x.setAttribute("aria-pressed", String(x === n)));
      const branch = n.closest(".branch");
      detail.style.setProperty("--b", branch ? getComputedStyle(branch).getPropertyValue("--b").trim() : "var(--xp)");
      detail.innerHTML = `<h3>${n.dataset.skill}</h3><p class="hint" style="margin-top:.25rem">Used in ${items.length} place${items.length === 1 ? "" : "s"}</p><ul>${items.map(i => `<li>${i}</li>`).join("")}</ul>`;
      Game.inspectNode(n.dataset.skill); Sound.play("ui");
    });
  });
  if (reduced || Game.s.quick || !("IntersectionObserver" in window)) { nodes.forEach(n => n.classList.add("unlocked")); return; }
  tree.dataset.armed = "true";
  const io = new IntersectionObserver(es => {
    if (!es[0].isIntersecting) return; io.disconnect();
    nodes.forEach((n, i) => setTimeout(() => n.classList.add("unlocked"), i * 55));
  }, { threshold: 0.12 });
  io.observe(tree);
}

/* ================= hero counters ================= */
export function initCounters() {
  const box = $(".facts"); if (!box || reduced) return;
  const els = $$("[data-count]", box);
  els.forEach(e => { e.textContent = "0" + (e.dataset.suffix || ""); });
  const run = () => {
    const t0 = performance.now(), D = 1300;
    (function f(now) {
      const p = clamp((now - t0) / D, 0, 1), k = ease(p);
      els.forEach(e => { e.textContent = Math.round(+e.dataset.count * k) + (e.dataset.suffix || ""); });
      if (p < 1) requestAnimationFrame(f);
    })(t0);
  };
  if ("IntersectionObserver" in window) { const io = new IntersectionObserver(es => { if (es[0].isIntersecting) { io.disconnect(); run(); } }, { threshold: 0.4 }); io.observe(box); } else run();
}

/* ================= copy, CV, channels ================= */
export function initActions() {
  $$("[data-copy]").forEach(b => b.addEventListener("click", async () => {
    const v = b.dataset.copy;
    try { await navigator.clipboard.writeText(v); }
    catch (e) { const ta = document.createElement("textarea"); ta.value = v; document.body.appendChild(ta); ta.select(); try { document.execCommand("copy"); } catch (x) { /* ignore */ } ta.remove(); }
    const use = $("use", b), old = use && use.getAttribute("href");
    if (use) { use.setAttribute("href", "#i-check"); setTimeout(() => use.setAttribute("href", old), 1600); }
    toast({ text: "Email address copied", sub: v });
    Game.openChannel(); Sound.play("ui");
  }));
  $$("[data-channel]").forEach(a => a.addEventListener("click", () => Game.openChannel()));
  $$("[data-cv]").forEach(a => a.addEventListener("click", () => Game.downloadCv()));
  $$(".obj").forEach(b => b.addEventListener("click", () => goTo(b.dataset.goto)));
}

/* ================= nav scroll spy ================= */
export function initSpy() {
  const links = $$(".hud-nav a");
  const map = new Map(links.map(a => [a.getAttribute("href").slice(1), a]));
  if (!("IntersectionObserver" in window)) return;
  const io = new IntersectionObserver(es => {
    es.forEach(e => {
      if (!e.isIntersecting) return;
      links.forEach(a => a.removeAttribute("aria-current"));
      const a = map.get(e.target.id); if (a) a.setAttribute("aria-current", "true");
    });
  }, { rootMargin: "-45% 0px -50% 0px" });
  $$("main > section[id]").forEach(el => io.observe(el));
}

/* ================= dialogs: progress, palette, complete ================= */
export function initDialogs(ctx) {
  const prog = $("#dlg-progress"), pal = $("#dlg-palette"), comp = $("#dlg-complete");
  $$("dialog").forEach(d => d.addEventListener("click", e => { if (e.target === d) d.close(); }));
  $$("[data-close]").forEach(b => b.addEventListener("click", () => b.closest("dialog").close()));
  renderMedals();
  const openProg = () => { renderAll(); if (!prog.open) prog.showModal(); };
  $("#btn-progress").addEventListener("click", openProg);
  const p2 = $("#btn-progress-2"); if (p2) p2.addEventListener("click", openProg);
  $("#btn-reset").addEventListener("click", () => { if (confirm("Reset your XP, achievements and collected shards?")) { Game.reset(); renderMedals(); renderAll(); prog.close(); } });

  /* command palette */
  const input = $("#pal-input"), list = $("#pal-list");
  const cmds = [
    { l: "Go to the star system", h: "Game", i: "rocket", run: () => goTo("#hub") },
    { l: "Go to products", h: "Section", i: "armor", run: () => goTo("#fleet") },
    { l: "Go to experience", h: "Section", i: "trophy", run: () => goTo("#experience") },
    { l: "Go to side quests", h: "Section", i: "planet", run: () => goTo("#quests") },
    { l: "Go to skill tree", h: "Section", i: "tree", run: () => goTo("#skills") },
    { l: "Go to credentials", h: "Section", i: "shard", run: () => goTo("#credentials") },
    { l: "Go to contact", h: "Section", i: "mail", run: () => goTo("#contact") },
    ...Object.keys(DEMOS).map(id => ({ l: `Launch the ${DEMOS[id].name} live demo`, h: "Demo", i: id, run: () => ctx.demo.open(id) })),
    ...Object.keys(DEMOS).map(id => ({ l: `Read the ${DEMOS[id].name} briefing`, h: "Product", i: id, run: () => { ctx.fleet.select(id); goTo("#fleet"); } })),
    { l: "Download the international CV", h: "CV", i: "download", run: () => { const a = $('a[href$="CV_International.pdf"][data-cv]'); a && a.click(); } },
    { l: "Download the standard CV", h: "CV", i: "download", run: () => { const a = $('a[href$="Venyas_CV.pdf"][data-cv]'); a && a.click(); } },
    { l: "Copy the email address", h: "Contact", i: "copy", run: () => { const b = $("#copy-mail"); b && b.click(); } },
    { l: "Open LinkedIn", h: "Contact", i: "external", run: () => { const a = $('a[href*="linkedin.com"]'); a && a.click(); } },
    { l: "Open GitHub", h: "Contact", i: "external", run: () => { const a = $('a[href="https://github.com/venyas-jeevan"]'); a && a.click(); } },
    { l: "Show my achievements", h: "Game", i: "trophy", run: openProg },
    { l: "Toggle sound effects", h: "Setting", i: "sound-on", run: () => $("#btn-sound").click() },
    { l: "Toggle quick view", h: "Setting", i: "bolt", run: () => $("#btn-quick").click() },
  ];
  let shown = [], idx = 0;
  function render(q = "") {
    const words = q.toLowerCase().split(/\s+/).filter(Boolean);
    shown = cmds.filter(c => words.every(w => (c.l + " " + c.h).toLowerCase().includes(w)));
    idx = 0;
    list.innerHTML = shown.length ? shown.map((c, n) => `<button class="pal-item" role="option" id="pal-${n}" aria-selected="${n === 0}" data-n="${n}" type="button"><svg class="i" aria-hidden="true"><use href="#i-${c.i}"/></svg><span>${c.l}</span><small>${c.h}</small></button>`).join("") : `<div class="pal-empty">Nothing matches. Try "demo", "cv" or "skills".</div>`;
    input.setAttribute("aria-activedescendant", shown.length ? "pal-0" : "");
  }
  function mark(n) {
    idx = (n + shown.length) % Math.max(1, shown.length);
    $$(".pal-item", list).forEach((b, i) => b.setAttribute("aria-selected", String(i === idx)));
    const cur = document.getElementById("pal-" + idx); if (cur) { cur.scrollIntoView({ block: "nearest" }); input.setAttribute("aria-activedescendant", cur.id); }
  }
  function run(n) { const c = shown[n]; if (!c) return; pal.close(); setTimeout(() => c.run(), 60); }
  input.addEventListener("input", () => render(input.value));
  input.addEventListener("keydown", e => {
    if (e.key === "ArrowDown") { e.preventDefault(); mark(idx + 1); }
    else if (e.key === "ArrowUp") { e.preventDefault(); mark(idx - 1); }
    else if (e.key === "Enter") { e.preventDefault(); run(idx); }
  });
  list.addEventListener("click", e => { const b = e.target.closest(".pal-item"); if (b) run(+b.dataset.n); });
  list.addEventListener("mousemove", e => { const b = e.target.closest(".pal-item"); if (b && +b.dataset.n !== idx) mark(+b.dataset.n); });
  const openPal = () => { if (pal.open) return; input.value = ""; render(); pal.showModal(); input.focus(); Sound.play("ui"); };
  $("#btn-palette").addEventListener("click", openPal);
  addEventListener("keydown", e => {
    const typing = /INPUT|TEXTAREA|SELECT/.test(e.target.tagName || "") || e.target.isContentEditable;
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); if (pal.open) pal.close(); else openPal(); }
    else if (e.key === "/" && !typing && !document.querySelector("dialog[open]")) { e.preventDefault(); openPal(); }
  });
  const hint = $("#kbd-hint"); if (hint) hint.textContent = isMac ? "⌘K" : "Ctrl K";

  /* mission complete */
  Game.on("complete", () => setTimeout(() => { if (!document.querySelector("dialog[open]")) { comp.showModal(); Sound.play("rank"); } }, 1300));
}

/* ================= settings: sound, quick view ================= */
export function initSettings() {
  const sb = $("#btn-sound");
  const paintSound = () => { sb.setAttribute("aria-pressed", String(Game.s.sound)); $("use", sb).setAttribute("href", Game.s.sound ? "#i-sound-on" : "#i-sound-off"); };
  sb.addEventListener("click", () => { Game.set("sound", !Game.s.sound); if (Game.s.sound) { Sound.enable(); Sound.play("ui"); } paintSound(); });
  paintSound();
  const qb = $("#btn-quick"), q2 = $("#btn-quick-2");
  const paintQuick = () => {
    document.documentElement.classList.toggle("quick", !!Game.s.quick);
    qb.setAttribute("aria-pressed", String(!!Game.s.quick));
    if (q2) q2.textContent = Game.s.quick ? "Back to the full experience" : "Prefer a plain view? Switch to quick view";
  };
  const flip = () => { Game.set("quick", !Game.s.quick); paintQuick(); if (!Game.s.quick) $$(".node").forEach(n => n.classList.add("unlocked")); window.scrollTo({ top: 0, behavior: "auto" }); };
  qb.addEventListener("click", flip); if (q2) q2.addEventListener("click", flip);
  paintQuick();
}

/* ================= game event wiring ================= */
export function initGameEvents(hubRef) {
  let shardToastAt = 0;
  Game.on("xp", e => { if (e.quiet || !e.amount) return; toast({ text: e.label, xp: e.amount }); Sound.play("xp"); });
  Game.on("shard", () => {
    const now = performance.now(); if (now - shardToastAt < 700) return; shardToastAt = now;
    toast({ text: "Data shard collected", sub: `${Game.s.shards.length} of ${SHARD_TOTAL}`, xp: 5 });
  });
  Game.on("achievement", a => { toast({ text: a.name, sub: a.desc, kind: "ach" }); Sound.play("ach"); });
  Game.on("rank", r => { toast({ text: "Rank up: " + r.name, sub: "Keep exploring to reach the next rank.", kind: "rank" }); Sound.play("rank"); });
  Game.on("change", renderAll);
  Game.on("reset", () => { renderMedals(); renderAll(); });
  renderAll();
  if (Game.s.xp > 0) setTimeout(() => toast({ text: `Welcome back, ${Game.rank().name}`, sub: `${Game.s.xp} XP and ${Game.achievementCount()} achievements saved in this browser.`, kind: "rank" }), 1800);

  // Konami code
  const seq = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"];
  let pos = 0;
  addEventListener("keydown", e => {
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (k === seq[pos]) {
      pos++;
      if (pos === seq.length) { pos = 0; Game.konami(); toast({ text: "Hyperdrive engaged", sub: "Your ship is faster for 20 seconds.", kind: "rank" }); if (hubRef.current) hubRef.current.hyperdrive(); }
    } else pos = k === seq[0] ? 1 : 0;
  });
}

/* ================= quick links + hash routing ================= */
export function initRouting(Fleet) {
  $$("#quick-jump a").forEach(a => a.addEventListener("click", e => {
    e.preventDefault();
    const id = a.dataset.body;
    Game.visit(id, SHIPS.includes(id));
    warp(instant => {
      if (SHIPS.includes(id)) Fleet.select(id, { user: true });
      goTo(BODY_TARGET[id], { instant });
      if (BODY_TARGET[id].startsWith("#quest")) ping($(BODY_TARGET[id]));
    });
  }));
  function route() {
    const h = location.hash.slice(1);
    if (SHIPS.includes(h)) { Fleet.select(h, { user: true }); setTimeout(() => goTo("#fleet"), 120); }
    else if (h.startsWith("quest-")) { const el = document.getElementById(h); if (el) setTimeout(() => ping(el), 400); }
  }
  addEventListener("hashchange", route);
  if (location.hash) setTimeout(route, 250);
}
