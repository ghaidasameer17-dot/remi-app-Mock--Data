"use strict";

const stage = document.getElementById("stage");
const { patient, caregiver, memories, cameraCheck, liveSession } = MOCK_DATA;
const RECENT_COUNT = 3;
const STORAGE_KEY = "remi.newSessions";
const NO_IMAGE = "data:image/svg+xml," + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="104" height="80"><rect width="104" height="80" fill="#cfc3ee"/></svg>');

let showAll = false;
let trendDays = MOCK_DATA.defaultTrendDays;
let live = null;        // state of the running session, null when there is none
let stopScreen = null;  // cleanup for the current screen's timers

// ---------- Helpers ----------
const esc = (value) =>
  String(value).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const icon = (name, w, h = w) =>
  `<img src="assets/icons/${name}.svg" width="${w}" height="${h}" alt="">`;
const clock = (seconds) => {
  const s = Math.floor(seconds);
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
};
// An unknown id (a typo in mock-data.js) shows up by name instead of breaking the page.
const memoryById = (id) => memories.find((m) => m.id === id) || { id, title: `Unknown memory: ${id}` };

const parseDate = (iso) => {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d);
};
const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const shortDate = (iso) => {
  const d = parseDate(iso);
  return `${d.getDate()} ${MONTHS[d.getMonth()]}`;
};
const longDate = (iso) => {
  const d = parseDate(iso);
  return `${DAYS[d.getDay()]}, ${shortDate(iso)} ${d.getFullYear()}`;
};
const formatTime = (time) => {
  const [h, m] = time.split(":").map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
};
const pad = (n) => String(n).padStart(2, "0");

// Turns a Google Drive share link into a direct image address; other paths pass through.
function imageUrl(link, width) {
  if (!link) return NO_IMAGE;
  const id = /drive\.google\.com/.test(link) && link.match(/(?:\/d\/|[?&]id=)([\w-]+)/)?.[1];
  return id ? `https://drive.google.com/thumbnail?id=${id}&sz=w${width}` : link;
}
const thumbUrl = (memory) => imageUrl(memory.thumb || memory.photo, 200);
const photoUrl = (memory) => imageUrl(memory.photo || memory.thumb, 1600);

// ---------- Sessions: mock ones from the file + new ones kept in the browser ----------
function loadNewSessions() {
  try {
    if (!MOCK_DATA.keepNewSessions) localStorage.removeItem(STORAGE_KEY);
    // Sessions recorded with memories that are no longer in the bank are left out.
    return (JSON.parse(localStorage.getItem(STORAGE_KEY)) || [])
      .filter((s) => s.reactions.every(([id]) => memories.some((m) => m.id === id)));
  } catch {
    return [];
  }
}
let newSessions = loadNewSessions();
let sessions = [];

// Newest first; a session just recorded goes above the mock ones of the same day.
function sortSessions() {
  sessions = [...MOCK_DATA.sessions, ...newSessions].sort((a, b) =>
    parseDate(b.date) - parseDate(a.date)
    || (b.savedAt || 0) - (a.savedAt || 0)
    || b.time.localeCompare(a.time));
}
sortSessions();

function saveSession(session) {
  newSessions.push(session);
  sortSessions();
  if (!MOCK_DATA.keepNewSessions) return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(newSessions));
  } catch { /* storage blocked: the session still lasts until the page reloads */ }
}
const go = (path) => { location.hash = path; };

function summarize(reactions) {
  const total = reactions.length;
  const positive = reactions.filter(([, kind]) => kind === "positive").length;
  const percent = total ? Math.round((positive / total) * 100) : 0;
  return { total, positive, negative: total - positive, percent };
}

// Two-colour bar; a side with zero reactions is left out.
const splitBar = ({ positive, negative }) =>
  `<div class="split"><i style="flex-grow:${positive}"></i><i style="flex-grow:${negative}"></i></div>`;

function percentRing(percent) {
  return `
    <svg class="ring" width="46" height="46" viewBox="0 0 46 46" aria-hidden="true">
      <defs><linearGradient id="ringFill" x1="1" y1="0" x2="0" y2="1">
        <stop stop-color="#8a6cc4"/><stop offset="1" stop-color="#5b3e96"/>
      </linearGradient></defs>
      <circle cx="23" cy="23" r="19.5" fill="none" stroke="#fdeadd" stroke-width="5"/>
      ${percent ? `<circle cx="23" cy="23" r="19.5" fill="none" stroke="url(#ringFill)" stroke-width="5"
        stroke-linecap="round" pathLength="100" stroke-dasharray="${percent} 100" transform="rotate(-90 23 23)"/>` : ""}
      <text x="23" y="23">${percent}%</text>
    </svg>`;
}

// ---------- Trend chart: one point per session ----------
function trendChart() {
  const latest = sessions.length ? parseDate(sessions[0].date) : new Date();
  const points = sessions
    .filter((s) => Math.round((latest - parseDate(s.date)) / 864e5) <= trendDays)
    .reverse()
    .map((session) => ({ session, ...summarize(session.reactions) }));

  if (points.length < 2) {
    return `${icon("trend_placeholder", 471.422, 110)}
      <p class="trend-empty"><strong>No trend yet</strong>The chart fills in after a few sessions</p>`;
  }

  // Coordinates of the 832x290 card; the gridlines sit at y = 73 (100%) to 261 (0%).
  const left = 80, right = 708;
  const step = (right - left) / (points.length - 1);
  const x = (i) => left + i * step;
  const y = (percent) => 261 - percent * 1.88;
  const path = (value) => points.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(value(p)).toFixed(1)}`).join("");
  const series = [
    { name: "Negative", color: "var(--orange)", value: (p) => 100 - p.percent },
    { name: "Positive", color: "var(--purple)", value: (p) => p.percent },
  ];

  const lines = series.map(({ color, value }) => `
    <path d="${path(value)}" fill="none" stroke="${color}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>
    ${points.map((p, i) => `<circle cx="${x(i)}" cy="${y(value(p))}" r="4" fill="${color}" stroke="var(--card)" stroke-width="2"/>`).join("")}`).join("");

  // Name and value at the end of each line, pushed apart when the lines meet.
  const last = points[points.length - 1];
  const middle = y(50);
  const endLabels = series.map(({ name, value }) => {
    const raw = y(value(last));
    const isUpper = value(last) > 50 || (value(last) === 50 && name === "Positive");
    const labelY = isUpper ? Math.min(raw, middle - 8) : Math.max(raw, middle + 8);
    return `<text x="${right + 12}" y="${labelY}" dominant-baseline="central">${name} ${value(last)}%</text>`;
  }).join("");

  // At most 7 dates, counted back from the newest so it is always labelled.
  const every = Math.ceil(points.length / 7);
  const dates = points.map((p, i) => (points.length - 1 - i) % every ? ""
    : `<text class="date" x="${x(i)}" y="278" text-anchor="middle">${shortDate(p.session.date)}</text>`).join("");

  const hits = points.map((p, i) => `
    <rect class="hit" data-point="${i}" data-x="${x(i)}" data-go="/session/${esc(p.session.id)}" tabindex="0" role="link"
      x="${x(i) - step / 2}" y="66" width="${step}" height="200"
      aria-label="${longDate(p.session.date)}: ${p.percent}% positive, ${100 - p.percent}% negative"/>`).join("");

  const tips = points.map((p, i) => `
    <div class="chart-tip" data-tip="${i}" style="left:${Math.max(84, Math.min(748, x(i)))}px" hidden>
      <strong>${longDate(p.session.date)}</strong>
      <span><i class="dot" style="background:var(--purple)"></i>Positive<b>${p.percent}%</b></span>
      <span><i class="dot" style="background:var(--orange)"></i>Negative<b>${100 - p.percent}%</b></span>
    </div>`).join("");

  return `
    <svg class="chart" width="832" height="290" viewBox="0 0 832 290">
      <line class="crosshair" y1="73" y2="261" visibility="hidden"/>
      ${lines}${endLabels}${dates}${hits}
    </svg>${tips}`;
}

function showPoint(target) {
  const hit = target?.closest?.(".hit");
  const line = stage.querySelector(".crosshair");
  if (!line) return;
  line.setAttribute("visibility", hit ? "visible" : "hidden");
  if (hit) ["x1", "x2"].forEach((a) => line.setAttribute(a, hit.dataset.x));
  stage.querySelectorAll(".chart-tip").forEach((tip) => { tip.hidden = tip.dataset.tip !== hit?.dataset.point; });
}

// ---------- 1. Dashboard ----------
function dashboard() {
  const rows = (showAll ? sessions : sessions.slice(0, RECENT_COUNT)).map((session) => {
    const sum = summarize(session.reactions);
    return `
      <li><button class="srow" data-go="/session/${esc(session.id)}">
        ${percentRing(sum.percent)}
        <span class="when"><strong>${longDate(session.date)}</strong>${formatTime(session.time)} · ${session.minutes} min</span>
        <span class="badge-col"><span class="badge">${sum.total} photos</span></span>
        <span class="score">${splitBar(sum)}${sum.positive} positive · ${sum.negative} negative</span>
        ${icon("chevron_right", 18)}
      </button></li>`;
  }).join("");

  const gridlines = [100, 75, 50, 25, 0]
    .map((p, i) => `<div class="gridline" style="top:${73 + i * 47}px"><span>${p}%</span></div>`).join("");
  const periods = MOCK_DATA.trendPeriods
    .map((p) => `<option value="${p.days}"${p.days === trendDays ? " selected" : ""}>${esc(p.label)}</option>`).join("");

  stage.innerHTML = `
    <div class="page">
      <div class="brand">${icon("remi_mark", 29.128, 30)}Remi</div>
      <div class="account">
        <button class="bell round" aria-label="Notifications">
          ${caregiver.hasNotifications ? "<i></i>" : ""}${icon("bell", 19)}
        </button>
        <div class="user"><span>${esc(caregiver.initials)}</span>${esc(caregiver.role)}</div>
      </div>
      <div class="patient">
        <h1>${esc(patient.name)}</h1>
        <p>Welcome back · Age ${patient.age} · ${memories.length} photos in the memory bank</p>
      </div>

      <section class="trend card">
        <header>
          <h2>How the patient is doing</h2>
          <span class="legend"><i class="dot" style="background:var(--purple)"></i>Positive</span>
          <span class="legend"><i class="dot" style="background:var(--orange)"></i>Negative</span>
          <select id="period" aria-label="Period">${periods}</select>
        </header>
        ${gridlines}
        <div id="trend">${trendChart()}</div>
      </section>

      <section class="start-card">
        <h2>Ready for a session?</h2>
        <p>Photos are shown one by one while the tablet reads reactions.</p>
        <button class="pill" data-go="/camera">Start session<span class="round">${icon("play_small", 11)}</span></button>
      </section>

      <h2 class="section-title">Recent sessions</h2>
      <button class="show-all" id="showAll">${showAll ? "Show less" : "Show all"} ›</button>
      <ul class="sessions card">${rows}</ul>
    </div>`;

  document.getElementById("showAll").onclick = () => { showAll = !showAll; dashboard(); };
  document.getElementById("period").onchange = (event) => {
    trendDays = Number(event.target.value);
    document.getElementById("trend").innerHTML = trendChart();
  };
}

// ---------- 1b. Session details ----------
function sessionDetails(id) {
  const session = sessions.find((s) => s.id === id);
  if (!session) return go("/");
  const sum = summarize(session.reactions);

  const rows = session.reactions.map(([memoryId, kind, seconds], i) => {
    const memory = memoryById(memoryId);
    return `
      <li class="mrow">
        <span class="num">${i + 1}</span>
        <img src="${esc(thumbUrl(memory))}" alt="">
        <span class="name"><strong>${esc(memory.title)}</strong>Shown for ${seconds} s</span>
        <span class="reaction ${kind === "positive" ? "" : "negative"}"><i class="dot"></i>${kind === "positive" ? "Positive" : "Negative"}</span>
      </li>`;
  }).join("");

  stage.innerHTML = `
    <div class="page details">
      <button class="back round" data-go="/" aria-label="Back to dashboard">${icon("chevron_left_dark", 18)}</button>
      <div class="details-head"><h1>${longDate(session.date)}</h1>${esc(patient.name)} · ${formatTime(session.time)}</div>
      <div class="stats">
        <div class="stat"><strong>${session.minutes}<small>min</small></strong>Duration</div>
        <div class="stat"><strong>${sum.total}</strong>Memories shown</div>
        <div class="stat pos"><strong>${sum.positive}<small>· ${sum.percent}%</small></strong>Positive reactions</div>
        <div class="stat neg"><strong>${sum.negative}<small>· ${100 - sum.percent}%</small></strong>Negative reactions</div>
      </div>
      ${splitBar(sum)}
      <div class="list-title"><h2>Reaction to each memory, in the order shown</h2>${sum.total} memories</div>
      <ol class="memories card" tabindex="0" aria-label="Memories">${rows}</ol>
    </div>`;
}

// ---------- 1c / 1d. Camera check ----------
function cameraScreen(ready = false) {
  const { checks, tips } = cameraCheck;
  const isGood = (check) => ready || !check.adjusting;
  const good = checks.filter(isGood).length;
  const state = ready ? "ready" : "adjusting";

  stage.innerHTML = `
    <div class="page camera ${state}">
      <button class="back round" data-go="/" aria-label="Back to dashboard">${icon("chevron_left_light", 18)}</button>
      <div class="camera-head"><h1>Camera check</h1>Place the tablet at eye level, about an arm's length from her face.</div>

      <div class="feed">
        <img class="face" src="assets/images/front_camera.png" alt="Front camera view">
        ${ready ? "" : '<div class="dim"></div>'}
        <img class="lines" src="assets/icons/mesh_lines_${state}.svg" alt="">
        <img class="points" src="assets/icons/mesh_points_${state}.svg" alt="">
        <img class="guide" src="assets/${ready ? "icons/face_guide_ready.svg" : "images/face_guide_adjusting.png"}" alt="">
        <span class="live-chip"><i class="dot"></i>Live</span>
        <span class="status" role="status"><i class="dot"></i>${ready ? "Looks good, hold this position" : "Add some light and hold still"}</span>
      </div>

      <section class="checks">
        <h2>Before we start</h2>
        ${good === checks.length ? `All ${good} checks are good` : `${good} of ${checks.length} checks are good`}
        <ul>${checks.map((c) => `
          <li class="${isGood(c) ? "" : "warn"}">
            <span class="round"><i class="dot"></i></span>
            <span><strong>${esc(c.label)}</strong>${esc(isGood(c) ? c.good : c.adjusting)}</span>
          </li>`).join("")}</ul>
      </section>

      <section class="tips">
        <h2>Tips</h2>
        <ul>${tips.map((t) => `<li><i class="dot"></i>${esc(t)}</li>`).join("")}</ul>
      </section>

      <button class="camera-start" data-go="/live" ${ready ? "" : "disabled"}>
        Start session<span class="round">${icon(ready ? "play_ready" : "play_disabled", 13, 14)}</span>
      </button>
    </div>`;

  if (!ready) {
    const timer = setTimeout(() => cameraScreen(true), cameraCheck.readyAfterSeconds * 1000);
    stopScreen = () => clearTimeout(timer);
  }
}

// ---------- 2 / 3 / 4. Live session ----------
const photoIndex = () => {
  const count = liveSession.reactions.length;
  return Math.min(count - 1, Math.floor((live.elapsed / liveSession.totalSeconds) * count));
};

function startLive() {
  // view: "hidden" | "shown" | "paused" | "end" | "summary"
  const reactions = liveSession.reactions.map(([id, kind]) => [
    id,
    liveSession.randomReactions ? (Math.random() < liveSession.positiveChance ? "positive" : "negative") : kind,
  ]);
  live = { elapsed: liveSession.startAtSeconds, view: "hidden", result: null, reactions };
  liveSession.reactions.forEach(([id]) => { new Image().src = photoUrl(memoryById(id)); }); // preload
  let last = performance.now();
  const timer = setInterval(() => {
    const now = performance.now();
    const passed = ((now - last) / 1000) * liveSession.speed;
    last = now;
    if (live.view !== "hidden" && live.view !== "shown") return;
    const before = photoIndex();
    live.elapsed = Math.min(liveSession.totalSeconds, live.elapsed + passed);
    if (live.elapsed >= liveSession.totalSeconds) finishLive();
    else if (photoIndex() !== before) renderLive();
    else updateClock();
  }, 250);
  stopScreen = () => { clearInterval(timer); live = null; };
  renderLive();
}

// Builds the result from the photos shown so far and adds it to the session list.
function finishLive() {
  const perPhoto = liveSession.totalSeconds / liveSession.reactions.length;
  const index = photoIndex();
  const reactions = live.reactions.slice(0, index + 1).map(([id, kind], i) => {
    const seconds = i < index ? perPhoto : live.elapsed - index * perPhoto;
    return [id, kind, Math.max(1, Math.round(seconds))];
  });
  const now = new Date();
  live.result = {
    id: `live-${now.getTime()}`,
    savedAt: now.getTime(),
    date: liveSession.date === "auto"
      ? `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}` : liveSession.date,
    time: `${pad(now.getHours())}:${pad(now.getMinutes())}`,
    minutes: Math.max(1, Math.round(live.elapsed / 60)),
    reactions,
  };
  saveSession(live.result);
  setView("summary");
}

function setView(view) {
  live.view = view;
  renderLive();
  // The button that was pressed is gone, so move keyboard focus to the new main one.
  stage.querySelector("[data-focus]")?.focus({ preventScroll: true });
}

function updateClock() {
  stage.querySelectorAll("[data-clock]").forEach((el) => { el.textContent = clock(live.elapsed); });
  const bar = stage.querySelector("[data-progress]");
  if (bar) bar.style.width = `${(live.elapsed / liveSession.totalSeconds) * 100}%`;
}

function renderLive() {
  const total = liveSession.reactions.length;
  const index = photoIndex();
  const memory = memoryById(liveSession.reactions[index][0]);
  const overlays = { hidden: liveHidden, shown: liveShown, paused: pausedCard, end: endCard, summary: summaryCard };
  const blurred = !["hidden", "shown"].includes(live.view);

  // Keep the picture in place while only the controls change, so it does not flicker.
  let screen = stage.querySelector(".live");
  if (screen?.dataset.photo !== String(index)) {
    const src = esc(photoUrl(memory));
    stage.innerHTML = `
      <div class="live" data-photo="${index}">
        <img class="photo backdrop" src="${src}" alt="">
        <img class="photo" src="${src}" alt="${esc(memory.title)}">
        <div class="overlay"></div>
      </div>`;
    screen = stage.querySelector(".live");
  }
  screen.classList.toggle("blurred", blurred);
  screen.querySelector(".overlay").innerHTML =
    (blurred ? '<div class="veil"></div>' : "") + overlays[live.view]({ index, total, memory });
}

const infoCard = ({ index, total, memory }) => `
  <div class="info">
    <p class="count">Photo ${index + 1} of ${total}</p>
    <h1>${esc(memory.title)}</h1>
    <div class="steps">${Array.from({ length: total }, (_, i) => `<i class="${i <= index ? "on" : ""}"></i>`).join("")}</div>
    <p class="cam"><i class="dot"></i><span>Camera on · <span data-clock>${clock(live.elapsed)}</span></span></p>
  </div>`;

const liveHidden = (ctx) => `
  <button class="photo-button" data-view="shown" data-focus aria-label="Show the controls"></button>
  <p class="hint">Tap the screen to show the controls</p>
  <div class="handle"><i></i><i></i><i></i></div>
  ${infoCard(ctx)}`;

const liveShown = (ctx) => `
  <button class="photo-button" data-view="hidden" aria-label="Hide the controls"></button>
  <p class="hint">Tap anywhere on the photo to hide the controls</p>
  <div class="preview">
    ${icon("camera_feed", 232, 174)}
    <span class="on-air"><i class="dot"></i>Live</span>
    <span class="found"><i class="dot"></i>Face detected</span>
  </div>
  <div class="controls">
    <button class="glass round" data-view="paused" data-focus aria-label="Pause">${icon("pause", 22)}</button>
    <div class="glass timer">
      <strong data-clock>${clock(live.elapsed)}</strong>of ${clock(liveSession.totalSeconds)}
      <i data-progress style="width:${(live.elapsed / liveSession.totalSeconds) * 100}%"></i>
    </div>
    <button class="glass round" data-view="end" aria-label="End session">${icon("stop", 22)}</button>
  </div>
  ${infoCard(ctx)}`;

function pausedCard({ index, total }) {
  // Drawn in the design's 216px dial, with 20px of padding for the knob glow.
  const progress = live.elapsed / liveSession.totalSeconds;
  const point = (turn, r) => {
    const a = turn * 2 * Math.PI - Math.PI / 2;
    return [108 + r * Math.cos(a), 108 + r * Math.sin(a)];
  };
  const ticks = Array.from({ length: 60 }, (_, i) => {
    const big = i % 5 === 0;
    const [x, y] = point(i / 60, 64.8);
    return `<circle cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" r="${big ? 1.6 : 1}" fill="#fff" fill-opacity="${big ? .45 : .18}"/>`;
  }).join("");
  const [kx, ky] = point(progress, 108);

  return `
    <section class="dialog paused" role="dialog" aria-label="Session paused">
      <h1>Session paused</h1>
      <p>Photo ${index + 1} of ${total}</p>
      <span class="camera-off">Camera off</span>
      <svg class="knob" width="256" height="256" viewBox="-20 -20 256 256">
        <circle cx="108" cy="108" r="73.44" fill="#4e3483"/>
        ${ticks}
        <circle cx="108" cy="108" r="108" fill="none" stroke="#fff" stroke-opacity=".2" stroke-width="5.94"/>
        <circle cx="108" cy="108" r="108" fill="none" stroke="#fff" stroke-width="5.94" stroke-linecap="round"
          pathLength="100" stroke-dasharray="${progress * 100} 100" transform="rotate(-90 108 108)"/>
        <circle class="glow" cx="${kx}" cy="${ky}" r="15" fill="#fff" fill-opacity=".22"/>
        <circle cx="${kx}" cy="${ky}" r="8" fill="#fff"/>
        <text class="time" x="108" y="115">${clock(live.elapsed)}</text>
        <text class="of" x="108" y="136">of ${clock(liveSession.totalSeconds)}</text>
      </svg>
      <button class="resume" data-view="shown" data-focus><span>${icon("play_purple", 20)}</span>Tap to resume</button>
    </section>`;
}

const endCard = ({ index, total }) => `
  <section class="dialog end" role="dialog" aria-label="End this session?">
    <h1>End this session?</h1>
    <p>${index + 1} of ${total} photos shown · ${clock(live.elapsed)}</p>
    <img class="petal" src="assets/icons/petal.svg" width="220" height="220" alt="">
    <div class="actions">
      <button class="continue round" data-view="shown" data-focus aria-label="Continue session">${icon("play_dark", 20)}</button>
      <button class="finish" data-finish>${icon("stop_small", 16)}End session</button>
    </div>
    <p class="note">Reactions so far will be saved.</p>
  </section>`;

function summaryCard() {
  const { date, minutes, reactions } = live.result;
  const sum = summarize(reactions);
  return `
    <section class="dialog complete" role="dialog" aria-label="Session complete">
      <h1>Session complete</h1>
      <p>${esc(patient.name)} · ${longDate(date)}</p>
      <img class="rings" src="assets/icons/summary_rings.svg" width="240" height="240" alt="">
      <dl>
        <div><dt>Photos shown</dt><dd>${sum.total}</dd></div>
        <div><dt>Time taken</dt><dd>${minutes} min</dd></div>
        <div><dt>Positive</dt><dd>${sum.percent}%</dd></div>
      </dl>
      <button class="home" data-go="/" data-focus>Back to dashboard</button>
    </section>`;
}

// ---------- Navigation ----------
function route() {
  stopScreen?.();
  stopScreen = null;
  const [, screen = "", id] = location.hash.slice(1).split("/");
  document.body.classList.toggle("dark", screen === "camera" || screen === "live");
  if (screen === "session") sessionDetails(id);
  else if (screen === "camera") cameraScreen();
  else if (screen === "live") startLive();
  else dashboard();
}

stage.addEventListener("click", (event) => {
  const button = event.target.closest("button, .hit");
  if (!button) return;
  if (button.dataset.go) go(button.dataset.go);
  else if (button.dataset.view) setView(button.dataset.view);
  else if ("finish" in button.dataset) finishLive();
});

stage.addEventListener("keydown", (event) => {
  if (event.key === "Enter" && event.target.matches(".hit")) go(event.target.dataset.go);
});
stage.addEventListener("pointerover", (event) => showPoint(event.target));
stage.addEventListener("pointerleave", () => showPoint(null));
stage.addEventListener("focusin", (event) => showPoint(event.target));

// A picture that cannot load (wrong link, or a Drive file that is not shared) becomes a plain tile.
stage.addEventListener("error", (event) => {
  const img = event.target;
  if (img.tagName !== "IMG" || img.src === NO_IMAGE) return;
  console.warn("Image did not load:", img.src);
  img.src = NO_IMAGE;
}, true);

// Scale the 1280x800 design to the window, and let the stage fill any spare space.
function fit() {
  const scale = Math.min(innerWidth / 1280, innerHeight / 800);
  stage.style.width = `${innerWidth / scale}px`;
  stage.style.height = `${innerHeight / scale}px`;
  stage.style.transform = `scale(${scale})`;
}

addEventListener("resize", fit);
addEventListener("hashchange", route);
fit();
route();
