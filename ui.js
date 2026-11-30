// ---------- UI helpers: icons, sound, confetti, count-up ----------
// Pure presentation. Nothing in here touches game state or payoffs.
const REDUCED = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

const ICONS = {
  rocket: `<svg viewBox="0 0 80 80" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <path d="M40 6 C55 17 57 38 51 54 H29 C23 38 25 17 40 6Z" fill="#f6eed9"/>
    <circle cx="40" cy="30" r="7" fill="#1f8a70"/><circle cx="40" cy="30" r="3" fill="#d6fff2" opacity=".7"/>
    <path d="M30 44 L16 62 L30 58Z" fill="#c8962e"/><path d="M50 44 L64 62 L50 58Z" fill="#c8962e"/>
    <path d="M33 56 H47 L40 76Z" fill="#ffcc4d"/><path d="M36.5 56 H43.5 L40 68Z" fill="#ff7a3d"/></svg>`,
  tower: `<svg viewBox="0 0 80 80" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <rect x="39" y="4" width="2.5" height="14" fill="#f6eed9"/><path d="M41.5 4 L56 9 L41.5 14Z" fill="#ffcc4d"/>
    <rect x="22" y="18" width="36" height="58" rx="2" fill="#f6eed9"/><rect x="14" y="62" width="52" height="14" rx="2" fill="#e6dcc0"/>
    <g fill="#b8402f"><rect x="28" y="25" width="8" height="9" rx="1"/><rect x="44" y="25" width="8" height="9" rx="1"/>
    <rect x="28" y="40" width="8" height="9" rx="1"/><rect x="44" y="40" width="8" height="9" rx="1"/>
    <rect x="34" y="66" width="12" height="10" rx="1"/></g></svg>`,
  stay: `<svg viewBox="0 0 80 80" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <path d="M14 66h52" stroke="#9aa5d1" stroke-width="4" stroke-linecap="round"/>
    <path d="M22 66V40a18 18 0 0 1 36 0v26" fill="#1c2552" stroke="#9aa5d1" stroke-width="4" stroke-linejoin="round"/>
    <rect x="34" y="46" width="12" height="20" rx="2" fill="#ffc857"/><circle cx="43" cy="57" r="1.6" fill="#0a0e22"/></svg>`,
  war: `<svg viewBox="0 0 80 80" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <path d="M40 8c4 10 16 16 16 32a16 16 0 0 1-32 0c0-8 5-11 7-17 3 3 4 6 4 9 4-4 6-13 5-24Z" fill="#ff6b81"/>
    <path d="M40 34c2 6 8 8 8 15a8 8 0 0 1-16 0c0-4 3-6 4-9 2 1 3 3 3 4 1-3 1-6 1-10Z" fill="#ffc857"/></svg>`,
  peace: `<svg viewBox="0 0 80 80" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <circle cx="30" cy="40" r="20" fill="#2ee6d6" opacity=".85"/><circle cx="50" cy="40" r="20" fill="#a58bff" opacity=".85"/>
    <path d="M40 24a20 20 0 0 1 0 32 20 20 0 0 1 0-32Z" fill="#fff" opacity=".9"/></svg>`,
  solo: `<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="14" r="7" fill="currentColor"/><path d="M6 36c1-9 7-13 14-13s13 4 14 13Z" fill="currentColor"/></svg>`,
  duo: `<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="13" cy="15" r="6" fill="currentColor"/><circle cx="28" cy="15" r="6" fill="currentColor" opacity=".7"/><path d="M1 35c1-8 5-12 12-12s11 4 12 12Zm17 0c.5-4 2-7 4-9 2-1.500 4-2 6-2 7 0 11 4 12 11Z" fill="currentColor"/></svg>`,
  cpu: `<svg viewBox="0 0 40 40" aria-hidden="true"><rect x="9" y="9" width="22" height="22" rx="4" fill="currentColor"/><rect x="15" y="15" width="10" height="10" rx="2" fill="#0a0e22"/><g stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M15 3v4M25 3v4M15 33v4M25 33v4M3 15h4M3 25h4M33 15h4M33 25h4"/></g></svg>`,
  one: `<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="10" fill="currentColor"/></svg>`,
  three: `<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="9" cy="20" r="6" fill="currentColor"/><circle cx="20" cy="20" r="6" fill="currentColor"/><circle cx="31" cy="20" r="6" fill="currentColor"/></svg>`,
  five: `<svg viewBox="0 0 40 40" aria-hidden="true"><g fill="currentColor"><circle cx="6" cy="20" r="4"/><circle cx="14" cy="20" r="4"/><circle cx="22" cy="20" r="4"/><circle cx="30" cy="20" r="4"/><circle cx="38" cy="20" r="2"/></g></svg>`
};

// ---- Sound (off by default; toggled from the header) ----
const SFX = {
  on: false, ctx: null,
  tone(freq, dur = 0.12, type = "sine", vol = 0.06, delay = 0) {
    if (!this.on) return;
    try {
      this.ctx = this.ctx || new (window.AudioContext || window.webkitAudioContext)();
      const c = this.ctx, t = c.currentTime + delay, o = c.createOscillator(), g = c.createGain();
      o.type = type; o.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + dur + 0.02);
    } catch (e) { /* audio unavailable: ignore */ }
  },
  click() { this.tone(520, 0.07, "triangle", 0.05); },
  flip() { for (let i = 0; i < 8; i++) this.tone(300 + i * 40, 0.05, "square", 0.025, i * 0.12); },
  win() { [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.18, "triangle", 0.07, i * 0.09)); },
  lose() { [330, 262, 196].forEach((f, i) => this.tone(f, 0.22, "sawtooth", 0.04, i * 0.12)); },
  meh() { this.tone(440, 0.14, "triangle", 0.05); this.tone(392, 0.2, "triangle", 0.05, 0.12); }
};

// ---- Confetti ----
function confetti(n = 70) {
  if (REDUCED) return;
  const cols = ["#2ee6d6", "#ffc857", "#ff6b81", "#a58bff", "#3ddc97", "#ffffff"];
  for (let i = 0; i < n; i++) {
    const el = document.createElement("i");
    const s = 6 + Math.random() * 8;
    el.className = "confetto";
    el.style.cssText = `left:${Math.random() * 100}vw;width:${s}px;height:${s * (Math.random() > .5 ? 1 : .45)}px;background:${cols[i % cols.length]};border-radius:${Math.random() > .6 ? "50%" : "2px"}`;
    document.body.appendChild(el);
    const dx = (Math.random() - .5) * 30, rot = (Math.random() - .5) * 1080;
    el.animate([
      { transform: "translate(0,-5vh) rotate(0deg)", opacity: 1 },
      { transform: `translate(${dx}vw,108vh) rotate(${rot}deg)`, opacity: 1 }
    ], { duration: 1800 + Math.random() * 1800, delay: Math.random() * 350, easing: "cubic-bezier(.2,.6,.4,1)", fill: "forwards" })
      .onfinish = () => el.remove();
  }
}

// ---- Animated count-up for payoffs: <b data-count="60">60</b> ----
function countUps(root = document) {
  root.querySelectorAll("[data-count]").forEach(el => {
    const to = +el.dataset.count;
    if (REDUCED || !isFinite(to) || to === 0) { el.textContent = isFinite(to) ? to : el.textContent; return; }
    const t0 = performance.now(), dur = 900;
    const tick = now => {
      const k = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - k, 3);
      el.textContent = Math.round(to * e);
      if (k < 1 && document.body.contains(el)) requestAnimationFrame(tick); else el.textContent = to;
    };
    el.textContent = 0; requestAnimationFrame(tick);
  });
}

// ---- Verdict banner + effects for an outcome (startup payoff decides the mood) ----
function verdictFor(startupPay) {
  if (startupPay >= 40) return { cls: "great", title: "Jackpot!", line: "The market was big and the giant made room for you.", fx: "win" };
  if (startupPay > 0) return { cls: "good", title: "Profitable launch", line: "You came out ahead, even if it was not a blowout.", fx: "win" };
  if (startupPay === 0) return { cls: "flat", title: "Played it safe", line: "No risk, no reward. You walked away with nothing lost or gained.", fx: "meh" };
  return { cls: "bad", title: "Ouch, a rough one", line: "The market could not support a price war. Bad luck can still follow a good decision.", fx: "lose" };
}
function verdictHTML(v) {
  return `<div class="verdict ${v.cls}"><b>${v.title}</b><span>${v.line}</span></div>`;
}
function playVerdictFx(v, big) {
  if (v.fx === "win") { SFX.win(); confetti(big ? 110 : 70); }
  else if (v.fx === "lose") { SFX.lose(); const c = document.querySelector("#app .card"); if (c && !REDUCED) c.classList.add("shake"); }
  else SFX.meh();
}

// ---- Wiring: sound toggle, brand link, click blips, page-enter animation ----
(function () {
  const btn = document.getElementById("soundBtn");
  btn.onclick = () => {
    SFX.on = !SFX.on;
    btn.setAttribute("aria-pressed", SFX.on);
    btn.setAttribute("aria-label", SFX.on ? "Turn sound off" : "Turn sound on");
    btn.classList.toggle("on", SFX.on);
    SFX.click();
  };
  document.getElementById("brand").onclick = () => {
    if (window.speechSynthesis) speechSynthesis.cancel();
    state.stage = 1; render(); window.scrollTo(0, 0);
  };
  document.addEventListener("click", e => {
    if (e.target.closest(".btn,.dcard,.mode,.tabbtn,.step.go")) SFX.click();
  });
})();
