// Game state: XP, ranks, achievements, objectives. Persisted in localStorage only.

const KEY = "jv.save.v2";

export const RANKS = [
  { name: "Cadet", xp: 0 },
  { name: "Pilot", xp: 100 },
  { name: "Navigator", xp: 260 },
  { name: "Commander", xp: 480 },
  { name: "Flight director", xp: 760 },
];

export const SHIPS = ["armor", "cipher", "warden", "cordon"];
export const SHARD_TOTAL = 14;
export const BODY_TOTAL = 12; // dockable bodies in the star system

const XP = {
  dockFleet: 30,
  dock: 20,
  demo: 40,
  ship: 10,
  shard: 5,
  role: 8,
  node: 3,
  cv: 15,
  channel: 10,
  konami: 25,
  achievement: 10,
  complete: 100,
};

export const ACHIEVEMENTS = [
  { id: "first-contact", name: "First contact", desc: "Dock at any planet", icon: "planet", test: s => count(s.visited) >= 1 },
  { id: "cartographer", name: "Cartographer", desc: "Dock at every planet in the system", icon: "compass", test: s => count(s.visited) >= BODY_TOTAL },
  { id: "fleet-review", name: "Fleet review", desc: "Read all four product briefings", icon: "eye", test: s => count(s.ships) >= SHIPS.length },
  { id: "test-pilot", name: "Test pilot", desc: "Launch a live demo", icon: "play", test: s => count(s.demos) >= 1 },
  { id: "full-sweep", name: "Full sweep", desc: "Launch all four live demos", icon: "armor", test: s => count(s.demos) >= SHIPS.length },
  { id: "red-team", name: "Red team", desc: "Launch the CORDON demo", icon: "cordon", test: s => !!s.demos.cordon },
  { id: "shard-hunter", name: "Shard hunter", desc: "Collect 7 data shards", icon: "shard", test: s => s.shards.length >= 7 },
  { id: "constellation", name: "Constellation", desc: "Collect all 14 data shards", icon: "shard", test: s => s.shards.length >= SHARD_TOTAL },
  { id: "debrief", name: "Full debrief", desc: "Open every role in the experience log", icon: "trophy", test: s => count(s.roles) >= 4 },
  { id: "skill-scout", name: "Skill scout", desc: "Inspect 6 skills in the skill tree", icon: "tree", test: s => count(s.nodes) >= 6 },
  { id: "flight-plan", name: "Flight plan filed", desc: "Download a CV", icon: "download", test: s => !!s.cv },
  { id: "open-channel", name: "Open channel", desc: "Copy the email address or open LinkedIn", icon: "mail", test: s => !!s.channel },
  { id: "old-school", name: "Old school", desc: "Enter the Konami code", icon: "bolt", test: s => !!s.konami },
  { id: "mission-complete", name: "Mission complete", desc: "Finish all four objectives", icon: "flag", test: s => !!s.completed },
];

function count(o) { return Object.keys(o).length; }

const defaults = () => ({
  v: 2, xp: 0,
  visited: {}, shards: [], ach: {}, demos: {}, ships: {}, roles: {}, nodes: {},
  cv: false, channel: false, konami: false, completed: false,
  sound: false, quick: false, introSeen: false,
});

function load() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || "null");
    if (raw && raw.v === 2) return Object.assign(defaults(), raw);
  } catch (e) { /* private mode or corrupt: start fresh */ }
  return defaults();
}

const listeners = {};
let state = load();
let saveTimer = 0;

function save() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* ignore */ }
  }, 150);
}

function emit(ev, data) { (listeners[ev] || []).forEach(fn => { try { fn(data); } catch (e) { console.error(e); } }); }

export const Game = {
  get s() { return state; },
  on(ev, fn) { (listeners[ev] = listeners[ev] || []).push(fn); return () => { listeners[ev] = listeners[ev].filter(f => f !== fn); }; },

  rankIndex(xp = state.xp) {
    let idx = 0;
    RANKS.forEach((r, i) => { if (xp >= r.xp) idx = i; });
    return idx;
  },
  rank(xp = state.xp) { return RANKS[this.rankIndex(xp)]; },
  progress() {
    const i = this.rankIndex();
    const cur = RANKS[i], next = RANKS[i + 1];
    if (!next) return { pct: 100, cur, next: null, toNext: 0 };
    return { pct: Math.round(((state.xp - cur.xp) / (next.xp - cur.xp)) * 100), cur, next, toNext: next.xp - state.xp };
  },
  objectives() {
    return {
      demo: count(state.demos) >= 1,
      shards: state.shards.length >= 3,
      record: count(state.roles) >= 1,
      comms: !!state.channel,
    };
  },
  achievementCount() { return count(state.ach); },

  award(amount, label, opts = {}) {
    if (!amount) return;
    const before = this.rankIndex();
    state.xp += amount;
    emit("xp", { amount, label, ...opts });
    const after = this.rankIndex();
    if (after > before) emit("rank", RANKS[after]);
    this._sweep();
    emit("change", state);
    save();
  },

  _sweep() {
    // achievements
    let progressed = true;
    while (progressed) {
      progressed = false;
      for (const a of ACHIEVEMENTS) {
        if (!state.ach[a.id] && a.test(state)) {
          state.ach[a.id] = Date.now();
          const bonus = a.id === "mission-complete" ? XP.complete : XP.achievement;
          const before = this.rankIndex();
          state.xp += bonus;
          emit("achievement", a);
          const after = this.rankIndex();
          if (after > before) emit("rank", RANKS[after]);
          progressed = true;
        }
      }
      // mission complete (objectives)
      if (!state.completed && Object.values(this.objectives()).every(Boolean)) {
        state.completed = true;
        emit("complete", null);
        progressed = true;
      }
    }
  },

  visit(id, isFleet) {
    if (state.visited[id]) return false;
    state.visited[id] = true;
    this.award(isFleet ? XP.dockFleet : XP.dock, "Docked", { id });
    return true;
  },
  launchDemo(id) {
    if (state.demos[id]) return false;
    state.demos[id] = true;
    this.award(XP.demo, "Launched a live demo", { id });
    return true;
  },
  viewShip(id) {
    if (state.ships[id]) return false;
    state.ships[id] = true;
    this.award(XP.ship, "Read a product briefing", { id });
    return true;
  },
  openRole(id) {
    if (state.roles[id]) return false;
    state.roles[id] = true;
    this.award(XP.role, "Opened a role", { id });
    return true;
  },
  inspectNode(id) {
    if (state.nodes[id]) return false;
    state.nodes[id] = true;
    this.award(XP.node, "Inspected a skill", { id });
    return true;
  },
  collectShard(id) {
    if (state.shards.includes(id)) return false;
    state.shards.push(id);
    emit("shard", id);
    this.award(XP.shard, "Data shard", { id, quiet: true });
    return true;
  },
  downloadCv() {
    if (state.cv) return false;
    state.cv = true;
    this.award(XP.cv, "Filed a flight plan");
    return true;
  },
  openChannel() {
    if (state.channel) return false;
    state.channel = true;
    this.award(XP.channel, "Opened a channel");
    return true;
  },
  konami() {
    if (state.konami) return false;
    state.konami = true;
    this.award(XP.konami, "Old school");
    return true;
  },

  set(key, val) { state[key] = val; save(); emit("change", state); },
  reset() {
    state = defaults();
    try { localStorage.removeItem(KEY); } catch (e) { /* ignore */ }
    emit("reset", state);
    emit("change", state);
  },
  recheck() { this._sweep(); emit("change", state); save(); },
};

/* ---------- tiny sound synth (off by default, needs a user gesture) ---------- */
let ctx = null;
function ac() {
  if (!ctx) {
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return null;
    ctx = new C();
  }
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}
function tone(freq, start, dur, type = "sine", gain = 0.06, slideTo) {
  const c = ac(); if (!c) return;
  const o = c.createOscillator(), g = c.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, c.currentTime + start);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, c.currentTime + start + dur);
  g.gain.setValueAtTime(0.0001, c.currentTime + start);
  g.gain.exponentialRampToValueAtTime(gain, c.currentTime + start + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + start + dur);
  o.connect(g).connect(c.destination);
  o.start(c.currentTime + start); o.stop(c.currentTime + start + dur + 0.05);
}
export const Sound = {
  play(name) {
    if (!state.sound) return;
    switch (name) {
      case "ui": tone(620, 0, .07, "triangle", .04); break;
      case "shard": tone(880, 0, .09, "sine", .06); tone(1320, .07, .14, "sine", .05); break;
      case "dock": tone(330, 0, .12, "triangle", .06); tone(495, .1, .12, "triangle", .06); tone(660, .2, .22, "triangle", .06); break;
      case "xp": tone(740, 0, .08, "sine", .04); break;
      case "ach": [523, 659, 784, 1046].forEach((f, i) => tone(f, i * .09, .2, "triangle", .06)); break;
      case "rank": [392, 523, 659, 784, 1046].forEach((f, i) => tone(f, i * .1, .26, "sawtooth", .035)); break;
      case "warp": tone(120, 0, .5, "sawtooth", .045, 900); break;
    }
  },
  enable() { ac(); },
};
