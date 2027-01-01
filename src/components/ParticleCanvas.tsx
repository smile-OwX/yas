import { useEffect, useImperativeHandle, useRef, forwardRef } from 'react';

export interface ParticleCanvasHandle {
  burst: (x: number, y: number, count: number, intensity?: 'soft' | 'grand') => void;
  centerBurst: (count: number, intensity?: 'soft' | 'grand') => void;
  launchFirework: (targetX?: number, targetY?: number) => void;
  fireworkBurst: (x: number, y: number, primaryColor?: string, secondaryColor?: string) => void;
}

interface ParticleCanvasProps {
  colors: string[];
  ambientDensity?: number;
  petalMode?: boolean;
  onFireworkBoom?: () => void;
}

interface BurstParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
  rotation: number;
  spin: number;
  shape: 'petal' | 'confetti' | 'flower' | 'heart';
  gravity: number;
}

interface AmbientItem {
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
  kind: 'flower' | 'petal' | 'dot';
}

interface FireworkRocket {
  x: number;
  y: number;
  vx: number;
  vy: number;
  targetY: number;
  primaryColor: string;
  secondaryColor: string;
  tailX: number;
  tailY: number;
}

interface FireworkSpark {
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  vx: number;
  vy: number;
  color: string;
  size: number;
  life: number;
  maxLife: number;
  gravity: number;
  drag: number;
  twinklePhase: number;
  isStar: boolean;
}

interface FireworkRing {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  color: string;
  life: number;
  maxLife: number;
}

const FIREWORK_PAIRS: ReadonlyArray<[string, string]> = [
  ['#2563EB', '#FACC15'], // Bleu & Or
  ['#DC2626', '#FB923C'], // Rouge & Orange
  ['#16A34A', '#FACC15'], // Vert & Or
  ['#EA580C', '#EC4899'], // Orange & Rose vif
  ['#0284C7', '#4ADE80'], // Azur & Vert
  ['#E11D48', '#38BDF8'], // Carmin & Bleu ciel
];

function drawPetalPath(ctx: CanvasRenderingContext2D, size: number) {
  ctx.beginPath();
  ctx.moveTo(0, -size);
  ctx.bezierCurveTo(size * 0.9, -size * 0.55, size * 0.9, size * 0.55, 0, size);
  ctx.bezierCurveTo(-size * 0.9, size * 0.55, -size * 0.9, -size * 0.55, 0, -size);
  ctx.closePath();
}

function drawCuteFlower(ctx: CanvasRenderingContext2D, radius: number, color: string) {
  const petalCount = 5;
  const petalDist = radius * 0.62;
  const petalR = radius * 0.48;

  ctx.fillStyle = color;
  ctx.strokeStyle = 'rgba(42, 24, 34, 0.25)';
  ctx.lineWidth = Math.max(0.8, radius * 0.08);

  for (let i = 0; i < petalCount; i++) {
    const angle = (Math.PI * 2 * i) / petalCount;
    ctx.beginPath();
    ctx.arc(Math.cos(angle) * petalDist, Math.sin(angle) * petalDist, petalR, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  ctx.fillStyle = '#FACC15';
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.34, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
}

function drawMiniHeartPath(ctx: CanvasRenderingContext2D, size: number) {
  const s = size * 0.55;
  ctx.beginPath();
  ctx.moveTo(0, s * 0.85);
  ctx.bezierCurveTo(-s * 1.4, -s * 0.1, -s * 1.25, -s * 1.35, 0, -s * 0.45);
  ctx.bezierCurveTo(s * 1.25, -s * 1.35, s * 1.4, -s * 0.1, 0, s * 0.85);
  ctx.closePath();
}

function drawStarSpark(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.lineTo(x + r * 0.32, y - r * 0.32);
  ctx.lineTo(x + r, y);
  ctx.lineTo(x + r * 0.32, y + r * 0.32);
  ctx.lineTo(x, y + r);
  ctx.lineTo(x - r * 0.32, y + r * 0.32);
  ctx.lineTo(x - r, y);
  ctx.lineTo(x - r * 0.32, y - r * 0.32);
  ctx.closePath();
  ctx.fill();
}

export const ParticleCanvas = forwardRef<ParticleCanvasHandle, ParticleCanvasProps>(
  function ParticleCanvas(
    { colors, ambientDensity = 20, petalMode = true, onFireworkBoom },
    ref,
  ) {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const colorsRef = useRef<string[]>(colors);
    const boomRef = useRef<(() => void) | undefined>(onFireworkBoom);
    const burstsRef = useRef<BurstParticle[]>([]);
    const ambientRef = useRef<AmbientItem[]>([]);
    const rocketsRef = useRef<FireworkRocket[]>([]);
    const sparksRef = useRef<FireworkSpark[]>([]);
    const ringsRef = useRef<FireworkRing[]>([]);
    const reducedMotionRef = useRef(false);

    useEffect(() => {
      boomRef.current = onFireworkBoom;
    }, [onFireworkBoom]);

    useEffect(() => {
      colorsRef.current = colors;
      ambientRef.current.forEach((p, idx) => {
        p.color = colors[idx % colors.length];
      });
    }, [colors]);

    const spawnFireworkBurst = (
      x: number,
      y: number,
      primaryColor?: string,
      secondaryColor?: string,
    ) => {
      if (reducedMotionRef.current) return;
      const pair = FIREWORK_PAIRS[Math.floor(Math.random() * FIREWORK_PAIRS.length)];
      const outerColor = primaryColor ?? pair[0];
      const innerColor = secondaryColor ?? pair[1];

      ringsRef.current.push({
        x,
        y,
        radius: 8,
        maxRadius: 118 + Math.random() * 44,
        color: outerColor,
        life: 0,
        maxLife: 32,
      });

      const outerCount = 28;
      for (let i = 0; i < outerCount; i++) {
        const angle = (Math.PI * 2 * i) / outerCount + (Math.random() - 0.5) * 0.08;
        const speed = 4.2 + Math.random() * 2.8;
        sparksRef.current.push({
          x,
          y,
          prevX: x,
          prevY: y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          color: outerColor,
          size: 3.4 + Math.random() * 1.6,
          life: 0,
          maxLife: 60 + Math.random() * 24,
          gravity: 0.072,
          drag: 0.96,
          twinklePhase: Math.random() * Math.PI * 2,
          isStar: i % 2 === 0,
        });
      }

      const innerCount = 14;
      for (let i = 0; i < innerCount; i++) {
        const angle = (Math.PI * 2 * i) / innerCount + (Math.random() - 0.5) * 0.14;
        const speed = 2.0 + Math.random() * 1.8;
        sparksRef.current.push({
          x,
          y,
          prevX: x,
          prevY: y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          color: innerColor,
          size: 3.0 + Math.random() * 1.5,
          life: 0,
          maxLife: 48 + Math.random() * 20,
          gravity: 0.06,
          drag: 0.955,
          twinklePhase: Math.random() * Math.PI * 2,
          isStar: true,
        });
      }

      if (sparksRef.current.length > 260) {
        sparksRef.current.splice(0, sparksRef.current.length - 260);
      }

      boomRef.current?.();
    };

    const spawnRocket = (targetX?: number, targetY?: number) => {
      if (reducedMotionRef.current) return;
      const w = typeof window !== 'undefined' ? window.innerWidth : 1024;
      const h = typeof window !== 'undefined' ? window.innerHeight : 768;
      const pair = FIREWORK_PAIRS[Math.floor(Math.random() * FIREWORK_PAIRS.length)];
      const destX = targetX ?? w * (0.14 + Math.random() * 0.72);
      const destY = targetY ?? h * (0.15 + Math.random() * 0.34);
      const startX = destX + (Math.random() - 0.5) * Math.min(180, w * 0.16);
      const startY = h + 18;
      const flightFrames = 30 + Math.random() * 12;

      rocketsRef.current.push({
        x: startX,
        y: startY,
        vx: (destX - startX) / flightFrames,
        vy: (destY - startY) / flightFrames,
        targetY: destY,
        primaryColor: pair[0],
        secondaryColor: pair[1],
        tailX: startX,
        tailY: startY,
      });
    };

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
          ? ['flower', 'petal', 'confetti', 'heart', 'flower']
          : ['flower', 'petal', 'confetti'];

      const capped = Math.min(count, intensity === 'grand' ? 70 : 30);
      for (let i = 0; i < capped; i++) {
        const angle = (Math.PI * 2 * i) / capped + (Math.random() - 0.5) * 0.35;
        const speedBase =
          intensity === 'grand' ? 3.2 + Math.random() * 9.0 : 2 + Math.random() * 4.5;
        const shape = shapes[Math.floor(Math.random() * shapes.length)];
        burstsRef.current.push({
          x,
          y,
          vx: Math.cos(angle) * speedBase,
          vy: Math.sin(angle) * speedBase - (intensity === 'grand' ? 3.4 : 1.5),
          size:
            shape === 'flower'
              ? intensity === 'grand'
                ? 7 + Math.random() * 5.5
                : 5.5 + Math.random() * 4
              : intensity === 'grand'
                ? 6 + Math.random() * 6
                : 4.5 + Math.random() * 4.5,
          color: palette[Math.floor(Math.random() * palette.length)],
          life: 0,
          maxLife: intensity === 'grand' ? 75 + Math.random() * 48 : 44 + Math.random() * 22,
          rotation: Math.random() * Math.PI * 2,
          spin: (Math.random() - 0.5) * 0.18,
          shape,
          gravity: shape === 'flower' || shape === 'petal' ? 0.085 : 0.14,
        });
      }
      if (burstsRef.current.length > 220) {
        burstsRef.current.splice(0, burstsRef.current.length - 220);
      }
    };

    useImperativeHandle(ref, () => ({
      burst: spawnBurst,
      centerBurst: (count, intensity = 'soft') => {
        const w = typeof window !== 'undefined' ? window.innerWidth : 800;
        const h = typeof window !== 'undefined' ? window.innerHeight : 600;
        spawnBurst(w * 0.5, h * 0.44, count, intensity);
      },
      launchFirework: spawnRocket,
      fireworkBurst: spawnFireworkBurst,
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

      const wInit = window.innerWidth;
      const hInit = window.innerHeight;
      ambientRef.current = Array.from({ length: ambientDensity }, (_, idx) => {
        const isFlower = petalMode && idx % 2 === 0;
        return {
          x: Math.random() * wInit,
          y: Math.random() * hInit,
          size: isFlower ? 7 + Math.random() * 6 : petalMode ? 5 + Math.random() * 5 : 3 + Math.random() * 3,
          speedX: (Math.random() - 0.5) * 0.4,
          speedY: -0.28 - Math.random() * 0.45,
          wobblePhase: Math.random() * Math.PI * 2,
          wobbleAmp: 0.4 + Math.random() * 0.7,
          rotation: Math.random() * Math.PI * 2,
          spin: (Math.random() - 0.5) * 0.018,
          color: colorsRef.current[idx % colorsRef.current.length],
          alpha: isFlower ? 0.55 + Math.random() * 0.25 : 0.22 + Math.random() * 0.22,
          kind: isFlower ? 'flower' : petalMode ? 'petal' : 'dot',
        };
      });

      let rafId = 0;

      const tick = (now: number) => {
        const w = window.innerWidth;
        const h = window.innerHeight;
        ctx.clearRect(0, 0, w, h);

        if (!reducedMotionRef.current) {
          // 1. Ambient drifting cartoon flowers & petals
          for (const p of ambientRef.current) {
            p.x += p.speedX + Math.sin(now * 0.0009 + p.wobblePhase) * p.wobbleAmp;
            p.y += p.speedY;
            p.rotation += p.spin;

            if (p.y < -28) {
              p.y = h + 24;
              p.x = Math.random() * w;
            }
            if (p.x < -28) p.x = w + 24;
            if (p.x > w + 28) p.x = -24;

            ctx.save();
            ctx.translate(p.x, p.y);
            ctx.rotate(p.rotation);
            ctx.globalAlpha = p.alpha;
            if (p.kind === 'flower') {
              drawCuteFlower(ctx, p.size, p.color);
            } else if (p.kind === 'petal') {
              ctx.fillStyle = p.color;
              drawPetalPath(ctx, p.size);
              ctx.fill();
            } else {
              ctx.fillStyle = p.color;
              ctx.beginPath();
              ctx.arc(0, 0, p.size, 0, Math.PI * 2);
              ctx.fill();
            }
            ctx.restore();
          }

          // 2. Ascending firework rockets (longer tapered fiery streak)
          ctx.lineCap = 'round';
          const rockets = rocketsRef.current;
          for (let i = rockets.length - 1; i >= 0; i--) {
            const r = rockets[i];
            r.tailX = r.x - r.vx * 9;
            r.tailY = r.y - r.vy * 9;
            r.x += r.vx;
            r.y += r.vy;

            ctx.globalAlpha = 0.65;
            ctx.strokeStyle = r.primaryColor;
            ctx.lineWidth = 3.2;
            ctx.beginPath();
            ctx.moveTo(r.tailX, r.tailY);
            ctx.lineTo(r.x, r.y);
            ctx.stroke();

            ctx.globalAlpha = 0.9;
            ctx.strokeStyle = '#FACC15';
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(r.x - r.vx * 4.5, r.y - r.vy * 4.5);
            ctx.lineTo(r.x, r.y);
            ctx.stroke();

            ctx.globalAlpha = 1;
            ctx.fillStyle = '#F59E0B';
            ctx.beginPath();
            ctx.arc(r.x, r.y, 4, 0, Math.PI * 2);
            ctx.fill();

            if (r.y <= r.targetY) {
              rockets.splice(i, 1);
              spawnFireworkBurst(r.x, r.y, r.primaryColor, r.secondaryColor);
            }
          }

          // 3. Expanding firework shockwave rings
          const rings = ringsRef.current;
          for (let i = rings.length - 1; i >= 0; i--) {
            const ring = rings[i];
            ring.life += 1;
            if (ring.life >= ring.maxLife) {
              rings.splice(i, 1);
              continue;
            }
            const t = ring.life / ring.maxLife;
            const eased = 1 - Math.pow(1 - t, 3);
            ring.radius = ring.maxRadius * eased;
            ctx.globalAlpha = (1 - t) * 0.58;
            ctx.strokeStyle = ring.color;
            ctx.lineWidth = Math.max(1.5, (1 - t) * 4.5);
            ctx.beginPath();
            ctx.arc(ring.x, ring.y, ring.radius, 0, Math.PI * 2);
            ctx.stroke();
          }

          // 4. Firework explosion sparks (solid vivid starbursts + graceful long streaming arcs)
          const sparks = sparksRef.current;
          for (let i = sparks.length - 1; i >= 0; i--) {
            const s = sparks[i];
            s.life += 1;
            if (s.life >= s.maxLife) {
              sparks.splice(i, 1);
              continue;
            }
            s.prevX = s.x - s.vx * 6.4;
            s.prevY = s.y - s.vy * 6.4;
            s.vx *= s.drag;
            s.vy *= s.drag;
            s.vy += s.gravity;
            s.x += s.vx;
            s.y += s.vy;

            const t = s.life / s.maxLife;
            const twinkle = 0.8 + 0.2 * Math.sin(now * 0.02 + s.twinklePhase);
            const alpha = Math.max(0, (t < 0.65 ? 1 : (1 - t) / 0.35) * twinkle);

            ctx.globalAlpha = alpha * 0.78;
            ctx.strokeStyle = s.color;
            ctx.lineWidth = Math.max(1.8, s.size * (1 - t * 0.45));
            ctx.beginPath();
            ctx.moveTo(s.prevX, s.prevY);
            ctx.lineTo(s.x, s.y);
            ctx.stroke();

            ctx.globalAlpha = alpha;
            ctx.fillStyle = s.color;
            if (s.isStar && t < 0.6) {
              drawStarSpark(ctx, s.x, s.y, s.size * 2.15);
            } else {
              ctx.beginPath();
              ctx.arc(s.x, s.y, s.size * 1.05, 0, Math.PI * 2);
              ctx.fill();
            }

            ctx.globalAlpha = alpha * 0.75;
            ctx.fillStyle = '#FFFFFF';
            ctx.beginPath();
            ctx.arc(s.x, s.y, s.size * 0.26, 0, Math.PI * 2);
            ctx.fill();
          }

          ctx.globalAlpha = 1;

          // 5. Confetti / flower burst particles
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
            const alpha = t < 0.72 ? 1 : (1 - t) / 0.28;

            ctx.save();
            ctx.translate(b.x, b.y);
            ctx.rotate(b.rotation);
            ctx.globalAlpha = Math.max(0, alpha * 0.95);

            if (b.shape === 'flower') {
              drawCuteFlower(ctx, b.size, b.color);
            } else if (b.shape === 'petal') {
              ctx.fillStyle = b.color;
              drawPetalPath(ctx, b.size);
              ctx.fill();
            } else if (b.shape === 'heart') {
              ctx.fillStyle = b.color;
              drawMiniHeartPath(ctx, b.size);
              ctx.fill();
            } else {
              ctx.fillStyle = b.color;
              ctx.fillRect(-b.size * 0.6, -b.size * 0.28, b.size * 1.2, b.size * 0.56);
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
