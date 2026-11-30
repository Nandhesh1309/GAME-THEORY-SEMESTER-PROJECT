/* extras.js
   1) Decoration for the empty screen edges (glowing orbs, floating payoffs, faint payoff matrices)
   2) A live side panel: journey, payoffs, expected utility and a mini game tree           */

const SIDE_STAGES = [2, 3, 4, 5, 6];   // stages where the side panel is shown
const REVEAL_FROM_STAGE = 5;           // expected utility + pruned branches unlock here (set to 2 to show them always)

/* ---------------------------------------------------------------- decoration */
function buildDecor() {
  const box = document.getElementById("decor");
  if (!box) return;
  const P = CONFIG.payoffs;
  const items = [];
  Object.values(P).forEach(p => items.push(`(${p.startup}, ${p.incumbent})`));
  Object.values(P).forEach(p => { items.push(String(p.startup)); items.push(String(p.incumbent)); });
  items.push(`p=${CONFIG.pHigh}`, `p=${CONFIG.pLow}`, "SPNE", "EU", "NE");

  let html = `<i class="orb o1"></i><i class="orb o2"></i><i class="orb o3"></i><i class="orb o4"></i><i class="orb o5"></i>`;

  items.forEach((t, i) => {
    const left = i % 2 === 0;                                   // alternate left / right edge
    const x = left ? 1 + Math.random() * 12 : 87 + Math.random() * 11;
    const y = 4 + ((i * 53) % 90);
    const size = 16 + Math.round(Math.random() * 20);
    const dur = 16 + Math.round(Math.random() * 16);
    const delay = -Math.round(Math.random() * dur);
    const neg = t.includes("-");
    const col = neg ? "var(--pink)" : (i % 3 === 0 ? "var(--gold)" : "var(--cyan)");
    html += `<span class="fnum" style="left:${x.toFixed(1)}%;top:${y}%;font-size:${size}px;color:${col};animation-duration:${dur}s;animation-delay:${delay}s">${t}</span>`;
  });

  const matrix = (cls, demand) => {
    const w = P[demand + "War"], a = P[demand + "Accommodate"];
    return `<div class="mx ${cls}">
      <span></span><b>Price War</b><b>Accommodate</b>
      <b>${demand === "high" ? "High" : "Low"}</b><span>(${w.startup}, ${w.incumbent})</span><span>(${a.startup}, ${a.incumbent})</span>
    </div>`;
  };
  html += matrix("mxl", "high") + matrix("mxr", "low");
  box.innerHTML = html;
}

/* ---------------------------------------------------------------- side panel */
const SIDE_ROWS = [
  ["noLaunch", "Do not launch"],
  ["highWar", "High · Price War"],
  ["highAccommodate", "High · Accommodate"],
  ["lowWar", "Low · Price War"],
  ["lowAccommodate", "Low · Accommodate"]
];

function sideJourney() {
  const st = state.stage, skipped = state.launch === false;
  const startup = state.launch === true ? "Launch" : skipped ? "Do not launch" : st === 2 ? "Deciding…" : "—";
  const nature = skipped ? "Not played" : state.demand ? state.demand + " demand" : st === 3 ? "Rolling…" : "—";
  const inc = skipped ? "Not played" : state.response ? state.response : st === 4 ? "Deciding…" : "—";
  const row = (n, who, val, active, cls) =>
    `<div class="jrow ${active ? "now" : ""}"><span class="jn">${n}</span><span class="jw">${who}</span><span class="jv ${cls}">${val}</span></div>`;
  return `<div class="side-card"><h4>Your journey</h4>
    ${row(1, "Startup", startup, st === 2, state.launch === true ? "g" : skipped ? "p" : "")}
    ${row(2, "Nature", nature, st === 3, state.demand ? (state.demand === "High" ? "g" : "p") : "")}
    ${row(3, "Incumbent", inc, st === 4, state.response ? "g" : "")}
  </div>`;
}

function sidePayoffs() {
  const P = CONFIG.payoffs;
  const done = state.stage >= 5 && (state.launch === false || (state.demand && state.response));
  const played = done ? pathKey() : null;
  const rows = SIDE_ROWS.map(([key, name]) => {
    let dim = false;
    if (state.launch === false) dim = key !== "noLaunch";
    else if (state.launch === true) {
      if (key === "noLaunch") dim = true;
      else if (state.demand && !key.startsWith(state.demand.toLowerCase())) dim = true;
      else if (state.response && key !== outcomeKey()) dim = true;
    }
    const p = P[key];
    return `<div class="prow ${key === played ? "hit" : ""} ${dim ? "dim" : ""}">
      <span>${name}</span><span class="pv"><b class="${p.startup < 0 ? "neg" : "s"}">${p.startup}</b>, <b class="i">${p.incumbent}</b></span></div>`;
  }).join("");
  return `<div class="side-card"><h4>Payoffs <small>(Startup, Incumbent) in ${CONFIG.unit}</small></h4>${rows}
    <p class="smeta">Chance of demand: High ${CONFIG.pHigh} · Low ${CONFIG.pLow}</p></div>`;
}

function sideEU() {
  if (state.stage < REVEAL_FROM_STAGE)
    return `<div class="side-card locked"><h4>Expected utility</h4><p class="smeta">Unlocks after the outcome, so it does not give away the best move while you are still deciding.</p></div>`;
  const P = CONFIG.payoffs, pH = CONFIG.pHigh, pL = CONFIG.pLow;
  const rH = bestResponse("high"), rL = bestResponse("low");
  const sH = P["high" + rH], sL = P["low" + rL];
  const f = x => Number(x.toFixed(2));
  const eu = pH * sH.startup + pL * sL.startup, no = P.noLaunch.startup;
  const nm = r => (r === "War" ? "Price War" : "Accommodate");
  const best = eu > no ? "Launch" : eu < no ? "Do not launch" : "Indifferent";
  const max = Math.max(Math.abs(eu), Math.abs(no), 1);
  const bar = (label, v) => `<div class="eurow"><span>${label}</span><div class="eubar"><i class="${v < 0 ? "neg" : ""}" style="width:${Math.max(4, Math.abs(v) / max * 100)}%"></i></div><b>${f(v)}</b></div>`;
  return `<div class="side-card"><h4>Expected utility</h4>
    ${bar("Launch", eu)}${bar("Stay out", no)}
    <p class="smeta">EU(Launch) = ${pH} × ${sH.startup} + ${pL} × ${sL.startup} = <b>${f(eu)}</b></p>
    <p class="smeta">SPNE: <b>${best}</b>; High → ${nm(rH)}, Low → ${nm(rL)}</p></div>`;
}

function sideTree() {
  const P = CONFIG.payoffs, reveal = state.stage >= REVEAL_FROM_STAGE;
  const on = new Set();
  if (state.launch === false) on.add("noLaunch");
  else if (state.launch === true) {
    on.add("launch");
    if (state.demand) on.add("dem" + state.demand);
    if (state.demand && state.response) on.add(outcomeKey());
  }
  const cut = new Set();
  if (reveal) {
    cut.add("high" + (bestResponse("high") === "War" ? "Accommodate" : "War"));
    cut.add("low" + (bestResponse("low") === "War" ? "Accommodate" : "War"));
  }
  const line = (id, x1, y1, x2, y2) =>
    `<line class="edge ${on.has(id) ? "on" : ""} ${cut.has(id) ? "cut" : ""}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`;
  const term = (key, label, y) => {
    const p = P[key];
    return `<text class="term sm ${on.has(key) ? "on" : ""}" x="234" y="${y + 4}">${label} (${p.startup}, ${p.incumbent})</text>`;
  };
  return `<div class="side-card"><h4>Game tree</h4>
  <svg class="mini-tree" viewBox="0 0 330 206" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Compact game tree">
    ${line("launch", 20, 92, 88, 68)}${line("noLaunch", 20, 92, 228, 190)}
    ${line("demHigh", 88, 68, 160, 36)}${line("demLow", 88, 68, 160, 100)}
    ${line("highWar", 160, 36, 228, 20)}${line("highAccommodate", 160, 36, 228, 52)}
    ${line("lowWar", 160, 100, 228, 84)}${line("lowAccommodate", 160, 100, 228, 116)}
    <text class="lbl sm" x="46" y="70" text-anchor="middle">Launch</text>
    <text class="lbl sm" x="112" y="152" text-anchor="middle">Don't launch</text>
    <text class="lbl sm" x="116" y="44" text-anchor="middle">High</text>
    <text class="lbl sm" x="112" y="100" text-anchor="middle">Low</text>
    <circle cx="20" cy="92" r="7" fill="#38bdf8"/><text class="nlbl sm" x="20" y="112" text-anchor="middle">Startup</text>
    <rect x="82" y="62" width="12" height="12" fill="#a78bfa"/><text class="nlbl sm" x="88" y="87" text-anchor="middle">Nature</text>
    <circle cx="160" cy="36" r="6" fill="#f87171"/><circle cx="160" cy="100" r="6" fill="#f87171"/>
    <text class="nlbl sm" x="160" y="22" text-anchor="middle">Inc.</text><text class="nlbl sm" x="160" y="118" text-anchor="middle">Inc.</text>
    ${term("highWar", "War", 20)}${term("highAccommodate", "Acc.", 52)}
    ${term("lowWar", "War", 84)}${term("lowAccommodate", "Acc.", 116)}${term("noLaunch", "Skip", 190)}
  </svg>
  <p class="smeta">Gold = the path you played.${reveal ? " Dashed = branches pruned by backward induction." : ""}</p></div>`;
}

function sideSeries() {
  if (typeof seriesOn !== "function" || !seriesOn()) return "";
  const s = state.series, t = seriesTotals();
  return `<div class="side-card"><h4>Series score</h4>
    <div class="jrow"><span class="jw">Market</span><span class="jv g">${s.k} / ${s.n}</span></div>
    <div class="jrow"><span class="jw">Startup total</span><span class="jv g">${t.s}</span></div>
    <div class="jrow"><span class="jw">Incumbent total</span><span class="jv">${t.i}</span></div></div>`;
}

function updateSide() {
  const side = document.getElementById("side");
  if (!side) return;
  const show = SIDE_STAGES.includes(state.stage);
  document.body.classList.toggle("has-side", show);
  side.innerHTML = show ? sideJourney() + sideSeries() + sidePayoffs() + sideEU() + sideTree() : "";
}

buildDecor();
updateSide();