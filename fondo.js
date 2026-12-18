/* Fondo interactivo: señales de vibración + espectro (FFT) – mantenimiento predictivo */
(function () {
  'use strict';
  const c = document.createElement('canvas');
  c.id = 'fondo'; c.setAttribute('aria-hidden', 'true');
  c.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:-1;pointer-events:none';
  document.body.prepend(c);
  const x = c.getContext('2d');
  const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  let W, H, dpr, modo = 'oscuro', t = 0, mx = 0.5, tx = 0.5, my = 0.5, ty = 0.5, pulsos = [];
  const N = 72, barras = new Array(N).fill(0);

  function resize() { dpr = Math.min(window.devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight; c.width = W * dpr; c.height = H * dpr; x.setTransform(dpr, 0, 0, dpr, 0, 0); if (reduce) dibujar(); }
  let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(resize, 120); }); resize();
  addEventListener('pointermove', e => { tx = e.clientX / W; ty = e.clientY / H; }, { passive: true });
  addEventListener('pointerdown', e => { pulsos.push({ x: e.clientX, y: e.clientY, t: 0 }); if (pulsos.length > 6) pulsos.shift(); }, { passive: true });

  const P = {
    oscuro: { bg0: '#050f24', bg1: '#0B2A5B', grid: 'rgba(140,175,235,.07)', wave: [.34, .26, .2, .15, .11], waveRGB: '130,175,255', red: 'rgba(235,40,70,.75)', bar: 'rgba(120,165,245,.22)', cap: 'rgba(170,200,255,.55)', peak: 'rgba(235,40,70,.85)' },
    claro: { bg0: '#f2f5fa', bg1: '#e3ebf7', grid: 'rgba(11,42,91,.045)', wave: [.16, .12, .1, .08, .06], waveRGB: '11,42,91', red: 'rgba(200,16,46,.28)', bar: 'rgba(11,42,91,.07)', cap: 'rgba(11,42,91,.16)', peak: 'rgba(200,16,46,.3)' }
  };

  function dibujar() {
    const p = P[modo];
    const g = x.createLinearGradient(0, 0, W * 0.3, H); g.addColorStop(0, p.bg0); g.addColorStop(1, p.bg1);
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    // cuadrícula
    x.strokeStyle = p.grid; x.lineWidth = 1; x.beginPath();
    for (let gx = 0; gx < W; gx += 56) { x.moveTo(gx + .5, 0); x.lineTo(gx + .5, H); }
    for (let gy = 0; gy < H; gy += 56) { x.moveTo(0, gy + .5); x.lineTo(W, gy + .5); }
    x.stroke();
    // señales de vibración
    const step = W < 600 ? 8 : 5;
    for (let i = 0; i < 5; i++) {
      const base = H * (0.22 + 0.11 * i), amp = 10 + i * 5, f1 = 0.006 + i * 0.0018, sp = 0.9 + i * 0.25;
      x.beginPath();
      for (let px = 0; px <= W; px += step) {
        const env = 1 + 2.4 * Math.exp(-Math.pow(px / W - mx, 2) / 0.018);
        let y = base + Math.sin(px * f1 + t * sp) * amp * env + Math.sin(px * f1 * 2.7 - t * sp * 1.6) * amp * 0.35 * env;
        for (const q of pulsos) {
          const d = Math.abs(px - q.x), fr = q.t * 520;
          if (Math.abs(d - fr) < 140) y += Math.sin((d - fr) * 0.07) * 22 * Math.exp(-q.t * 1.1) * (1 - Math.abs(d - fr) / 140);
        }
        px === 0 ? x.moveTo(px, y) : x.lineTo(px, y);
      }
      x.strokeStyle = i === 2 ? p.red : `rgba(${p.waveRGB},${p.wave[i]})`; x.lineWidth = i === 2 ? 1.8 : 1.3; x.stroke();
    }
    // espectro de frecuencias (el pico sigue al puntero: 1X, 2X, 3X)
    const bw = W / N, p0 = mx * N * 0.5 + 3;
    for (let i = 0; i < N; i++) {
      const ruido = 0.12 + 0.1 * Math.abs(Math.sin(i * 1.7 + t * 1.3)) + 0.06 * Math.sin(i * 0.4 - t);
      const pico = Math.exp(-Math.pow(i - p0, 2) / 1.6) + 0.55 * Math.exp(-Math.pow(i - 2 * p0, 2) / 1.6) + 0.3 * Math.exp(-Math.pow(i - 3 * p0, 2) / 1.6);
      const obj = (ruido + pico * 0.9) * H * 0.2;
      barras[i] += (obj - barras[i]) * 0.12;
      const h = barras[i], bx = i * bw + bw * 0.18, w = bw * 0.64;
      x.fillStyle = pico > 0.5 ? p.peak : p.bar; x.fillRect(bx, H - h, w, h);
      x.fillStyle = p.cap; x.fillRect(bx, H - h - 2, w, 2);
    }
  }

  let last = 0;
  function loop(ts) {
    requestAnimationFrame(loop);
    if (document.hidden || reduce) return;
    const dt = Math.min(0.05, (ts - last) / 1000 || 0.016); last = ts; t += dt;
    mx += (tx - mx) * 0.06; my += (ty - my) * 0.06;
    pulsos.forEach(q => q.t += dt); pulsos = pulsos.filter(q => q.t < 2.8);
    dibujar();
  }
  requestAnimationFrame(loop);
  window.Fondo = { modo(m) { modo = P[m] ? m : 'oscuro'; if (reduce) dibujar(); } };
})();
