/* ¡Tapa el Bache! — hidden mini-game for the MIROS site.
   Loaded on demand by main.js (see initEasterEgg). Self-contained: builds its own overlay and styles.
   Tap potholes to fill them before the cars drive over them. */
(function () {
  if (window.BacheGame) return;

  const BEST_KEY = "miros-bache-best";
  const LANES = 3;
  const START_LIVES = 3;
  const MAX_OPEN = 6;
  const WORKER_KEY = "miros-bache-worker";
  const ACTION_TIME = 0.14; // seconds per shovel scoop or tamper hit

  // The two playable workers. Both use hand tools: a shovel (pala) and a hand tamper (pisón).
  const LOOKS = {
    mujer: { label: "Trabajadora", skin: "#f0c3a0", hair: "#e2b866", hat: "#f2c4d3", shirt: "#e9a3bb", pants: "#5b7bb0", boots: "#8a6a4a", glove: "#f29ab9" },
    hombre: { label: "Trabajador", skin: "#b97f55", hair: "#2e2620", hat: "#f5c518", hatEdge: "#c99a00", shirt: "#ff8a1f", undershirt: "#6b7280", pants: "#4a4f5a", boots: "#5a4632", glove: "#e0b25a", vest: true },
  };

  const COLORS = {
    sidewalk: "#e9e1d3",
    curb: "#cfc4b1",
    road: "#3d4148",
    line: "rgba(255,255,255,.75)",
    rim: "#80868f",
    hole: "#17191d",
    water: "rgba(96,150,204,.75)",
    patch: "#26292e",
    pink: "#f2c4d3",
    pinkStrong: "#c97097",
    danger: "#ff5a5f",
    tree: "#7f9c6b",
    treeDark: "#5f7a4f",
    cars: ["#f2c4d3", "#c9a876", "#4a5d7a", "#ffffff", "#d9534f", "#5fa8a0", "#f0c419"],
  };

  const CSS = `
  .bg-overlay{position:fixed;inset:0;z-index:1000;background:#283543;font-family:var(--font-body,system-ui,sans-serif);color:#fff;touch-action:none;user-select:none;-webkit-user-select:none}
  .bg-overlay [hidden]{display:none!important}
  .bg-overlay > canvas{position:absolute;inset:0;width:100%;height:100%;display:block;cursor:crosshair}
  .bg-hud{position:absolute;inset:0 0 auto;display:flex;justify-content:space-between;align-items:center;gap:1rem;padding:.75rem 1rem;background:linear-gradient(rgba(26,26,26,.75),transparent);pointer-events:none;font-weight:700}
  .bg-hud .bg-score{font-family:var(--font-display,system-ui);font-size:1.5rem}
  .bg-hud .bg-mult{display:inline-block;margin-left:.5rem;padding:.1rem .5rem;border-radius:99px;background:#f2c4d3;color:#1a1a1a;font-size:.85rem;vertical-align:middle}
  .bg-hud .bg-lives{font-size:1.25rem;letter-spacing:.15em}
  .bg-hud .bg-best{font-size:.85rem;opacity:.8}
  .bg-close{position:absolute;top:.6rem;right:.6rem;z-index:3;width:44px;height:44px;border-radius:50%;border:0;background:rgba(255,255,255,.15);color:#fff;font-size:1.5rem;line-height:1;cursor:pointer}
  .bg-close:hover{background:rgba(255,255,255,.3)}
  .bg-hud{padding-right:4rem}
  .bg-screen{position:absolute;inset:0;z-index:2;display:grid;place-items:center;padding:1.25rem;background:rgba(26,26,26,.55)}
  .bg-screen[hidden]{display:none}
  .bg-card{max-width:440px;width:100%;background:#fff;color:#283543;border-radius:22px;padding:2rem 1.75rem;text-align:center;box-shadow:0 25px 60px rgba(0,0,0,.4)}
  .bg-card h2{font-family:var(--font-display,system-ui);font-weight:400;font-size:2rem;line-height:1.1;margin:.25rem 0 .75rem;color:#283543}
  .bg-card p{margin:0 0 1rem;color:#3d4e66}
  .bg-card .bg-kicker{font-size:.75rem;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:#a04a78;margin:0}
  .bg-card .bg-big{font-family:var(--font-display,system-ui);font-size:3rem;color:#c97097;margin:.25rem 0}
  .bg-card ul{text-align:left;margin:0 0 1.25rem;padding-left:1.2rem;color:#3d4e66;font-size:.95rem}
  .bg-card li{margin:.25rem 0}
  .bg-btn{display:inline-flex;align-items:center;justify-content:center;gap:.4rem;margin:.25rem;padding:.8rem 1.5rem;border-radius:10px;border:2px solid transparent;background:#f2c4d3;color:#1a1a1a;font:600 1rem var(--font-body,system-ui);text-decoration:none;cursor:pointer}
  .bg-btn:hover{background:#eeb3c6}
  .bg-btn.bg-outline{background:transparent;border-color:#3d4e66;color:#324154}
  .bg-btn:focus-visible,.bg-close:focus-visible{outline:3px solid #c97097;outline-offset:2px}
  .bg-pick-label{font-size:.78rem;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:#4a5d7a;margin:0 0 .5rem}
  .bg-pick{display:flex;gap:.75rem;justify-content:center;margin:0 0 1.1rem}
  .bg-pick button{flex:1;max-width:150px;border:3px solid #d8dee8;border-radius:16px;background:#faf7f2;padding:.5rem .5rem .6rem;cursor:pointer;font:700 .95rem var(--font-body,system-ui);color:#324154;transition:border-color .15s,background .15s}
  .bg-pick button:hover{border-color:#e7a6bf}
  .bg-pick button[aria-pressed="true"]{border-color:#c97097;background:#fdf4f7}
  .bg-pick button:focus-visible{outline:3px solid #c97097;outline-offset:2px}
  .bg-pick canvas{display:block;width:96px;height:120px;margin:0 auto .25rem}
  .bg-new{display:inline-block;background:#f5efe2;color:#8f6f40;border-radius:99px;padding:.2rem .7rem;font-weight:700;font-size:.85rem;margin-bottom:.75rem}
  `;

  /* ---------- helpers ---------- */
  const rand = (a, b) => a + Math.random() * (b - a);
  const lerp = (a, b, t) => a + (b - a) * Math.min(1, Math.max(0, t));
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const readBest = () => { try { return Number(localStorage.getItem(BEST_KEY)) || 0; } catch { return 0; } };
  const readWorker = () => { try { const v = localStorage.getItem(WORKER_KEY); return LOOKS[v] ? v : "mujer"; } catch { return "mujer"; } };
  const saveWorker = (v) => { try { localStorage.setItem(WORKER_KEY, v); } catch { /* private mode */ } };
  const saveBest = (v) => { try { localStorage.setItem(BEST_KEY, String(v)); } catch { /* private mode */ } };

  let root, canvas, ctx, hud, screens, lastFocus;
  let W = 0, H = 0, dpr = 1, road = {};
  let state = "intro"; // intro | playing | paused | over
  let raf = 0, lastT = 0;
  let game;
  let trees = [];
  let workerKind = readWorker();

  function newGame() {
    return {
      t: 0, score: 0, fixed: 0, lives: START_LIVES, streak: 0,
      potholes: [], cars: [], particles: [], texts: [],
      nextHole: 0.6, nextCar: 1.2, shake: 0, idSeq: 1,
      worker: { x: laneX(1), y: H * 0.93, target: null, queue: 0, act: 0, tool: "pala", face: 1, walk: null, walkT: 0 },
    };
  }

  /* ---------- DOM ---------- */
  function build() {
    const style = document.createElement("style");
    style.textContent = CSS;
    document.head.appendChild(style);

    root = document.createElement("div");
    root.className = "bg-overlay";
    root.setAttribute("role", "dialog");
    root.setAttribute("aria-modal", "true");
    root.setAttribute("aria-label", "Juego secreto: ¡Tapa el Bache!");
    root.innerHTML = `
      <canvas aria-hidden="true"></canvas>
      <div class="bg-hud" aria-live="off">
        <div><span class="bg-score">0</span><span class="bg-mult" hidden></span></div>
        <div class="bg-lives" aria-label="Vidas"></div>
        <div class="bg-best"></div>
      </div>
      <button class="bg-close" type="button" aria-label="Cerrar juego">×</button>
      <div class="bg-screen" data-screen="intro">
        <div class="bg-card">
          <p class="bg-kicker">🕳️ Encontraste el juego secreto</p>
          <h2>¡Tapa el Bache!</h2>
          <p>Tijuana es de quien la trabaja, la cuida y la hace suya. Hoy te toca a ti.</p>
          <p class="bg-pick-label" id="bg-pick-label">¿Quién tapa los baches hoy?</p>
          <div class="bg-pick" role="group" aria-labelledby="bg-pick-label">
            <button type="button" data-worker="mujer" aria-pressed="true"><canvas aria-hidden="true"></canvas>Trabajadora</button>
            <button type="button" data-worker="hombre" aria-pressed="false"><canvas aria-hidden="true"></canvas>Trabajador</button>
          </div>
          <ul>
            <li>Toca un bache y tu personaje corre a taparlo.</li>
            <li>Toca varias veces: con la pala lo rellena y con el pisón lo compacta.</li>
            <li>Si un carro cae en un bache, pierdes una vida ❤️ y el bache crece.</li>
            <li>Los baches chiquitos dan más puntos. ¡No los dejes crecer!</li>
          </ul>
          <button class="bg-btn" type="button" data-action="start">¡A trabajar! →</button>
        </div>
      </div>
      <div class="bg-screen" data-screen="paused" hidden>
        <div class="bg-card">
          <h2>Pausa</h2>
          <button class="bg-btn" type="button" data-action="resume">Seguir tapando</button>
        </div>
      </div>
      <div class="bg-screen" data-screen="over" hidden>
        <div class="bg-card" aria-live="polite">
          <p class="bg-kicker">Fin del turno</p>
          <div class="bg-big" data-final-score>0</div>
          <div class="bg-new" data-new-best hidden>¡Nuevo récord!</div>
          <p data-final-text></p>
          <button class="bg-btn" type="button" data-action="start">Jugar otra vez</button>
          <button class="bg-btn bg-outline" type="button" data-action="menu">Cambiar personaje</button>
          <a class="bg-btn bg-outline" href="reporta.html">Reporta un bache real</a>
        </div>
      </div>`;
    document.body.appendChild(root);

    canvas = root.querySelector(":scope > canvas");
    ctx = canvas.getContext("2d");
    hud = {
      score: root.querySelector(".bg-score"),
      mult: root.querySelector(".bg-mult"),
      lives: root.querySelector(".bg-lives"),
      best: root.querySelector(".bg-best"),
    };
    screens = {};
    root.querySelectorAll("[data-screen]").forEach((s) => (screens[s.dataset.screen] = s));

    root.querySelector(".bg-close").addEventListener("click", close);
    root.querySelectorAll('[data-action="start"]').forEach((b) => b.addEventListener("click", start));
    root.querySelector('[data-action="resume"]').addEventListener("click", resume);
    root.querySelector('[data-action="menu"]').addEventListener("click", () => { state = "intro"; game = newGame(); updateHud(); showScreen("intro"); });
    root.querySelectorAll("[data-worker]").forEach((b) => b.addEventListener("click", () => {
      workerKind = b.dataset.worker;
      saveWorker(workerKind);
      syncPicker();
    }));
    canvas.addEventListener("pointerdown", onPointer);
    window.addEventListener("resize", resize);
    document.addEventListener("keydown", onKey);
    document.addEventListener("visibilitychange", () => { if (document.hidden && state === "playing") pause(); });
  }

  function syncPicker() {
    const r = Math.min(window.devicePixelRatio || 1, 2);
    root.querySelectorAll("[data-worker]").forEach((b) => {
      const kind = b.dataset.worker;
      b.setAttribute("aria-pressed", String(kind === workerKind));
      const cv = b.querySelector("canvas");
      cv.width = 96 * r;
      cv.height = 120 * r;
      const c2 = cv.getContext("2d");
      c2.setTransform(r, 0, 0, r, 0, 0);
      c2.clearRect(0, 0, 96, 120);
      drawWorker(c2, 42, 114, 94, kind, { face: 1, tool: kind === "mujer" ? "pala" : "pison", phase: -1, walk: null });
    });
  }

  function showScreen(name) {
    Object.entries(screens).forEach(([k, el]) => (el.hidden = k !== name));
    const btn = name && screens[name].querySelector(".bg-btn");
    if (btn) btn.focus();
  }

  function updateHud() {
    hud.score.textContent = game.score;
    const m = multiplier();
    hud.mult.hidden = m < 2;
    hud.mult.textContent = "x" + m;
    hud.lives.textContent = "❤️".repeat(Math.max(0, game.lives)) + "🤍".repeat(Math.max(0, START_LIVES - game.lives));
    hud.best.textContent = "Récord: " + Math.max(readBest(), game.score);
  }

  /* ---------- layout ---------- */
  function resize() {
    if (!root) return;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = root.clientWidth;
    H = root.clientHeight;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const rw = Math.min(W * 0.84, 560);
    road = { x: (W - rw) / 2, w: rw, laneW: rw / LANES };
    trees = [];
    for (let y = 40; y < H; y += 120) {
      trees.push({ side: 0, y: y + rand(-20, 20), r: rand(14, 22) });
      trees.push({ side: 1, y: y + 60 + rand(-20, 20), r: rand(14, 22) });
    }
  }

  const laneX = (lane) => road.x + road.laneW * (lane + 0.5);
  const holeBase = () => road.laneW * 0.19;
  const holeR = (p) => holeBase() * (1 + 0.38 * p.stage);
  const holePos = (p) => ({ x: laneX(p.lane) + p.jit * road.laneW, y: p.ry * H });
  const carSize = () => ({ w: road.laneW * 0.52, h: road.laneW * 0.9 });
  const workerSize = () => road.laneW * 0.5;

  /* ---------- game rules ---------- */
  function multiplier() { return Math.min(5, 1 + Math.floor(game.streak / 5)); }

  function difficulty() { return Math.min(1, game.t / 150); } // 0 → 1 over ~150 s

  function spawnHole() {
    const open = game.potholes.filter((p) => !p.fixed);
    if (open.length >= MAX_OPEN) return;
    for (let tries = 0; tries < 12; tries++) {
      const p = {
        id: game.idSeq++, lane: Math.floor(Math.random() * LANES), jit: rand(-0.12, 0.12),
        ry: rand(0.3, 0.88), stage: 0, grow: 0, progress: 0, fixed: false, fixT: 0,
        water: Math.random() < 0.3, wobble: Array.from({ length: 10 }, () => rand(0.78, 1.12)), pop: 0,
      };
      const a = holePos(p);
      const clear = game.potholes.every((q) => {
        const b = holePos(q);
        return Math.hypot(a.x - b.x, a.y - b.y) > holeBase() * 4.2;
      });
      if (clear && !carArrivesSoon(p, 1.6)) { game.potholes.push(p); return; }
    }
  }

  // True when a car is on top of the spot or will reach it within `secs`: no pothole may open there,
  // so every hit is one the player could have prevented.
  function carArrivesSoon(p, secs) {
    const { h } = carSize();
    const { y } = holePos(p);
    const r = holeR(p);
    return game.cars.some((c) => {
      if (c.lane !== p.lane) return false;
      const front = c.ry * H + h / 2, back = c.ry * H - h / 2;
      if (back <= y + r && front >= y - r) return true;
      return front < y && (y - front) / (c.speed * H) < secs;
    });
  }

  function spawnCar() {
    const lane = Math.floor(Math.random() * LANES);
    const { h } = carSize();
    // keep a gap from the last car in this lane
    const tooClose = game.cars.some((c) => c.lane === lane && c.ry * H < h * 1.6);
    if (tooClose) return;
    const crossTime = lerp(3.4, 1.7, difficulty()) * rand(0.9, 1.15); // seconds to cross the screen
    game.cars.push({ lane, ry: -h / H, speed: 1 / crossTime, v: 1 / crossTime, color: pick(COLORS.cars), hits: new Set(), shake: 0, honked: false });
  }

  function needFor(p) { return p.stage + 2; } // taps to fill: 2, 3, 4

  function tapHole(p, x, y, tool) {
    p.progress += 1;
    p.pop = 1;
    if (tool === "pison") burst(x, y, 9, ["#d8d2c4", "#b9b2a3", "#8a8f98"]); // dust from the tamper
    else burst(x, y, 6, ["#2b2e33", "#17191d", "#4a4e55"]); // asphalt from the shovel
    if (p.progress >= needFor(p)) {
      p.fixed = true;
      p.fixT = 0;
      game.fixed += 1;
      game.streak += 1;
      const base = [15, 10, 5][p.stage];
      const pts = base * multiplier();
      game.score += pts;
      floatText(x, y - 10, (p.stage === 0 ? "¡Rápido! " : "") + "+" + pts, COLORS.pink);
      burst(x, y, 14, [COLORS.pink, "#fff", COLORS.pinkStrong]);
      if (game.streak % 5 === 0) floatText(x, y - 40, "Racha x" + multiplier(), "#fff");
      updateHud();
    }
  }

  function carHits(c, p) {
    c.hits.add(p.id);
    c.shake = 0.45;
    game.shake = 0.35;
    game.lives -= 1;
    game.streak = 0;
    p.stage = Math.min(2, p.stage + 1);
    p.grow = 0;
    const { x, y } = holePos(p);
    floatText(x, y - 12, pick(["¡Ay!", "¡Pum!", "¡Uy!", "¡Mi llanta!"]), COLORS.danger);
    burst(x, y, 10, p.water ? ["#9cc3e6", "#fff"] : ["#6b6f77", "#17191d"]);
    if (navigator.vibrate) navigator.vibrate(60);
    updateHud();
    if (game.lives <= 0) gameOver();
  }

  function burst(x, y, n, colors) {
    for (let i = 0; i < n; i++) {
      const a = rand(0, Math.PI * 2), s = rand(60, 220);
      game.particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: rand(0.35, 0.7), max: 0.7, c: pick(colors), r: rand(2, 4.5) });
    }
  }

  function floatText(x, y, text, color) { game.texts.push({ x, y, text, color, life: 1 }); }

  /* ---------- states ---------- */
  function start() {
    game = newGame();
    state = "playing";
    showScreen(null);
    canvas.focus?.();
    updateHud();
    lastT = performance.now();
  }

  function pause() { state = "paused"; showScreen("paused"); }
  function resume() { state = "playing"; showScreen(null); lastT = performance.now(); }

  function gameOver() {
    state = "over";
    const best = readBest();
    const isNew = game.score > best;
    if (isNew) saveBest(game.score);
    screens.over.querySelector("[data-final-score]").textContent = game.score;
    screens.over.querySelector("[data-new-best]").hidden = !isNew || game.score === 0;
    const n = game.fixed;
    screens.over.querySelector("[data-final-text]").textContent =
      n === 0 ? "Ningún bache tapado… ¡Tijuana cuenta contigo, inténtalo otra vez!"
      : `Tapaste ${n} ${n === 1 ? "bache" : "baches"}. ¡Así se cuida Tijuana!`;
    updateHud();
    setTimeout(() => state === "over" && showScreen("over"), 700);
  }

  /* ---------- input ---------- */
  function onPointer(ev) {
    if (state !== "playing") return;
    const rect = canvas.getBoundingClientRect();
    const x = ev.clientX - rect.left, y = ev.clientY - rect.top;
    const slack = ev.pointerType === "touch" ? 22 : 12;
    let best = null, bestD = Infinity;
    for (const p of game.potholes) {
      if (p.fixed) continue;
      const q = holePos(p);
      const d = Math.hypot(q.x - x, q.y - y);
      if (d < holeR(p) + slack && d < bestD) { best = p; bestD = d; }
    }
    if (best) commandWorker(best);
  }

  // Each tap on a pothole queues one tool action; tapping a different pothole sends the worker there.
  function commandWorker(p) {
    const w = game.worker;
    const left = needFor(p) - p.progress;
    if (w.target === p) w.queue = Math.min(w.queue + 1, left);
    else { w.target = p; w.queue = 1; w.act = 0; }
    p.pop = 1;
  }

  function updateWorker(dt) {
    const w = game.worker;
    const u = workerSize() / 100;
    if (w.target && (w.target.fixed || !game.potholes.includes(w.target))) { w.target = null; w.queue = 0; w.act = 0; }
    if (!w.target) { w.walk = null; return; }

    const p = w.target, q = holePos(p), r = holeR(p);
    const side = q.x >= road.x + road.w / 2 ? 1 : -1; // stand on the outer side of the pothole
    const sx = q.x + side * (r + 14 * u), sy = q.y + 6 * u;
    const dx = sx - w.x, dy = sy - w.y, dist = Math.hypot(dx, dy);
    if (dist > 2) {
      const step = Math.min(dist, Math.max(W, H) * 1.25 * dt);
      w.x += (dx / dist) * step;
      w.y += (dy / dist) * step;
      w.walkT += dt;
      w.walk = w.walkT;
      if (Math.abs(dx) > 1) w.face = dx > 0 ? 1 : -1;
      return;
    }
    w.walk = null;
    w.face = -side;
    if (w.act > 0) {
      w.act -= dt;
      if (w.act <= 0) {
        w.act = 0;
        w.queue -= 1;
        tapHole(p, q.x, q.y, w.tool);
      }
    } else if (w.queue > 0) {
      w.tool = p.progress + 1 >= needFor(p) ? "pison" : "pala"; // shovel to fill, tamper for the last hit
      w.act = ACTION_TIME;
    }
  }

  function onKey(ev) {
    if (!root || root.hidden) return;
    if (ev.key === "Escape") { ev.preventDefault(); close(); }
    else if ((ev.key === "p" || ev.key === "P") && (state === "playing" || state === "paused")) {
      state === "playing" ? pause() : resume();
    }
  }

  /* ---------- update ---------- */
  function update(dt) {
    const g = game;
    g.t += dt;
    const d = difficulty();
    const rush = 1 + Math.max(0, g.t - 150) / 120; // after full speed, keep tightening so every game ends

    g.nextHole -= dt;
    if (g.nextHole <= 0) { spawnHole(); g.nextHole = (lerp(2.2, 0.8, d) * rand(0.8, 1.2)) / rush; }
    g.nextCar -= dt;
    if (g.nextCar <= 0) { spawnCar(); g.nextCar = (lerp(1.6, 0.55, d) * rand(0.75, 1.25)) / rush; }

    const growEvery = lerp(6.5, 3.5, d);
    for (const p of g.potholes) {
      p.pop = Math.max(0, p.pop - dt * 5);
      if (p.fixed) { p.fixT += dt; continue; }
      p.grow += dt;
      if (p.grow > growEvery && p.stage < 2) { p.stage += 1; p.grow = 0; }
    }
    g.potholes = g.potholes.filter((p) => !(p.fixed && p.fixT > 6));

    updateWorker(dt);

    const { w: cw, h: ch } = carSize();
    const wk = g.worker, u = workerSize() / 100;
    for (const c of g.cars) {
      // brake for the car ahead and for the worker: nobody gets run over
      const cx0 = laneX(c.lane), front = c.ry * H + ch / 2;
      let gap = Infinity, byWorker = false;
      for (const o of g.cars) if (o !== c && o.lane === c.lane && o.ry > c.ry) gap = Math.min(gap, o.ry * H - ch / 2 - front);
      if (Math.abs(wk.x - cx0) < cw * 0.5 + 10 * u) {
        const wg = wk.y - 30 * u - front;
        if (wg > -ch * 0.5 && wg < gap) { gap = wg; byWorker = true; }
      }
      const stop = gap < ch * 0.18;
      if (stop && byWorker && !c.honked) { c.honked = true; floatText(cx0, front + 14, "¡Pip pip!", "#fff"); }
      c.v = stop ? 0 : c.v + (c.speed - c.v) * Math.min(1, dt * 4);
      c.ry += c.v * dt;
      c.shake = Math.max(0, c.shake - dt);
      const cx = cx0, cy = c.ry * H;
      for (const p of g.potholes) {
        if (p.fixed || c.hits.has(p.id) || p.lane !== c.lane) continue;
        const q = holePos(p);
        if (Math.abs(q.x - cx) < cw * 0.5 + holeR(p) * 0.4 && q.y > cy - ch * 0.5 && q.y < cy + ch * 0.5) {
          carHits(c, p);
          if (state !== "playing") return;
        }
      }
    }
    g.cars = g.cars.filter((c) => c.ry * H < H + ch);

    for (const pt of g.particles) { pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.vx *= 0.9; pt.vy *= 0.9; pt.life -= dt; }
    g.particles = g.particles.filter((pt) => pt.life > 0);
    for (const t of g.texts) { t.y -= 40 * dt; t.life -= dt * 0.9; }
    g.texts = g.texts.filter((t) => t.life > 0);
    g.shake = Math.max(0, g.shake - dt);
  }

  /* ---------- draw ---------- */
  function rrect(c, x, y, w, h, r) {
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
  }
  const roundRect = (x, y, w, h, r) => rrect(ctx, x, y, w, h, r);

  /* Draw a worker standing at (x, y) = feet, S px tall, facing right when pose.face is 1.
     pose.tool: "pala" (shovel) | "pison" (hand tamper); pose.phase: 0→1 during a tool action, -1 idle;
     pose.walk: running time while moving, null when standing. */
  function drawWorker(c, x, y, S, kind, pose) {
    const L = LOOKS[kind] || LOOKS.mujer, u = S / 100, TAU = Math.PI * 2;
    const walking = pose.walk != null;
    const sw = walking ? Math.sin(pose.walk * 16) : 0;
    const bob = walking ? Math.abs(sw) * 3 * u : 0;
    const t = pose.phase >= 0 ? Math.sin(pose.phase * Math.PI) : 0;
    const R = (x0, y0, w0, h0, r0, fill) => { rrect(c, x0 * u, y0 * u, w0 * u, h0 * u, r0 * u); c.fillStyle = fill; c.fill(); };
    const dot = (cx, cy, r) => { c.beginPath(); c.arc(cx * u, cy * u, r * u, 0, TAU); c.fill(); };
    const seg = (x1, y1, x2, y2) => { c.beginPath(); c.moveTo(x1 * u, y1 * u); c.lineTo(x2 * u, y2 * u); c.stroke(); };

    c.save();
    c.translate(x, y);
    c.fillStyle = "rgba(0,0,0,.28)";
    c.beginPath(); c.ellipse(0, 0, 22 * u, 6 * u, 0, 0, TAU); c.fill();
    c.scale(pose.face || 1, 1);
    c.translate(0, -bob);
    c.lineCap = "round";

    if (kind === "mujer") R(-14, -96, 24, 40, 10, L.hair); // long hair, behind the head

    // legs + boots
    const l1 = Math.max(0, sw) * 6, l2 = Math.max(0, -sw) * 6;
    R(-10, -42, 9, 40 - l1, 4, L.pants);
    R(1, -42, 9, 40 - l2, 4, L.pants);
    R(-11, -7 - l1, 12, 7, 3, L.boots);
    R(0, -7 - l2, 13, 7, 3, L.boots);

    // body
    if (L.vest) {
      R(-14, -76, 28, 38, 8, L.undershirt);
      R(-13, -74, 26, 34, 7, L.shirt); // safety vest
      c.fillStyle = "rgba(255,255,255,.9)";
      c.fillRect(-13 * u, -62 * u, 26 * u, 3 * u);
      c.fillRect(-13 * u, -52 * u, 26 * u, 3 * u);
    } else {
      R(-14, -76, 28, 38, 9, L.shirt);
    }

    // tool: where the hands hold it and at what angle (0 = straight down, positive = tip forward)
    let hx, hy, ang;
    const len = 58;
    if (walking) { hx = 10; hy = -60; ang = pose.tool === "pison" ? 0.1 : 0.45; }
    else if (pose.tool === "pison") { hx = 13; hy = -60 - t * 22; ang = 0.12; }
    else { hx = 12; hy = -58 - t * 14; ang = 0.55 + t * 0.85; }
    const sx = Math.sin(ang), cy = Math.cos(ang);
    const tipX = hx + sx * len, tipY = hy + cy * len;
    c.strokeStyle = "#a0703c";
    c.lineWidth = 4 * u;
    seg(hx - sx * 10, hy - cy * 10, tipX, tipY);
    c.save();
    c.translate(tipX * u, tipY * u);
    c.rotate(-ang);
    if (pose.tool === "pison") {
      c.fillStyle = "#5d6570";
      rrect(c, -9 * u, -3 * u, 18 * u, 7 * u, 1.5 * u); c.fill();
    } else {
      c.fillStyle = "#9aa3ad";
      c.beginPath();
      c.moveTo(-7 * u, -4 * u); c.lineTo(7 * u, -4 * u); c.lineTo(5 * u, 10 * u);
      c.quadraticCurveTo(0, 13 * u, -5 * u, 10 * u);
      c.closePath(); c.fill();
      if (pose.phase >= 0 && pose.phase < 0.6) { c.fillStyle = "#1f2226"; dot(0, 4, 5); } // a scoop of asphalt
    }
    c.restore();

    // arms + gloves
    const h2x = hx + sx * 14, h2y = hy + cy * 14;
    c.strokeStyle = L.skin;
    c.lineWidth = 6 * u;
    seg(-7, -70, h2x, h2y);
    seg(7, -70, hx, hy);
    c.fillStyle = L.glove;
    dot(hx, hy, 4);
    dot(h2x, h2y, 4);

    // head
    if (kind === "hombre") R(-12, -93, 11, 11, 4, L.hair);
    c.fillStyle = L.skin;
    dot(1, -88, 12);
    c.fillStyle = "#283543";
    dot(6, -89, 1.7);
    c.strokeStyle = "#283543";
    c.lineWidth = 1.4 * u;
    c.beginPath(); c.arc(5 * u, -84 * u, 3 * u, 0.2, 1.2); c.stroke();

    // headwear: pink cap / yellow hard hat
    c.fillStyle = L.hat;
    if (kind === "mujer") {
      c.beginPath(); c.arc(1 * u, -91 * u, 13 * u, Math.PI, 0); c.fill();
      rrect(c, 3 * u, -93 * u, 17 * u, 4.5 * u, 2 * u); c.fill();
    } else {
      c.beginPath(); c.arc(1 * u, -91 * u, 14 * u, Math.PI, 0); c.fill();
      rrect(c, -15 * u, -93 * u, 33 * u, 4 * u, 2 * u); c.fill();
      c.strokeStyle = L.hatEdge;
      c.lineWidth = 2 * u;
      seg(1, -104, 1, -93);
    }
    c.restore();
  }

  function blob(x, y, r, wobble) {
    ctx.beginPath();
    const n = wobble.length;
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * Math.PI * 2;
      const k = wobble[i % n];
      const px = x + Math.cos(a) * r * k, py = y + Math.sin(a) * r * k * 0.8;
      i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
    }
    ctx.closePath();
  }

  function drawScene() {
    ctx.save();
    if (game && game.shake > 0) ctx.translate(rand(-6, 6) * game.shake, rand(-6, 6) * game.shake);

    // sidewalks + trees
    ctx.fillStyle = COLORS.sidewalk;
    ctx.fillRect(-10, -10, W + 20, H + 20);
    ctx.fillStyle = COLORS.curb;
    ctx.fillRect(road.x - 8, -10, 8, H + 20);
    ctx.fillRect(road.x + road.w, -10, 8, H + 20);
    for (const t of trees) {
      const sideW = road.x - 8;
      if (sideW < 30) break;
      const x = t.side === 0 ? sideW / 2 : road.x + road.w + 8 + sideW / 2;
      ctx.fillStyle = COLORS.treeDark;
      ctx.beginPath(); ctx.arc(x + 3, t.y + 3, t.r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = COLORS.tree;
      ctx.beginPath(); ctx.arc(x, t.y, t.r, 0, Math.PI * 2); ctx.fill();
    }

    // road + lane lines
    ctx.fillStyle = COLORS.road;
    ctx.fillRect(road.x, -10, road.w, H + 20);
    ctx.strokeStyle = COLORS.line;
    ctx.lineWidth = 3;
    ctx.setLineDash([26, 22]);
    for (let i = 1; i < LANES; i++) {
      const x = road.x + road.laneW * i;
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
    }
    ctx.setLineDash([]);

    if (game) {
      drawPotholes();
      drawCars();
      const w = game.worker;
      drawWorker(ctx, w.x, w.y, workerSize(), workerKind, { face: w.face, tool: w.tool, phase: w.act > 0 ? 1 - w.act / ACTION_TIME : -1, walk: w.walk });
      drawFx();
    }
    ctx.restore();
  }

  function drawPotholes() {
    const { h: ch } = carSize();
    for (const p of game.potholes) {
      const { x, y } = holePos(p);
      const r = holeR(p) * (1 + p.pop * 0.08);
      if (p.fixed) {
        const a = 1 - Math.min(1, p.fixT / 6);
        ctx.globalAlpha = a;
        ctx.fillStyle = COLORS.patch;
        blob(x, y, r * 1.05, p.wobble); ctx.fill();
        ctx.strokeStyle = COLORS.pink; ctx.lineWidth = 2; ctx.stroke();
        if (p.fixT < 0.6) {
          ctx.strokeStyle = `rgba(242,196,211,${1 - p.fixT / 0.6})`;
          ctx.lineWidth = 3;
          ctx.beginPath(); ctx.arc(x, y, r + p.fixT * 60, 0, Math.PI * 2); ctx.stroke();
        }
        ctx.globalAlpha = 1;
        continue;
      }

      // danger: a car in this lane will reach it soon
      const danger = game.cars.some((c) => {
        if (c.lane !== p.lane) return false;
        const cy = c.ry * H + ch / 2;
        if (cy > y) return false;
        return c.v > 0 && (y - cy) / (c.v * H) < 1.1;
      });
      if (danger) {
        const pulse = 0.5 + 0.5 * Math.sin(performance.now() / 90);
        ctx.strokeStyle = `rgba(255,90,95,${0.45 + pulse * 0.45})`;
        ctx.lineWidth = 4;
        ctx.beginPath(); ctx.arc(x, y, r + 10 + pulse * 4, 0, Math.PI * 2); ctx.stroke();
      }

      if (p === game.worker.target) {
        ctx.strokeStyle = COLORS.pink;
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 6]);
        ctx.beginPath(); ctx.arc(x, y, r * 1.18 + 14, 0, Math.PI * 2); ctx.stroke();
        ctx.setLineDash([]);
      }
      ctx.fillStyle = COLORS.rim;
      blob(x, y, r * 1.18, p.wobble); ctx.fill();
      ctx.fillStyle = COLORS.hole;
      blob(x, y, r, p.wobble); ctx.fill();
      if (p.water) {
        ctx.fillStyle = COLORS.water;
        blob(x, y + r * 0.08, r * 0.72, p.wobble); ctx.fill();
        ctx.fillStyle = "rgba(255,255,255,.35)";
        ctx.beginPath(); ctx.ellipse(x - r * 0.25, y - r * 0.1, r * 0.18, r * 0.07, -0.3, 0, Math.PI * 2); ctx.fill();
      }
      // fill progress: fresh asphalt + pink ring
      const need = needFor(p);
      if (p.progress > 0) {
        ctx.fillStyle = COLORS.patch;
        blob(x, y, r * (p.progress / need), p.wobble); ctx.fill();
        ctx.strokeStyle = COLORS.pink;
        ctx.lineWidth = 4;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.arc(x, y, r * 1.18 + 6, -Math.PI / 2, -Math.PI / 2 + (Math.PI * 2 * p.progress) / need);
        ctx.stroke();
        ctx.lineCap = "butt";
      }
    }
  }

  function drawCars() {
    const { w, h } = carSize();
    for (const c of game.cars) {
      const s = c.shake > 0 ? rand(-3, 3) * (c.shake / 0.45) : 0;
      const x = laneX(c.lane) - w / 2 + s, y = c.ry * H - h / 2;
      ctx.fillStyle = "rgba(0,0,0,.25)";
      roundRect(x + 3, y + 5, w, h, w * 0.28); ctx.fill();
      ctx.fillStyle = c.color;
      roundRect(x, y, w, h, w * 0.28); ctx.fill();
      // windshield (front faces down: cars drive toward the bottom)
      ctx.fillStyle = "rgba(30,40,55,.85)";
      roundRect(x + w * 0.14, y + h * 0.56, w * 0.72, h * 0.18, 5); ctx.fill();
      ctx.fillStyle = "rgba(30,40,55,.6)";
      roundRect(x + w * 0.16, y + h * 0.14, w * 0.68, h * 0.13, 4); ctx.fill();
      // headlights
      ctx.fillStyle = "#fff6c8";
      ctx.beginPath(); ctx.arc(x + w * 0.22, y + h - 4, 3.5, 0, Math.PI * 2); ctx.arc(x + w * 0.78, y + h - 4, 3.5, 0, Math.PI * 2); ctx.fill();
    }
  }

  function drawFx() {
    for (const pt of game.particles) {
      ctx.globalAlpha = Math.max(0, pt.life / pt.max);
      ctx.fillStyle = pt.c;
      ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.textAlign = "center";
    ctx.font = `700 ${Math.round(Math.max(16, road.laneW * 0.15))}px "Archivo Black", system-ui, sans-serif`;
    for (const t of game.texts) {
      ctx.globalAlpha = Math.max(0, t.life);
      ctx.lineWidth = 4;
      ctx.strokeStyle = "rgba(26,26,26,.7)";
      ctx.strokeText(t.text, t.x, t.y);
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, t.x, t.y);
    }
    ctx.globalAlpha = 1;
  }

  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - lastT) / 1000);
    lastT = now;
    if (state === "playing") update(dt);
    drawScene();
  }

  /* ---------- public ---------- */
  function open() {
    if (!root) build();
    lastFocus = document.activeElement;
    root.hidden = false;
    document.documentElement.style.overflow = "hidden";
    resize();
    syncPicker();
    game = newGame();
    state = "intro";
    updateHud();
    showScreen("intro");
    lastT = performance.now();
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(frame);
  }

  function close() {
    if (!root) return;
    cancelAnimationFrame(raf);
    root.hidden = true;
    state = "intro";
    document.documentElement.style.overflow = "";
    if (location.hash === "#bache") history.replaceState(null, "", location.pathname + location.search);
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  window.BacheGame = { open, close };
})();
