(() => {
  const root = document.querySelector(".demo");
  if (!root) return;
  const canvas = root.querySelector("canvas"), g = canvas.getContext("2d");
  const $ = (n) => root.querySelector(`[data-${n}]`);
  const speed = $("speed"), low = $("low"), high = $("high"), play = $("play");
  const r = Math.random, near = (v, d) => v + (r() * 2 - 1) * d;
  const BASE = 620, PAST = 5200, NEXT = 1500;

  // Each pattern returns the next few [position, duration] moves.
  const patterns = {
    wave: (up) => [[near(0.5, 0.1), 0.45], [up ? near(0.9, 0.08) : near(0.1, 0.08), 0.75]],
    tease: (up) => { const v = up ? near(0.8, 0.08) : near(0.4, 0.08); return [[v, 0.8], [v, 0.2], [v + (up ? -0.09 : 0.09), 0.2]]; },
    surge: (up) => up ? [[near(0.95, 0.04), 0.4], [near(0.52, 0.1), 0.32], [near(0.88, 0.08), 0.5]]
                      : [[near(0.07, 0.04), 0.4], [near(0.48, 0.1), 0.32], [near(0.12, 0.08), 0.5]],
    random: () => [[0.05 + r() * 0.9, 0.35 + r() * 0.4], [0.05 + r() * 0.9, 0.4 + r() * 0.5]],
  };

  let mode = "wave", up = true, now = PAST, points = [{ t: 0, v: 0.1 }];
  let playing = !matchMedia("(prefers-reduced-motion: reduce)").matches;
  let visible = true, last = 0, frame = 0, w = 0, h = 0;

  const extend = () => {
    while (points[points.length - 1].t < now + NEXT + 200) {
      for (const [v, d] of patterns[mode](up)) points.push({ t: points[points.length - 1].t + d * BASE, v: Math.min(1, Math.max(0, v)) });
      up = !up;
    }
    while (points.length > 3 && points[2].t < now - PAST) points.shift();
  };
  const scale = (v) => (+low.value + v * (high.value - low.value)) / 100;
  // Smooth curve that never overshoots: flat at turns, sloped through mid points.
  const slope = (i) => {
    const a = points[i - 1], b = points[i], c = points[i + 1];
    if (!a || !c) return 0;
    const l = (b.v - a.v) / (b.t - a.t), n = (c.v - b.v) / (c.t - b.t);
    return l * n > 0 ? 2 * l * n / (l + n) : 0;
  };
  const at = (t) => {
    let i = 1;
    while (i < points.length - 1 && points[i].t < t) i++;
    const a = points[i - 1], b = points[i], d = b.t - a.t;
    const k = Math.min(1, Math.max(0, (t - a.t) / d)), k2 = k * k, k3 = k2 * k;
    return scale((2 * k3 - 3 * k2 + 1) * a.v + (k3 - 2 * k2 + k) * d * slope(i - 1) + (3 * k2 - 2 * k3) * b.v + (k3 - k2) * d * slope(i));
  };

  const draw = () => {
    extend();
    const rail = 30, gw = w - rail - 34, pad = 16, top = (v) => pad + (1 - v) * (h - pad * 2);
    const x = (t) => (t - now + PAST) / (PAST + NEXT) * gw, head = x(now);
    g.clearRect(0, 0, w, h);
    g.fillStyle = "rgba(255,255,255,.035)";
    g.fillRect(0, top(high.value / 100), gw, top(low.value / 100) - top(high.value / 100));
    g.lineWidth = 2.5; g.lineJoin = "round";
    const line = (from, to, color) => {
      g.beginPath();
      for (let px = from; px <= to; px += 1.5) g.lineTo(px, top(at(now - PAST + px / gw * (PAST + NEXT))));
      g.strokeStyle = color; g.stroke();
    };
    line(0, head, "#38d5ff");
    line(head, gw, "rgba(56,213,255,.35)");
    const y = top(at(now));
    g.fillStyle = "#8a8a8a"; g.fillRect(head - .5, 8, 1, h - 16);
    g.fillStyle = "#38d5ff"; g.beginPath(); g.arc(head, y, 6, 0, 7); g.fill();
    // The carriage on its rail: where the device would be right now.
    const cx = w - rail / 2 - 8;
    g.fillStyle = "#333"; g.beginPath(); g.roundRect(cx - 3, pad - 6, 6, h - pad * 2 + 12, 3); g.fill();
    g.fillStyle = "#f5f5f5"; g.beginPath(); g.roundRect(cx - 15, y - 9, 30, 18, 6); g.fill();
  };

  const tick = (time) => {
    now += Math.min(50, last ? time - last : 0) * speed.value;
    last = time; draw();
    frame = requestAnimationFrame(tick);
  };
  const run = () => {
    cancelAnimationFrame(frame); last = 0;
    if (playing && visible) frame = requestAnimationFrame(tick); else if (w) draw();
    play.setAttribute("aria-label", playing ? "Pause the demo" : "Play the demo");
    play.classList.toggle("on", playing);
  };
  const labels = () => {
    const s = (+speed.value).toFixed(1);
    $("speed-out").textContent = "\u00d7" + s;
    speed.setAttribute("aria-valuetext", "\u00d7" + s);
    $("range-out").textContent = `${low.value}\u2013${high.value}%`;
    speed.style.setProperty("--b", (speed.value - speed.min) / (speed.max - speed.min) * 100 + "%");
    low.parentNode.style.setProperty("--a", low.value + "%");
    low.parentNode.style.setProperty("--b", high.value + "%");
    if (w) draw();
  };

  root.querySelectorAll("[data-mode]").forEach((b) => b.addEventListener("click", () => {
    mode = b.dataset.mode;
    root.querySelectorAll("[data-mode]").forEach((o) => o.setAttribute("aria-pressed", o === b));
    // Keep the move in progress, then switch.
    const i = points.findIndex((p) => p.t > now);
    points.length = i + 1; up = points[i].v < 0.5;
    draw();
  }));
  play.addEventListener("click", () => { playing = !playing; run(); });
  speed.addEventListener("input", labels);
  low.addEventListener("input", () => { low.value = Math.min(low.value, high.value - 20); labels(); });
  high.addEventListener("input", () => { high.value = Math.max(high.value, +low.value + 20); labels(); });
  new ResizeObserver(() => {
    const d = devicePixelRatio || 1;
    w = canvas.clientWidth; h = canvas.clientHeight;
    canvas.width = w * d; canvas.height = h * d;
    g.setTransform(d, 0, 0, d, 0, 0); draw();
  }).observe(canvas);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; run(); }).observe(canvas);
  labels(); run();
})();
