import { useEffect, useRef } from 'react';
import { useMotionOn, useSettings } from '../store/settings.ts';

/** Sparks and dust in the candlelight. */
export function Embers({ count = 34 }: { count?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const on = useMotionOn() && useSettings((s) => s.quality) === 'high';
  useEffect(() => {
    const canvas = ref.current;
    const g = canvas?.getContext('2d');
    if (!canvas || !g || !on) return;
    const spawn = (y = 1.05) => ({ x: Math.random(), y, r: 0.6 + Math.random() * 1.7, v: 0.012 + Math.random() * 0.035, sway: Math.random() * 6.3, warm: Math.random() < 0.6 });
    const sparks = Array.from({ length: count }, () => spawn(Math.random()));
    const resize = () => { canvas.width = canvas.clientWidth; canvas.height = canvas.clientHeight; };
    resize();
    addEventListener('resize', resize);
    let frame = 0;
    let last = performance.now();
    const draw = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      g.clearRect(0, 0, canvas.width, canvas.height);
      sparks.forEach((s, i) => {
        s.y -= s.v * dt;
        if (s.y < -0.05) sparks[i] = spawn();
        const x = (s.x + Math.sin(now / 2600 + s.sway) * 0.015) * canvas.width;
        g.globalAlpha = Math.max(0, Math.min(0.75, s.y * 1.1)) * (0.6 + 0.4 * Math.sin(now / 300 + s.sway * 9));
        g.fillStyle = s.warm ? '#ffb257' : '#cbb99a';
        g.beginPath();
        g.arc(x, s.y * canvas.height, s.r, 0, 7);
        g.fill();
      });
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => { cancelAnimationFrame(frame); removeEventListener('resize', resize); };
  }, [on, count]);
  return on ? <canvas ref={ref} aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full" /> : null;
}
