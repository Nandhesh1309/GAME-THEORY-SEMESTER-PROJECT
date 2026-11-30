const app = document.getElementById("app");
const progress = document.getElementById("progress");
const STAGES = ["Intro", "Startup", "Nature", "Incumbent", "Outcome", "Analysis"];
const state = { stage: 1, launch: null, demand: null, response: null, mode: "solo", maxStage: 0, seriesLen: 1, series: { n: 1, k: 1, log: [], recorded: false } };
const MODES = [
  { id: "solo", ico: "solo", name: "Solo", desc: "One person plays both the Startup and the Incumbent." },
  { id: "duo", ico: "duo", name: "Two players", desc: "Player 1 is the Startup, Player 2 is the Incumbent. Pass the device." },
  { id: "cpu", ico: "cpu", name: "Vs computer", desc: "You are the Startup. The computer plays the rational Incumbent." }
];
function renderModes() {
  const box = document.getElementById("modes");
  box.innerHTML = MODES.map(m => `<button class="mode ${state.mode === m.id ? "on" : ""}" data-m="${m.id}" aria-pressed="${state.mode === m.id}"><span class="mi">${ICONS[m.ico]}</span><b>${m.name}</b><span>${m.desc}</span></button>`).join("");
  box.querySelectorAll(".mode").forEach(b => b.onclick = () => { state.mode = b.dataset.m; renderModes(); });
}
function roleNote(role) {
  if (state.mode === "duo") return role === "startup"
    ? `<div class="role start">Player 1 is the Startup. Make your choice, then pass the device to Player 2.</div>`
    : `<div class="role inc">Player 2 is the Incumbent. You can see the demand. Choose your response.</div>`;
  if (state.mode === "cpu" && role === "startup") return `<div class="role start">You are the Startup. The computer plays the Incumbent.</div>`;
  return "";
}

function canJump(n) {
  if (!seriesOn()) return true;                       // single market: move freely
  if (n === 1) return true;
  const rec = state.series.recorded;                  // series: only stages already reached in this market,
  if (rec) return n >= 5 && n <= state.maxStage;      // and a finished market cannot be replayed
  return n <= state.maxStage;
}
function jumpTo(n) {
  if (!canJump(n)) return;
  if (window.speechSynthesis) speechSynthesis.cancel();
  const draw = () => { if (!state.demand) state.demand = Math.random() < CONFIG.pHigh ? "High" : "Low"; };
  if (n === 3 || n === 4) state.launch = true;
  if (n >= 5 && state.launch === null) state.launch = true;
  if (n >= 4 && state.launch !== false) draw();
  if (n >= 5 && state.launch !== false && !state.response) state.response = bestResponse(state.demand.toLowerCase()) === "War" ? "Price War" : "Accommodate";
  state.stage = n; render(); window.scrollTo(0, 0);
}
function renderProgress() {
  progress.innerHTML = STAGES.map((name, i) => {
    const n = i + 1;
    const cls = n === state.stage ? "active" : n < state.stage && state.stage !== 9 ? "done" : "";
    const ok = canJump(n);
    return `<span class="step ${cls} ${ok ? "go" : "locked"}" data-s="${n}" role="button" tabindex="${ok ? 0 : -1}" aria-disabled="${!ok}">${n}. ${name}</span>`;
  }).join("");
  progress.querySelectorAll(".step.go").forEach(el => {
    el.onclick = () => jumpTo(+el.dataset.s);
    el.onkeydown = e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); jumpTo(+el.dataset.s); } };
  });
}

function render() {
  if (state.stage === 5) recordRound();   // so the pills reflect a finished market on first draw
  if (state.stage === 1 || state.stage === 9) state.maxStage = 0;
  else if (state.stage >= 2 && state.stage <= 6) state.maxStage = Math.max(state.maxStage, state.stage);
  renderProgress();
    document.body.classList.toggle("home", state.stage === 1);
  if (state.stage === 1) renderIntro();
  else if (state.stage === 2) renderStartup();
  else if (state.stage === 3) renderNature();
  else if (state.stage === 4) renderIncumbent();
  else if (state.stage === 5 && state.launch === false) renderNoLaunchOutcome();
  else if (state.stage === 5) renderOutcome();
  else if (state.stage === 6) renderAnalysis();
  else if (state.stage === 7) renderLab();
  else if (state.stage === 8) renderSeriesSummary();
  else if (state.stage === 9) renderSeriesSetup();
  if (state.stage === 6 && seriesOn()) {
    const s = state.series;
    app.insertAdjacentHTML("beforeend", `<div class="card"><p>${seriesBoard()}</p><button class="btn" id="seriesBackBtn">${s.k < s.n ? `Next market (${s.k + 1} of ${s.n})` : "See series summary"}</button></div>`);
    document.getElementById("seriesBackBtn").onclick = seriesNext;
  }
  if (state.stage === 5) {
    app.insertAdjacentHTML("beforeend",
      `<div class="card"><div class="stagehead"><h2>Game tree</h2></div><p>Yellow = the path you played. Payoffs are (Startup, Incumbent) in ${CONFIG.unit}.</p><div class="tree-wrap">${treeSVG()}</div></div>`);
    app.insertAdjacentHTML("beforeend", euCard());
    app.insertAdjacentHTML("beforeend",
      `<div class="card"><button class="btn" id="analysisBtn">See analysis: your choices vs SPNE</button></div>`);
    document.getElementById("analysisBtn").onclick = () => { state.stage = 6; render(); window.scrollTo(0, 0); };
  }
}
function renderIntro() {
  const pH = (CONFIG.pHigh * 100).toFixed(0);
  const pL = (CONFIG.pLow * 100).toFixed(0);
  app.innerHTML = `
    <section class="hero">
      <p class="kicker">A GAME THEORY STRATEGY GAME</p>
      <h1>Startup Entry</h1>
      <p class="sub">Launch into a market ruled by a giant. Nature rolls the dice. One move can make you or break you.</p>
      <div class="versus">
        <div class="fighter"><div class="ico">${ICONS.rocket}</div><h3>Startup</h3><p>You. Decides whether to launch.</p></div>
        <div class="vs">VS</div>
        <div class="fighter inc"><div class="ico">${ICONS.tower}</div><h3>Incumbent</h3><p>The giant. Reacts after seeing demand.</p></div>
      </div>
      <p class="section-label">Choose how you want to play</p>
      <div class="modes" id="modes"></div>
      <div class="actions">
        <button class="btn big" id="startBtn">Play now</button>
        <button class="btn big ghost" id="rulesBtn">How to play</button>
        <button class="btn big alt" id="labBtn">Open the Lab</button>
      </div>
      <div class="chips">
        <span class="chip"><b>1</b> decision</span>
        <span class="chip"><b>1</b> roll of chance</span>
        <span class="chip"><b>5</b> possible outcomes</span>
        <span class="chip"><b>${pH}%</b> chance of high demand</span>
      </div>
      <div id="rules" hidden>
        <div class="card">
          <h2>The Business Situation</h2>
          <p>A new <b>Startup</b> wants to enter a market controlled by a large <b>Incumbent</b>. The startup must decide whether the risk is worth it, because nobody knows in advance how big the market really is.</p>
        </div>
        <div class="card">
          <h2>Objective and Rules</h2>
          <p>Maximise your payoff, measured in <b>${CONFIG.unit}</b>. You play the startup. Nature and the incumbent respond after your choice.</p>
          <ul class="how">
            <li><span class="n">1</span><b>You choose</b><br>Launch or Do Not Launch.</li>
            <li><span class="n">2</span><b>Nature decides</b><br>If you launch, demand is <b>High (${pH}%)</b> or <b>Low (${pL}%)</b>.</li>
            <li><span class="n">3</span><b>Incumbent reacts</b><br>Start a Price War or Accommodate.</li>
            <li><span class="n">4</span><b>Payoffs</b><br>Both players receive their payoffs.</li>
          </ul>
        </div>
      </div>
    </section>`;
  renderModes();
  document.getElementById("labBtn").onclick = () => { state.stage = 7; render(); window.scrollTo(0, 0); };
  document.getElementById("startBtn").onclick = () => { state.stage = 9; render(); window.scrollTo(0, 0); };
  document.getElementById("rulesBtn").onclick = () => {
    const box = document.getElementById("rules");
    box.hidden = !box.hidden;
    document.getElementById("rulesBtn").textContent = box.hidden ? "How to play" : "Hide rules"; };
}

function stageHead(n, title, cls = "") {
  return `<div class="stagehead"><span class="badge ${cls}">STAGE ${n}</span><h2>${title}</h2></div>${seriesOn() && n === 2 ? `<p class="meta">Market ${state.series.k} of ${state.series.n}</p>` : ""}`;
}
function renderStartup() {
  const p = CONFIG.payoffs.noLaunch;
  app.innerHTML = `
    <div class="card">
      ${stageHead(2, "Your decision", "s")}
      ${roleNote("startup")}<p>Should the Startup launch the product? Pick a path.</p>
      <div class="decide">
        <button class="dcard" id="launchBtn"><span class="dico">${ICONS.rocket}</span><b>Launch Product</b>
          <span class="d">Enter the market. Nature then decides demand, and the incumbent reacts.</span><em>High risk, high reward</em></button>
        <button class="dcard gold" id="noLaunchBtn"><span class="dico">${ICONS.stay}</span><b>Do Not Launch</b>
          <span class="d">Stay out. The game ends now with a certain payoff of <b>${p.startup}</b> for you and <b>${p.incumbent}</b> for the incumbent (${CONFIG.unit}).</span><em>Play it safe</em></button>
      </div>
    </div>`;
  document.getElementById("launchBtn").onclick = () => { state.launch = true; state.stage = 3; render(); };
  document.getElementById("noLaunchBtn").onclick = () => { state.launch = false; state.stage = 5; render(); };
}

function renderNature() {
  const pH = (CONFIG.pHigh * 100).toFixed(0);
  const pL = (CONFIG.pLow * 100).toFixed(0);
  app.innerHTML = `
    <div class="card">
      ${stageHead(3, "Nature's coin", "n")}
      <p>Nature decides market demand. Neither player controls it. The coin is weighted to match these probabilities.</p>
      <div class="prob-bar"><div class="hi" style="width:${pH}%">High ${pH}%</div><div class="lo" style="width:${pL}%">Low ${pL}%</div></div>
      <p><i>Why these probabilities:</i> ${CONFIG.probabilityReason}</p>
      <div class="stage"><div class="coin idle" id="coin">
        <div class="face h"><span>H</span><small>HIGH DEMAND</small></div>
        <div class="face t"><span>L</span><small>LOW DEMAND</small></div></div></div>
      <div class="narr" id="narr">Nature is waiting. Flip the coin to decide the size of the market.</div>
      <button class="btn" id="flipBtn">Flip Nature's Coin</button>
      <label class="voice"><input type="checkbox" id="voiceBox"> Read the narration aloud</label>
      <div id="natureResult"></div>
    </div>`;
  document.getElementById("flipBtn").onclick = flipNature;
  if (!window.speechSynthesis || typeof SpeechSynthesisUtterance === "undefined") {
    const vb = document.getElementById("voiceBox"); vb.disabled = true;
    vb.parentElement.append(" (not supported in this browser)");
  }
}

const sleep = ms => new Promise(r => setTimeout(r, ms));
function speakText(text) {
  return new Promise(res => {
    const ss = window.speechSynthesis;
    if (!ss || typeof SpeechSynthesisUtterance === "undefined") { res(); return; }
    const u = new SpeechSynthesisUtterance(text);
    const vs = ss.getVoices ? ss.getVoices() : [];
    const v = vs.find(x => x.lang === "en-IN") || vs.find(x => /^en/i.test(x.lang));
    if (v) { u.voice = v; u.lang = v.lang; } else u.lang = "en-US";
    let done = false;
    const fin = () => { if (!done) { done = true; res(); } };
    u.onend = fin; u.onerror = fin;
    setTimeout(fin, text.length * 90 + 2000);   // safety net: some browsers never fire onend
    ss.speak(u);                                // queued, never cancels the previous line
  });
}
async function narrate(text, speak) {
  const el = document.getElementById("narr"); if (!el) return;
  el.textContent = "";
  const talk = speak ? speakText(text) : Promise.resolve();   // voice starts together with the typing
  for (const ch of text) { if (!document.getElementById("narr")) break; el.textContent += ch; await sleep(18); }
  await talk;
}

async function flipNature() {
  const r = Math.random();
  state.demand = r < CONFIG.pHigh ? "High" : "Low";
  const speak = document.getElementById("voiceBox").checked;
  SFX.flip();
  document.getElementById("flipBtn").disabled = true;
  const coin = document.getElementById("coin");
  coin.classList.remove("idle");
  const deg = state.demand === "High" ? 1800 : 1980;
  coin.animate([
    { transform: "translateY(0px) rotateY(0deg)" },
    { transform: `translateY(-60px) rotateY(${deg / 2}deg)`, offset: 0.5 },
    { transform: `translateY(0px) rotateY(${deg}deg)` }
  ], { duration: 2600, easing: "ease-in-out", fill: "forwards" });
  await narrate("Nature steps forward and tosses the coin high into the air...", speak);
  if (!speak) await sleep(1700);
  if (state.stage !== 3 || !document.getElementById("natureResult")) return;
  await narrate(`It lands. Random draw ${r.toFixed(3)}. Below ${CONFIG.pHigh} means High, so this is ${state.demand.toUpperCase()} demand.`, speak);
  const nr = document.getElementById("natureResult"); if (!nr) return;
  nr.innerHTML = `
    <div class="result-box">
      <span class="demand-tag ${state.demand}">${state.demand.toUpperCase()} DEMAND</span>
      <p>${state.demand === "High" ? "A big market. There is room for both firms." : "A small market. Every rupee is contested."}</p>
      <button class="btn alt" id="toIncBtn">Continue to the Incumbent</button>
    </div>`;
  document.getElementById("toIncBtn").onclick = () => { if (window.speechSynthesis) speechSynthesis.cancel(); state.stage = 4; render(); };
}

function renderNoLaunchOutcome() {
  recordRound();
  const p = CONFIG.payoffs.noLaunch;
  const v = verdictFor(p.startup);
  app.innerHTML = `
    <div class="card">
      ${stageHead(5, "Final outcome")}
      ${verdictHTML(v)}
      <p>You chose <b>Do Not Launch</b>. The game ends with no market entry.</p>
      <div class="pay"><span class="s">Startup<b data-count="${p.startup}">${p.startup}</b></span><span class="i">Incumbent<b data-count="${p.incumbent}">${p.incumbent}</b></span><span class="u">Unit: ${CONFIG.unit}</span></div>
      ${againBtnHTML()}
    </div>`;
  bindAgain(); countUps(app); playVerdictFx(v);
}

function renderIncumbent() {
  const cpu = state.mode === "cpu";
  const best = bestResponse(state.demand.toLowerCase()) === "War" ? "Price War" : "Accommodate";
  app.innerHTML = `
    <div class="card">
      ${stageHead(4, "Incumbent's decision", "i")}
      ${cpu ? `<div class="role inc">The computer plays the Incumbent, using the rational best response.</div>` : roleNote("inc")}
      <p>The startup has launched. The incumbent observes market demand:</p>
      <span class="demand-tag ${state.demand}">${state.demand.toUpperCase()} DEMAND</span>
      ${cpu ? `<p id="cpuMsg">The computer is choosing its response...</p>` : `<p>Now choose the incumbent's response.</p>
      <div class="decide">
        <button class="dcard inc" id="warBtn"><span class="dico">${ICONS.war}</span><b>Start Price War</b><span class="d">Slash prices and fight the newcomer for every customer.</span><em>Fight</em></button>
        <button class="dcard" id="accBtn"><span class="dico">${ICONS.peace}</span><b>Accommodate</b><span class="d">Share the market and let the startup in.</span><em>Coexist</em></button>
      </div>`}
    </div>`;
  if (cpu) {
    setTimeout(() => { const el = document.getElementById("cpuMsg"); if (state.stage === 4 && el) el.innerHTML = `The computer chose: <b>${best}</b>.`; }, 900);
    setTimeout(() => { if (state.stage !== 4) return; state.response = best; state.stage = 5; render(); window.scrollTo(0, 0); }, 2200);
    return;
  }
  document.getElementById("warBtn").onclick = () => { state.response = "Price War"; state.stage = 5; render(); };
  document.getElementById("accBtn").onclick = () => { state.response = "Accommodate"; state.stage = 5; render(); };
}

function outcomeKey() {
  return (state.demand === "High" ? "high" : "low") + (state.response === "Price War" ? "War" : "Accommodate");
}

function renderOutcome() {
  recordRound();
  const key = outcomeKey();
  const p = CONFIG.payoffs[key];
  const v = verdictFor(p.startup);
  app.innerHTML = `
    <div class="card">
      ${stageHead(5, "Final outcome")}
      ${verdictHTML(v)}
      <div class="pay"><span class="s">Startup<b data-count="${p.startup}">${p.startup}</b></span><span class="i">Incumbent<b data-count="${p.incumbent}">${p.incumbent}</b></span><span class="u">Unit: ${CONFIG.unit}</span></div>
      <table class="summary">
        <tr><td>Startup's decision</td><td>Launch Product</td></tr>
        <tr><td>Market demand (Nature)</td><td>${state.demand}</td></tr>
        <tr><td>Incumbent's decision</td><td>${state.response}</td></tr>
        <tr><td>Terminal outcome</td><td>Launch, ${state.demand}, ${state.response}</td></tr>
      </table>
      <div class="result-box">
        <p>${state.demand} demand and the incumbent chose to ${state.response === "Price War" ? "fight with a price war" : "accommodate the entrant"}, so the startup earns <b>${p.startup}</b> and the incumbent earns <b>${p.incumbent}</b> (${CONFIG.unit}).</p>
      </div>
      ${againBtnHTML()}
    </div>`;
  bindAgain(); countUps(app); playVerdictFx(v, key === "highAccommodate");
}

function treeSVG() {
  const P = CONFIG.payoffs;
  const path = new Set();
  let finalKey = null;
  if (state.launch === false) { path.add("noLaunch"); finalKey = "noLaunch"; }
  else if (state.launch === true) {
    path.add("launch");
    if (state.demand) path.add("dem" + state.demand);
    if (state.demand && state.response) { finalKey = outcomeKey(); path.add(finalKey); }
  }
  const pH = CONFIG.pHigh, pL = CONFIG.pLow;
  const f = x => Number(x.toFixed(2));
  const rH = bestResponse("high"), rL = bestResponse("low");
  const sH = P["high" + rH], sL = P["low" + rL];
  const natS = f(pH * sH.startup + pL * sL.startup);
  const natI = f(pH * sH.incumbent + pL * sL.incumbent);

  const cut = new Set([
    "high" + (rH === "War" ? "Accommodate" : "War"),
    "low" + (rL === "War" ? "Accommodate" : "War")
  ]);
  const cutPos = { highWar: [625, 40], highAccommodate: [625, 152], lowWar: [625, 240], lowAccommodate: [625, 352] };

  const on = id => path.has(id) ? "on" : "";
  const edge = (id, x1, y1, x2, y2, label, lx, ly) =>
    `<line class="edge ${on(id)} ${cut.has(id) ? "cut" : ""}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>` +
    `<text class="lbl" x="${lx}" y="${ly}" text-anchor="middle">${label}</text>`;
  const term = (key, y) =>
    `<text class="term ${finalKey === key ? "on" : ""}" x="728" y="${y + 5}">(${P[key].startup}, ${P[key].incumbent})</text>`;
  const nv = (x, y, t) => `<text class="nv" x="${x}" y="${y}" text-anchor="middle">${t}</text>`;
  const nodeVals =
    nv(520, 132, `(${sH.startup}, ${sH.incumbent})`) +
    nv(520, 332, `(${sL.startup}, ${sL.incumbent})`) +
    nv(300, 240, `Nature: (${natS}, ${natI})`) +
    nv(80, 298, `Launch ${natS} vs ${P.noLaunch.startup}`);
  const pruneText = [...cut].map(id =>
    `<text class="cut-lbl" x="${cutPos[id][0]}" y="${cutPos[id][1]}" text-anchor="middle">${id.endsWith("War") ? "pruned: non-credible threat" : "pruned: not optimal"}</text>`
  ).join("");

  return `<svg viewBox="0 0 900 480" xmlns="http://www.w3.org/2000/svg">
    ${edge("launch", 80, 240, 300, 200, "Launch", 175, 205)}
    ${edge("noLaunch", 80, 240, 720, 440, "Do Not Launch", 300, 365)}
    ${edge("demHigh", 300, 200, 520, 100, `High (p=${pH})`, 385, 130)}
    ${edge("demLow", 300, 200, 520, 300, `Low (p=${pL})`, 385, 275)}
    ${edge("highWar", 520, 100, 720, 55, "Price War", 625, 62)}
    ${edge("highAccommodate", 520, 100, 720, 135, "Accommodate", 625, 128)}
    ${edge("lowWar", 520, 300, 720, 255, "Price War", 625, 262)}
    ${edge("lowAccommodate", 520, 300, 720, 335, "Accommodate", 625, 328)}
    <circle cx="80" cy="240" r="16" fill="#38bdf8"/>
    <text class="nlbl" x="80" y="278" text-anchor="middle">Startup</text>
    <rect x="285" y="185" width="30" height="30" fill="#a78bfa"/>
    <text class="nlbl" x="300" y="170" text-anchor="middle">Nature</text>
    <circle cx="520" cy="100" r="16" fill="#f87171"/>
    <text class="nlbl" x="520" y="75" text-anchor="middle">Incumbent</text>
    <circle cx="520" cy="300" r="16" fill="#f87171"/>
    <text class="nlbl" x="520" y="275" text-anchor="middle">Incumbent</text>
    ${term("highWar", 55)}${term("highAccommodate", 135)}${term("lowWar", 255)}${term("lowAccommodate", 335)}${term("noLaunch", 440)}${nodeVals}${pruneText}
  </svg>`;
}

function bestResponse(d) {
  const P = CONFIG.payoffs;
  const war = P[d + "War"].incumbent, acc = P[d + "Accommodate"].incumbent;
  return war > acc ? "War" : "Accommodate";
}

function euCard() {
  const P = CONFIG.payoffs, pH = CONFIG.pHigh, pL = CONFIG.pLow;
  const rH = bestResponse("high"), rL = bestResponse("low");
  const sH = P["high" + rH], sL = P["low" + rL];
  const nameH = rH === "War" ? "Price War" : "Accommodate";
  const nameL = rL === "War" ? "Price War" : "Accommodate";
  const euLaunch = pH * sH.startup + pL * sL.startup;
  const euNo = P.noLaunch.startup;
  const incEU = pH * sH.incumbent + pL * sL.incumbent;
  const f = x => Number(x.toFixed(2));
  const choice = euLaunch > euNo ? "Launch" : euLaunch < euNo ? "Do Not Launch" : "Indifferent";
  return `<div class="card">
    <h2>Expected Utility (Backward Induction)</h2>
    <div class="eu">
      <div class="hd">Step 1: Incumbent's best response (compare incumbent payoffs)</div>
      High demand: War = ${P.highWar.incumbent}, Accommodate = ${P.highAccommodate.incumbent} → <b>${nameH}</b><br>
      Low demand: War = ${P.lowWar.incumbent}, Accommodate = ${P.lowAccommodate.incumbent} → <b>${nameL}</b>
      <div class="hd">Step 2: Startup's expected utility of Launch</div>
      EU(Launch) = ${pH} × ${sH.startup} + ${pL} × ${sL.startup} = <b>${f(euLaunch)}</b>
      <div class="hd">Step 3: Compare with Do Not Launch</div>
      EU(Do Not Launch) = <b>${euNo}</b><br>
      ${f(euLaunch)} vs ${euNo} → Startup should <b>${choice}</b>
      <div class="hd">Step 4: Incumbent's expected payoff under SPNE</div>
      ${pH} × ${sH.incumbent} + ${pL} × ${sL.incumbent} = <b>${f(incEU)}</b>
      <div class="hd">SPNE</div>
      (${choice}; if High → ${nameH}; if Low → ${nameL})
    </div></div>`;
}

function pathKey() {
  return state.launch === false ? "noLaunch" : outcomeKey();
}

function resetGame() {
  state.stage = 1; state.launch = null; state.demand = null; state.response = null;
  render(); window.scrollTo(0, 0);
}

function paretoText(P, pH, pL, rH, rL, euLaunch) {
  const f = x => Number(x.toFixed(2));
  const incEU = f(pH * P["high" + rH].incumbent + pL * P["low" + rL].incumbent);
  const best = P.highAccommodate.startup + P.highAccommodate.incumbent;
  const eq = `<p><b>Equilibrium (SPNE) expected payoffs:</b> (${f(euLaunch)}, ${incEU}). The actual payoff depends on Nature's draw.</p>`;
  const eff = `<p><b>Pareto-efficient outcome with the highest joint payoff:</b> High demand with Accommodate gives (${P.highAccommodate.startup}, ${P.highAccommodate.incumbent}), a joint payoff of <b>${best}</b>, the highest of all five outcomes.</p>`;

  if (state.launch === false) {
    const j = P.noLaunch.startup + P.noLaunch.incumbent;
    return eff + eq + `<p><b>Your outcome:</b> Do Not Launch gives (${P.noLaunch.startup}, ${P.noLaunch.incumbent}), a joint payoff of ${j}, which is below ${best}. Staying out is still Pareto efficient (the incumbent's ${P.noLaunch.incumbent} beats its ${P.highAccommodate.incumbent} at the best outcome, so the startup cannot be helped without hurting the incumbent), but it gives up the gains from entry, so the total payoff is lower.</p>`;
  }
  if (state.demand === "High") {
    const p = P.highAccommodate;
    return eff + eq + `<p><b>Your demand: High.</b> In the SPNE the incumbent accommodates, reaching the efficient outcome (${p.startup}, ${p.incumbent}). ${state.response === "Accommodate"
      ? "You reached it."
      : `You played Price War instead, giving (${P.highWar.startup}, ${P.highWar.incumbent}), a joint payoff of ${P.highWar.startup + P.highWar.incumbent}, which is below ${best}.`}</p>`;
  }
  const w = P.lowWar, a = P.lowAccommodate;
  return eff + eq + `<p><b>Your demand: Low.</b> In the SPNE the incumbent fights, giving (${w.startup}, ${w.incumbent}), a joint payoff of ${w.startup + w.incumbent}, far below ${best}. ${state.response === "Price War"
    ? `You reached this SPNE outcome. Both players would have preferred that the startup stayed out, since (${P.noLaunch.startup}, ${P.noLaunch.incumbent}) beats (${w.startup}, ${w.incumbent}) for both. This is the inefficiency of the equilibrium.`
    : `You played Accommodate instead, giving (${a.startup}, ${a.incumbent}), a joint payoff of ${a.startup + a.incumbent}, which is higher than the war, but the incumbent would not choose it.`}</p>`;
}

function renderAnalysis() {
  const P = CONFIG.payoffs, pH = CONFIG.pHigh, pL = CONFIG.pLow;
  const key = pathKey();
  const rH = bestResponse("high"), rL = bestResponse("low");
  const euLaunch = pH * P["high" + rH].startup + pL * P["low" + rL].startup;
  const spneStart = euLaunch > P.noLaunch.startup ? "Launch" : "Do Not Launch";
  const userStart = state.launch ? "Launch" : "Do Not Launch";
  const mark = ok => ok ? `<span class="ok">Matches SPNE</span>` : `<span class="no">Deviates from SPNE</span>`;

  let rows = `<tr><td>Startup's decision</td><td>${userStart}</td><td>${spneStart}</td><td>${mark(userStart === spneStart)}</td></tr>`;
  if (state.launch) {
    const best = bestResponse(state.demand.toLowerCase());
    const userResp = state.response === "Price War" ? "War" : "Accommodate";
    const nm = r => r === "War" ? "Price War" : "Accommodate";
    rows += `<tr><td>Incumbent's decision (${state.demand} demand)</td><td>${nm(userResp)}</td><td>${nm(best)}</td><td>${mark(userResp === best)}</td></tr>`;
  }

  const p = P[key];
  const ex = (CONFIG.explanations || {})[key];
  const explain = ex
    ? `<h3>Why this outcome occurred</h3><p>${ex.why}</p>
       <h3>Were the decisions rational?</h3><p>${ex.rational}</p>
       <h3>Comparison with the equilibrium</h3><p>${ex.vsSPNE}</p>`
    : `<p><i>Explanation text for this path has not been added to config.js yet.</i></p>`;

  app.innerHTML = `
    <div class="card">
      <div class="stagehead"><span class="badge">STAGE 6</span><h2>Game theory analysis</h2></div>
      <p>Your outcome: <b>${key}</b> → Startup <b>${p.startup}</b>, Incumbent <b>${p.incumbent}</b> (${CONFIG.unit})</p>
      <table class="cmp">
        <tr><th>Decision</th><th>Your choice</th><th>SPNE choice</th><th>Result</th></tr>
        ${rows}
      </table>
      ${explain}
    </div>
    <div class="card">
      <h2>Theoretical Equilibrium (SPNE)</h2>
      <p>Startup: <b>${spneStart}</b>. Incumbent: <b>${rH === "War" ? "Price War" : "Accommodate"}</b> if High, <b>${rL === "War" ? "Price War" : "Accommodate"}</b> if Low.</p>
      <p>EU(Launch) = <b>${Number(euLaunch.toFixed(2))}</b> vs EU(Do Not Launch) = <b>${P.noLaunch.startup}</b>.</p>
      <h3>Pareto efficiency vs equilibrium outcome</h3>
      <div class="pareto">
        ${paretoText(P, pH, pL, rH, rL, euLaunch)}
      </div>
      <h3>Non-credible threat (pruned by backward induction)</h3>
      <p>The incumbent could threaten a price war under High demand to scare the startup out. But when High demand actually occurs, Price War pays it <b>${P.highWar.incumbent}</b> against <b>${P.highAccommodate.incumbent}</b> for Accommodate, so it would not carry out the threat. The threat is not credible and is pruned from the tree. Under Low demand, Price War pays <b>${P.lowWar.incumbent}</b> against <b>${P.lowAccommodate.incumbent}</b>, so that threat is credible.</p>
      <button class="btn" id="restartBtn">Restart game</button>
      <button class="btn alt" id="labBtn2">Open the Lab</button>
    </div>`;
  document.getElementById("restartBtn").onclick = resetGame;
  document.getElementById("labBtn2").onclick = () => { state.stage = 7; render(); window.scrollTo(0, 0); };
}

render();
// ---------- Series: several independent markets, one cumulative score ----------
function seriesOn() { return state.series.n > 1; }
function recordRound() {
  const s = state.series;
  if (!seriesOn() || s.recorded) return;
  const p = state.launch === false ? CONFIG.payoffs.noLaunch : CONFIG.payoffs[outcomeKey()];
  s.log.push({ launch: state.launch !== false, demand: state.launch === false ? "-" : state.demand, resp: state.launch === false ? "-" : state.response, s: p.startup, i: p.incumbent });
  s.recorded = true;
}
function seriesTotals() {
  const L = state.series.log;
  return { s: L.reduce((a, x) => a + x.s, 0), i: L.reduce((a, x) => a + x.i, 0), launches: L.filter(x => x.launch).length };
}
function seriesBoard() {
  const s = state.series, t = seriesTotals();
  return `<div class="pay"><span>Market<b>${s.k}/${s.n}</b></span><span class="s">Startup total<b>${t.s}</b></span><span class="i">Incumbent total<b>${t.i}</b></span></div>`;
}
function againBtnHTML() {
  if (!seriesOn()) return `<button class="btn" id="againBtn">Play again</button>`;
  const s = state.series;
  return seriesBoard() + `<button class="btn" id="againBtn">${s.k < s.n ? `Next market (${s.k + 1} of ${s.n})` : "See series summary"}</button>`;
}
function bindAgain() {
  document.getElementById("againBtn").onclick = () => {
    if (seriesOn()) { seriesNext(); return; }
    state.stage = 1; state.launch = null; state.demand = null; state.response = null; render();
  };
}
function seriesNext() {
  const s = state.series;
  if (s.k < s.n) {
    s.k++; s.recorded = false; state.maxStage = 0;
    state.launch = null; state.demand = null; state.response = null;
    state.stage = 2;
  } else state.stage = 8;
  render(); window.scrollTo(0, 0);
}
function seriesLossChance(n) {   // exact chance of a net loss if the Startup launches in all n markets
  const P = CONFIG.payoffs, p = CONFIG.pHigh;
  const sH = P["high" + bestResponse("high")].startup, sL = P["low" + bestResponse("low")].startup;
  const C = (a, k) => { let r = 1; for (let i = 1; i <= k; i++) r = r * (a - k + i) / i; return r; };
  let pr = 0;
  for (let k = 0; k <= n; k++) if (k * sH + (n - k) * sL < 0) pr += C(n, k) * Math.pow(p, k) * Math.pow(1 - p, n - k);
  return pr;
}
function renderSeriesSummary() {
  const P = CONFIG.payoffs, p = CONFIG.pHigh, s = state.series, t = seriesTotals();
  const f = x => Number(x.toFixed(2));
  const eu = p * P["high" + bestResponse("high")].startup + (1 - p) * P["low" + bestResponse("low")].startup;
  const exp = t.launches * eu + (s.n - t.launches) * P.noLaunch.startup;
  app.innerHTML = `<div class="card">
    <div class="stagehead"><h2>Series summary</h2></div>
    <div class="pay"><span class="s">Startup total<b>${t.s}</b></span><span class="i">Incumbent total<b>${t.i}</b></span><span class="u">Unit: ${CONFIG.unit}</span></div>
    <table class="cmp"><tr><th>#</th><th>Startup</th><th>Demand</th><th>Incumbent</th><th>Payoff (S, I)</th></tr>
    ${s.log.map((x, k) => `<tr><td>${k + 1}</td><td>${x.launch ? "Launch" : "Stay out"}</td><td>${x.demand}</td><td>${x.resp}</td><td>(${x.s}, ${x.i})</td></tr>`).join("")}</table>
    <div class="result-box">
      <p>Each market was a fresh, independent copy of the same game, so the equilibrium in each one is unchanged. Your Startup total was <b>${t.s}</b>. For the choices you made, the expected total was <b>${f(exp)}</b> (${t.launches} launch${t.launches === 1 ? "" : "es"} × ${f(eu)}, plus 0 for each time you stayed out). The gap is luck from Nature's draws, not the quality of your decisions.</p>
      <p>Launching in all ${s.n} markets has the highest expected total, <b>${f(s.n * eu)}</b>, but the chance of finishing with a net loss would still be <b>${f(seriesLossChance(s.n) * 100)}%</b>. A risk-neutral expected-utility model does not price in that risk.</p>
    </div>
    <button class="btn" id="seriesAgain">Play again</button>
    <button class="btn alt" id="seriesLab">Open the Lab</button></div>`;
  document.getElementById("seriesAgain").onclick = resetGame;
  document.getElementById("seriesLab").onclick = () => { state.stage = 7; render(); window.scrollTo(0, 0); };
}
function renderSeriesSetup() {
  const opts = [
    { n: 1, ico: "one", name: "One market", desc: "A single play of the game." },
    { n: 3, ico: "three", name: "Series of 3", desc: "Three independent markets. Your scores add up." },
    { n: 5, ico: "five", name: "Series of 5", desc: "Five independent markets. Your scores add up." }
  ];
  const modeName = MODES.find(m => m.id === state.mode).name;
  app.innerHTML = `<div class="card">
    <div class="stagehead"><h2>How many markets do you want to play?</h2></div>
    <p class="meta">Mode: ${modeName}</p>
    <p>In a series, every market is a fresh, independent copy of the same game, and your payoffs add up. The equilibrium in each market does not change.</p>
    <div class="modes" id="lens">${opts.map(o => `<button class="mode" data-n="${o.n}"><span class="mi">${ICONS[o.ico]}</span><b>${o.name}</b><span>${o.desc}</span></button>`).join("")}</div>
    <button class="btn ghost" id="setupBack">Back</button></div>`;
  app.querySelectorAll("#lens .mode").forEach(b => b.onclick = () => {
    state.seriesLen = +b.dataset.n;
    state.series = { n: state.seriesLen, k: 1, log: [], recorded: false };
    state.launch = null; state.demand = null; state.response = null;
    state.stage = 2; render(); window.scrollTo(0, 0);
  });
  document.getElementById("setupBack").onclick = () => { state.stage = 1; render(); window.scrollTo(0, 0); };
}

// ---------- Arcade background: drifting coins ----------
(function () {
  for (let i = 0; i < 14; i++) {
    const c = document.createElement("i"), s = 14 + Math.random() * 26;
    c.className = "drift";
    c.style.cssText = `left:${Math.random() * 100}vw;width:${s}px;height:${s}px;animation-duration:${14 + Math.random() * 18}s;animation-delay:${-Math.random() * 30}s`;
    document.body.appendChild(c);
  }
})();
