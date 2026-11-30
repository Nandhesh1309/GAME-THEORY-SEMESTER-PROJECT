const LAB = { tab: "solve", p: CONFIG.pHigh };
const PL = CONFIG.payoffs;
const f2 = x => Number(x.toFixed(2));
const respKey = d => bestResponse(d);                       // "War" or "Accommodate"
const respName = k => (k === "War" ? "Price War" : "Accommodate");
function startupIf(kH, kL, p) { return p * PL["high" + kH].startup + (1 - p) * PL["low" + kL].startup; }
function euSpne(p) { return startupIf(respKey("high"), respKey("low"), p); }
function euWar(p) { return startupIf("War", "War", p); }
function breakEven(kH, kL) {
  const a = PL["high" + kH].startup, b = PL["low" + kL].startup;
  return (PL.noLaunch.startup - b) / (a - b);
}

function chart(series, o) {
  const W = 520, H = 260, m = 38, X = x => m + (x - o.x0) / (o.x1 - o.x0) * (W - m - 12), Y = y => H - m - (y - o.y0) / (o.y1 - o.y0) * (H - m - 14);
  const path = s => "M" + s.pts.map(q => X(q[0]).toFixed(1) + " " + Y(q[1]).toFixed(1)).join(" L");
  const mark = o.mark == null ? "" : `<line class="mark" x1="${X(o.mark)}" y1="${Y(o.y0)}" x2="${X(o.mark)}" y2="${Y(o.y1)}"/>`;
  return `<svg viewBox="0 0 ${W} ${H}" class="chart">
    <line class="axis" x1="${m}" y1="${Y(0)}" x2="${W - 12}" y2="${Y(0)}"/><line class="axis" x1="${m}" y1="${Y(o.y0)}" x2="${m}" y2="${Y(o.y1)}"/>
    ${mark}${series.map(s => `<path class="ln ${s.cls}" d="${path(s)}"/>`).join("")}
    <text class="tk" x="${m}" y="${H - 12}">${o.x0}</text><text class="tk" x="${W - 12}" y="${H - 12}" text-anchor="end">${o.x1}</text>
    <text class="tk" x="${m - 6}" y="${Y(o.y1) + 4}" text-anchor="end">${o.y1}</text><text class="tk" x="${m - 6}" y="${Y(o.y0)}" text-anchor="end">${o.y0}</text>
    <text class="tk" x="${(W + m) / 2}" y="${H - 2}" text-anchor="middle">${o.xl}</text></svg>
    <div class="legend">${series.map(s => `<span class="lg ${s.cls}">${s.name}</span>`).join("")}</div>`;
}

function renderLab() {
  app.innerHTML = `<div class="card"><h2>The Lab</h2>
    <p>Three experiments on the same model: change the odds, run many launches, and change what the Incumbent knows.</p>
    <div class="tabs">${[["solve", "Solve"], ["sim", "Simulate"], ["info", "Information"]].map(t => `<button class="tabbtn ${LAB.tab === t[0] ? "on" : ""}" data-t="${t[0]}">${t[1]}</button>`).join("")}</div>
    <div id="labBody"></div>
    <button class="btn alt" id="labBack">Back to the game</button></div>`;
  app.querySelectorAll(".tabbtn").forEach(b => b.onclick = () => { LAB.tab = b.dataset.t; renderLab(); });
  document.getElementById("labBack").onclick = () => { state.stage = 1; render(); window.scrollTo(0, 0); };
  ({ solve: labSolve, sim: labSim, info: labInfo })[LAB.tab]();
}

function labSolve() {
  const body = document.getElementById("labBody");
  body.innerHTML = `<h3>Change the probability of High demand</h3>
    <label class="sl">P(High) = <b id="pv"></b><input type="range" id="pS" min="0" max="1" step="0.01" value="${LAB.p}"></label>
    <div id="solveOut"></div>`;
  const draw = () => {
    const p = LAB.p, kH = respKey("high"), kL = respKey("low");
    const eu = euSpne(p), ew = euWar(p), be = breakEven(kH, kL), bw = breakEven("War", "War");
    document.getElementById("pv").textContent = f2(p);
    const pts = (fn) => Array.from({ length: 51 }, (_, i) => [i / 50, fn(i / 50)]);
    document.getElementById("solveOut").innerHTML = `
      <div class="eu"><div class="hd">Step 1: The Incumbent's best response (does not depend on p)</div>
      High: War ${PL.highWar.incumbent} vs Accommodate ${PL.highAccommodate.incumbent} → <b>${respName(kH)}</b><br>
      Low: War ${PL.lowWar.incumbent} vs Accommodate ${PL.lowAccommodate.incumbent} → <b>${respName(kL)}</b>
      <div class="hd">Step 2: The Startup's expected payoff of Launch</div>
      EU = ${f2(p)} × ${PL["high" + kH].startup} + ${f2(1 - p)} × ${PL["low" + kL].startup} = <b>${f2(eu)}</b> vs ${PL.noLaunch.startup} for staying out → <b>${eu > PL.noLaunch.startup ? "Launch" : eu < PL.noLaunch.startup ? "Do Not Launch" : "Indifferent"}</b>
      <div class="hd">Step 3: Break-even</div>
      Launch beats staying out when P(High) is above <b>${f2(be)}</b>.
      <div class="hd">Step 4: What if the price-war threat were credible?</div>
      If the Incumbent could commit to always fighting, EU = ${f2(p)} × ${PL.highWar.startup} + ${f2(1 - p)} × ${PL.lowWar.startup} = <b>${f2(ew)}</b>, and the break-even rises to <b>${f2(bw)}</b>.</div>
      ${chart([{ pts: pts(euSpne), cls: "a", name: "EU(Launch), equilibrium" }, { pts: pts(euWar), cls: "b", name: "EU(Launch) if the Incumbent always fights" }], { x0: 0, x1: 1, y0: -40, y1: 60, mark: p, xl: "P(High demand)" })}
      <p>Where a line is above 0, launching beats staying out. The gap between the lines is how much the Startup would lose if the Incumbent could credibly commit to fighting.</p>`;
  };
  document.getElementById("pS").oninput = e => { LAB.p = +e.target.value; draw(); };
  draw();
}

function runSim(n) {
  const kH = respKey("high"), kL = respKey("low"), sH = PL["high" + kH].startup, sL = PL["low" + kL].startup, step = Math.max(1, Math.floor(n / 100));
  let sum = 0, hi = 0; const pts = [];
  for (let i = 1; i <= n; i++) { const high = Math.random() < CONFIG.pHigh; sum += high ? sH : sL; if (high) hi++; if (i % step === 0 || i === n) pts.push([i, sum / i]); }
  return { n, avg: sum / n, hi, pts, sH, sL };
}
function labSim() {
  const body = document.getElementById("labBody"), th = euSpne(CONFIG.pHigh);
  body.innerHTML = `<h3>Many founders launch into the same market</h3>
    <p>Each founder launches, Nature flips the weighted coin, and the Incumbent plays its equilibrium response. Choose how many founders.</p>
    <div class="choices">${[10, 100, 1000, 5000].map(n => `<button class="btn ${n === 1000 ? "" : "alt"}" data-n="${n}">${n}</button>`).join("")}</div><div id="simOut"></div>`;
  const go = n => {
    body.querySelectorAll("[data-n]").forEach(b => b.classList.toggle("alt", +b.dataset.n !== n));
    const r = runSim(n);
    document.getElementById("simOut").innerHTML = `<div class="pay"><span>Average payoff: <b>${f2(r.avg)}</b></span><span>Theory: <b>${f2(th)}</b></span><span>High draws: <b>${f2(r.hi / n * 100)}%</b></span></div>
      ${chart([{ pts: r.pts, cls: "a", name: "Running average payoff" }, { pts: [[r.pts[0][0], th], [n, th]], cls: "b", name: "Expected value (theory)" }], { x0: r.pts[0][0], x1: n, y0: -40, y1: 60, xl: "founders" })}
      <p>Every single founder earns either <b>${r.sH}</b> or <b>${r.sL}</b>, never ${f2(th)}. The average settles near ${f2(th)} as the number of founders grows, which is why backward induction uses the expected value. This is random, so the numbers change each run.</p>`;
  };
  body.querySelectorAll("[data-n]").forEach(b => b.onclick = () => go(+b.dataset.n));
  go(1000);
}

function labInfo() {
  const p = CONFIG.pHigh, kH = respKey("high"), kL = respKey("low");
  const withS = euSpne(p), withI = p * PL["high" + kH].incumbent + (1 - p) * PL["low" + kL].incumbent;
  const acc = p * PL.highAccommodate.incumbent + (1 - p) * PL.lowAccommodate.incumbent, war = p * PL.highWar.incumbent + (1 - p) * PL.lowWar.incumbent;
  const k = acc >= war ? "Accommodate" : "War", noS = startupIf(k, k, p), noI = Math.max(acc, war);
  document.getElementById("labBody").innerHTML = `<h3>What if the Incumbent cannot see the demand?</h3>
    <p>In the game you played, the Incumbent sees whether demand is High or Low before it chooses. Here we compare that with a version where it must choose without seeing it, using the same payoffs and P(High) = ${p}.</p>
    <table class="cmp"><tr><th></th><th>Incumbent sees demand</th><th>Incumbent cannot see it</th></tr>
    <tr><td>Incumbent's plan</td><td>${respName(kH)} if High, ${respName(kL)} if Low</td><td>${respName(k)} in both cases</td></tr>
    <tr><td>Incumbent's expected payoff</td><td>${f2(withI)}</td><td>${f2(noI)} (Accommodate ${f2(acc)} vs War ${f2(war)})</td></tr>
    <tr><td>Startup's expected payoff</td><td>${f2(withS)}</td><td>${f2(noS)}</td></tr></table>
    <div class="pareto"><p>Seeing the demand is worth <b>${f2(withI - noI)}</b> to the Incumbent, and it costs the Startup <b>${f2(noS - withS)}</b>. More information does not always help every player, because the Incumbent uses it to fight in the weak market.</p></div>
    <p><i>Assumption:</i> in the second version the Incumbent chooses one action using the expected payoffs, and the Startup still launches because ${f2(noS)} is more than ${PL.noLaunch.startup}.</p>`;
}