'use client';
// Hero canvas: stars stream outward from a vanishing point, as if the page is
// lifting off. The pointer nudges the vanishing point. Static under reduced
// motion. Decorative, hidden from assistive tech.
import { useEffect, useRef } from 'react';

export function Starfield() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let w = 0, h = 0, raf = 0, visible = true;
    const dpr = Math.min(1.5, window.devicePixelRatio || 1);
    let seed = 7;
    const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
    const N = 340;
    const stars = Array.from({ length: N }, () => ({ x: rnd() * 2 - 1, y: rnd() * 2 - 1, z: rnd(), y2: rnd() < 0.14 }));
    const aim = { x: 0.62, y: 0.42 }, cur = { x: 0.62, y: 0.42 };

    const size = () => {
      const r = c.getBoundingClientRect();
      w = r.width; h = r.height;
      c.width = Math.round(w * dpr); c.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    const draw = (move: boolean) => {
      cur.x += (aim.x - cur.x) * 0.04; cur.y += (aim.y - cur.y) * 0.04;
      const cx = w * cur.x, cy = h * cur.y, s = Math.max(w, h);
      ctx.clearRect(0, 0, w, h);
      for (const st of stars) {
        if (move) { st.z -= 0.0024; if (st.z <= 0.02) { st.z = 1; st.x = rnd() * 2 - 1; st.y = rnd() * 2 - 1; } }
        const k = 0.5 / st.z;
        const x = cx + st.x * k * s * 0.5, y = cy + st.y * k * s * 0.5;
        if (x < -20 || x > w + 20 || y < -20 || y > h + 20) continue;
        const a = Math.min(1, (1 - st.z) * 1.4);
        const r = Math.max(0.4, (1 - st.z) * 2.2);
        if (move && st.z < 0.5) {
          const k2 = 0.5 / (st.z + 0.03);
          const px = cx + st.x * k2 * s * 0.5, py = cy + st.y * k2 * s * 0.5;
          ctx.strokeStyle = st.y2 ? `rgba(255,212,0,${a})` : `rgba(245,243,234,${a * 0.7})`;
          ctx.lineWidth = r;
          ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(x, y); ctx.stroke();
        } else {
          ctx.fillStyle = st.y2 ? `rgba(255,212,0,${a})` : `rgba(245,243,234,${a * 0.8})`;
          ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
        }
      }
    };
    const loop = () => { draw(true); raf = visible ? requestAnimationFrame(loop) : 0; };
    const onMove = (e: PointerEvent) => {
      const r = c.getBoundingClientRect();
      aim.x = 0.5 + ((e.clientX - r.left) / r.width - 0.5) * 0.35 + 0.12;
      aim.y = 0.42 + ((e.clientY - r.top) / r.height - 0.5) * 0.3;
    };
    size();
    const ro = new ResizeObserver(() => { size(); if (reduce) draw(false); });
    ro.observe(c);
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible && !raf && !reduce) raf = requestAnimationFrame(loop);
    });
    io.observe(c);
    if (reduce) draw(false);
    else { window.addEventListener('pointermove', onMove, { passive: true }); raf = requestAnimationFrame(loop); }
    return () => { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); window.removeEventListener('pointermove', onMove); };
  }, []);
  return <canvas ref={ref} className="starfield" aria-hidden="true" />;
}
