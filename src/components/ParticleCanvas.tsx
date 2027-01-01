import { useEffect, useImperativeHandle, useRef, forwardRef } from 'react';

export interface ParticleCanvasHandle {
  burst: (x: number, y: number, count: number, intensity?: 'soft' | 'grand') => void;
  centerBurst: (count: number, intensity?: 'soft' | 'grand') => void;
}

interface ParticleCanvasProps {
  colors: string[];
  ambientDensity?: number;
  petalMode?: boolean;
}

interface BurstParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
  rotation: number;
  spin: number;
  shape: 'petal' | 'confetti' | 'spark' | 'heart';
  gravity: number;
}

interface AmbientPetal {
  x: number;
  y: number;
  size: number;
  speedX: number;
  speedY: number;
  wobblePhase: number;
  wobbleAmp: number;
  rotation: number;
  spin: number;
  color: string;
  alpha: number;
  kind: 'petal' | 'dot';
}

function drawPetalPath(ctx: CanvasRenderingContext2D, size: number) {
  ctx.beginPath();
  ctx.moveTo(0, -size);
  ctx.bezierCurveTo(size * 0.9, -size * 0.55, size * 0.9, size * 0.55, 0, size);
  ctx.bezierCurveTo(-size * 0.9, size * 0.55, -size * 0.9, -size * 0.55, 0, -size);
  ctx.closePath();
}

function drawMiniHeartPath(ctx: CanvasRenderingContext2D, size: number) {
  const s = size * 0.55;
  ctx.beginPath();
  ctx.moveTo(0, s * 0.85);
  ctx.bezierCurveTo(-s * 1.4, -s * 0.1, -s * 1.25, -s * 1.35, 0, -s * 0.45);
  ctx.bezierCurveTo(s * 1.25, -s * 1.35, s * 1.4, -s * 0.1, 0, s * 0.85);
  ctx.closePath();
}

export const ParticleCanvas = forwardRef<ParticleCanvasHandle, ParticleCanvasProps>(
  function ParticleCanvas({ colors, ambientDensity = 20, petalMode = true }, ref) {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const colorsRef = useRef<string[]>(colors);
    const burstsRef = useRef<BurstParticle[]>([]);
    const ambientRef = useRef<AmbientPetal[]>([]);
    const reducedMotionRef = useRef(false);

    useEffect(() => {
      colorsRef.current = colors;
      ambientRef.current.forEach((p, idx) => {
        p.color = colors[idx % colors.length];
      });
    }, [colors]);

    const spawnBurst = (
      x: number,
      y: number,
      count: number,
      intensity: 'soft' | 'grand' = 'soft',
    ) => {
      if (reducedMotionRef.current) return;
      const palette = colorsRef.current;
      const shapes: BurstParticle['shape'][] =
        intensity === 'grand'
          ? ['petal', 'confetti', 'spark', 'heart', 'petal']
          : ['petal', 'spark', 'confetti'];

      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
        const speedBase = intensity === 'grand' ? 3.2 + Math.random() * 9.5 : 2 + Math.random() * 4.5;
        const shape = shapes[Math.floor(Math.random() * shapes.length)];
        burstsRef.current.push({
          x,
          y,
          vx: Math.cos(angle) * speedBase,
          vy: Math.sin(angle) * speedBase - (intensity === 'grand' ? 3.4 : 1.5),
          size:
            shape === 'spark'
              ? 3.5 + Math.random() * 4
              : intensity === 'grand'
                ? 6 + Math.random() * 8
                : 4.5 + Math.random() * 5,
          color: palette[Math.floor(Math.random() * palette.length)],
          alpha: 1,
          life: 0,
          maxLife: intensity === 'grand' ? 75 + Math.random() * 55 : 42 + Math.random() * 24,
          rotation: Math.random() * Math.PI * 2,
          spin: (Math.random() - 0.5) * 0.22,
          shape,
          gravity: shape === 'petal' ? 0.095 : 0.145,
        });
      }
      // Cap total burst count to stay silky smooth
      if (burstsRef.current.length > 340) {
        burstsRef.current.splice(0, burstsRef.current.length - 340);
      }
    };

    useImperativeHandle(ref, () => ({
      burst: spawnBurst,
      centerBurst: (count, intensity = 'soft') => {
        const w = typeof window !== 'undefined' ? window.innerWidth : 800;
        const h = typeof window !== 'undefined' ? window.innerHeight : 600;
        spawnBurst(w * 0.5, h * 0.44, count, intensity);
      },
    }));

    useEffect(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const media = window.matchMedia('(prefers-reduced-motion: reduce)');
      reducedMotionRef.current = media.matches;

      const resize = () => {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const w = window.innerWidth;
        const h = window.innerHeight;
        canvas.width = Math.floor(w * dpr);
        canvas.height = Math.floor(h * dpr);
        canvas.style.width = `${w}px`;
        canvas.style.height = `${h}px`;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      };

      resize();
      window.addEventListener('resize', resize);

      // Seed ambient petals once
      const wInit = window.innerWidth;
      const hInit = window.innerHeight;
      ambientRef.current = Array.from({ length: ambientDensity }, (_, idx) => ({
        x: Math.random() * wInit,
        y: Math.random() * hInit,
        size: petalMode ? 4 + Math.random() * 6 : 2.5 + Math.random() * 3.5,
        speedX: (Math.random() - 0.5) * 0.35,
        speedY: -0.25 - Math.random() * 0.45,
        wobblePhase: Math.random() * Math.PI * 2,
        wobbleAmp: 0.35 + Math.random() * 0.65,
        rotation: Math.random() * Math.PI * 2,
        spin: (Math.random() - 0.5) * 0.015,
        color: colorsRef.current[idx % colorsRef.current.length],
        alpha: 0.16 + Math.random() * 0.24,
        kind: petalMode && idx % 3 !== 0 ? 'petal' : 'dot',
      }));

      let rafId = 0;

      const tick = (now: number) => {
        const w = window.innerWidth;
        const h = window.innerHeight;
        ctx.clearRect(0, 0, w, h);

        if (!reducedMotionRef.current) {
          // Draw soft ambient petals floating upward
          for (const p of ambientRef.current) {
            p.x += p.speedX + Math.sin(now * 0.0009 + p.wobblePhase) * p.wobbleAmp;
            p.y += p.speedY;
            p.rotation += p.spin;

            if (p.y < -20) {
              p.y = h + 18;
              p.x = Math.random() * w;
            }
            if (p.x < -20) p.x = w + 18;
            if (p.x > w + 20) p.x = -18;

            ctx.save();
            ctx.translate(p.x, p.y);
            ctx.rotate(p.rotation);
            ctx.globalAlpha = p.alpha;
            ctx.fillStyle = p.color;
            if (p.kind === 'petal') {
              drawPetalPath(ctx, p.size);
              ctx.fill();
            } else {
              ctx.beginPath();
              ctx.arc(0, 0, p.size, 0, Math.PI * 2);
              ctx.fill();
            }
            ctx.restore();
          }

          // Draw active burst particles
          const list = burstsRef.current;
          for (let i = list.length - 1; i >= 0; i--) {
            const b = list[i];
            b.life += 1;
            if (b.life >= b.maxLife) {
              list.splice(i, 1);
              continue;
            }
            b.vx *= 0.985;
            b.vy += b.gravity;
            b.x += b.vx;
            b.y += b.vy;
            b.rotation += b.spin;

            const t = b.life / b.maxLife;
            const alpha = t < 0.7 ? 1 : (1 - t) / 0.3;

            ctx.save();
            ctx.translate(b.x, b.y);
            ctx.rotate(b.rotation);
            ctx.globalAlpha = Math.max(0, alpha * 0.92);
            ctx.fillStyle = b.color;

            if (b.shape === 'petal') {
              drawPetalPath(ctx, b.size);
              ctx.fill();
            } else if (b.shape === 'heart') {
              drawMiniHeartPath(ctx, b.size);
              ctx.fill();
            } else if (b.shape === 'confetti') {
              ctx.fillRect(-b.size * 0.6, -b.size * 0.28, b.size * 1.2, b.size * 0.56);
            } else {
              ctx.beginPath();
              ctx.arc(0, 0, b.size * 0.55, 0, Math.PI * 2);
              ctx.fill();
            }
            ctx.restore();
          }
        }

        rafId = window.requestAnimationFrame(tick);
      };

      rafId = window.requestAnimationFrame(tick);

      return () => {
        window.cancelAnimationFrame(rafId);
        window.removeEventListener('resize', resize);
      };
    }, [ambientDensity, petalMode]);

    return (
      <canvas
        ref={canvasRef}
        data-testid="particle-canvas"
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-30"
      />
    );
  },
);
