import { useEffect, useRef, useState } from 'react';
import { Check, Copy, Mail } from 'lucide-react';
import {
  buildCombinedBehaviors,
  buildShareSummary,
  type FeedbackDraft,
  type ThemePalette,
} from '../utils/storyLogic';
import { buildMailtoHref, type EmailSendStatus } from '../utils/feedbackEmail';

interface StageCoeurProps {
  draft: FeedbackDraft;
  palette: ThemePalette;
  alreadyCompleted: boolean;
  emailStatus: EmailSendStatus;
  onHeartComplete: () => void;
}

/**
 * Smooth symmetric heart SVG path inside viewBox 0 0 320 290.
 */
const HEART_PATH =
  'M 160 250 C 122 214, 34 156, 34 94 C 34 52, 68 24, 108 24 C 132 24, 150 38, 160 56 C 170 38, 188 24, 212 24 C 252 24, 286 52, 286 94 C 286 156, 198 214, 160 250 Z';

const DRAW_DURATION_MS = 2600;

export function StageCoeur({
  draft,
  palette,
  alreadyCompleted,
  emailStatus,
  onHeartComplete,
}: StageCoeurProps) {
  const pathRef = useRef<SVGPathElement | null>(null);
  const completedRef = useRef(alreadyCompleted);
  const [drawProgress, setDrawProgress] = useState(alreadyCompleted ? 1 : 0);
  const [pathLength, setPathLength] = useState(900);
  const [tipPos, setTipPos] = useState<{ x: number; y: number }>({ x: 160, y: 250 });
  const [copied, setCopied] = useState(false);

  const isDone = drawProgress >= 0.995;
  const hasBehaviors = buildCombinedBehaviors(draft).length > 0;

  useEffect(() => {
    const pathEl = pathRef.current;
    if (!pathEl) return;

    const total = pathEl.getTotalLength();
    setPathLength(total);

    if (alreadyCompleted) {
      setDrawProgress(1);
      return;
    }

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setDrawProgress(1);
      if (!completedRef.current) {
        completedRef.current = true;
        onHeartComplete();
      }
      return;
    }

    let rafId = 0;
    const startTime = performance.now();

    const step = (now: number) => {
      const elapsed = now - startTime;
      const rawT = Math.min(1, elapsed / DRAW_DURATION_MS);
      const eased =
        rawT < 0.5 ? 4 * rawT * rawT * rawT : 1 - Math.pow(-2 * rawT + 2, 3) / 2;

      setDrawProgress(eased);
      const pt = pathEl.getPointAtLength(eased * total);
      setTipPos({ x: pt.x, y: pt.y });

      if (rawT < 1) {
        rafId = window.requestAnimationFrame(step);
      } else if (!completedRef.current) {
        completedRef.current = true;
        onHeartComplete();
      }
    };

    rafId = window.requestAnimationFrame(step);

    return () => window.cancelAnimationFrame(rafId);
  }, [alreadyCompleted, onHeartComplete]);

  const handleCopy = async () => {
    const text = buildShareSummary(draft);
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2600);
    } catch {
      // Clipboard fallback ignored quietly
    }
  };

  return (
    <section
      className="animate-stage-enter relative z-20 mx-auto flex w-full max-w-2xl flex-col items-center justify-center px-6 py-4 text-center"
      aria-label="Cœur dessiné et message final"
    >
      {/* Animated SVG hand-drawn heart with colorful botanical blooms */}
      <div className="relative flex w-full max-w-[330px] items-center justify-center sm:max-w-[380px]">
        <svg
          viewBox="0 0 320 290"
          data-testid="heart-svg"
          data-done={isDone ? 'true' : 'false'}
          className={`h-auto w-full overflow-visible ${isDone ? 'animate-heart-beat' : ''}`}
          role="img"
          aria-label="Un cœur qui se dessine lentement entouré de fleurs colorées"
        >
          <defs>
            <linearGradient id="heartStrokeGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#2563EB" />
              <stop offset="38%" stopColor="#DC2626" />
              <stop offset="72%" stopColor="#EA580C" />
              <stop offset="100%" stopColor="#16A34A" />
            </linearGradient>
            <radialGradient id="heartFillGrad" cx="46%" cy="38%" r="68%">
              <stop offset="0%" stopColor="#FCA5A5" stopOpacity="0.92" />
              <stop offset="55%" stopColor="#EF4444" stopOpacity="0.88" />
              <stop offset="100%" stopColor="#DC2626" stopOpacity="0.94" />
            </radialGradient>
          </defs>

          {/* Soft shadow underneath */}
          <path
            d={HEART_PATH}
            fill="#F87171"
            opacity={isDone ? 0.24 : 0}
            transform="translate(0, 10) scale(0.96)"
            style={{
              transformOrigin: '160px 140px',
              transition: 'opacity 700ms ease',
              filter: 'blur(12px)',
            }}
          />

          {/* Fill blooms in once drawing finishes */}
          <path
            d={HEART_PATH}
            fill="url(#heartFillGrad)"
            style={{
              opacity: isDone ? 1 : Math.max(0, (drawProgress - 0.8) / 0.2) * 0.4,
              transition: 'opacity 800ms cubic-bezier(0.16, 1, 0.3, 1)',
            }}
          />

          {/* Hand-drawn continuous multi-color outline */}
          <path
            ref={pathRef}
            d={HEART_PATH}
            fill="none"
            stroke="url(#heartStrokeGrad)"
            strokeWidth="6"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray={pathLength}
            strokeDashoffset={pathLength * (1 - drawProgress)}
          />

          {/* Subtle sheen when filled */}
          <path
            d="M 86 92 C 86 68, 106 54, 126 56"
            fill="none"
            stroke="#FFF5F5"
            strokeWidth="4"
            strokeLinecap="round"
            style={{
              opacity: isDone ? 0.7 : 0,
              transition: 'opacity 700ms ease 250ms',
            }}
          />

          {/* Glowing tracer tip while drawing */}
          {!isDone && (
            <g transform={`translate(${tipPos.x}, ${tipPos.y})`}>
              <circle r="13" fill="#FB923C" opacity="0.36" />
              <circle r="5.5" fill="#FFF7ED" stroke="#2563EB" strokeWidth="2.5" />
            </g>
          )}

          {/* Colorful blossoms in blue, green, orange, and red around the heart */}
          {isDone && (
            <g aria-hidden="true">
              {/* Top-left blue blossom + green leaves */}
              <g transform="translate(52, 54)">
                <g className="animate-bloom-in" style={{ animationDelay: '80ms' }}>
                  <path d="M-4 6 Q-20 -10 -24 2 Q-12 12 -4 6" fill="#16A34A" />
                  <path d="M6 -6 Q16 -22 24 -10 Q14 0 6 -6" fill="#22C55E" />
                  <circle cx="0" cy="-7" r="6.5" fill="#3B82F6" />
                  <circle cx="7" cy="0" r="6.5" fill="#60A5FA" />
                  <circle cx="0" cy="7" r="6.5" fill="#2563EB" />
                  <circle cx="-7" cy="0" r="6.5" fill="#60A5FA" />
                  <circle cx="0" cy="0" r="3.8" fill="#FDBA74" />
                </g>
              </g>
              {/* Top-right orange blossom + green leaves */}
              <g transform="translate(270, 58)">
                <g className="animate-bloom-in" style={{ animationDelay: '200ms' }}>
                  <path d="M4 4 Q20 -12 26 0 Q14 10 4 4" fill="#16A34A" />
                  <path d="M-4 -6 Q-14 -20 -22 -10 Q-12 0 -4 -6" fill="#22C55E" />
                  <circle cx="0" cy="-6.5" r="6" fill="#EA580C" />
                  <circle cx="6.5" cy="0" r="6" fill="#FB923C" />
                  <circle cx="0" cy="6.5" r="6" fill="#EA580C" />
                  <circle cx="-6.5" cy="0" r="6" fill="#FDBA74" />
                  <circle cx="0" cy="0" r="3.4" fill="#FFF7ED" />
                </g>
              </g>
              {/* Bottom-left red bud + green leaf */}
              <g transform="translate(76, 204)">
                <g className="animate-bloom-in" style={{ animationDelay: '320ms' }}>
                  <path d="M2 2 Q-18 -6 -24 10 Q-8 16 2 2" fill="#16A34A" />
                  <circle cx="-6" cy="-7" r="5.5" fill="#DC2626" />
                  <circle cx="-11" cy="-3" r="4" fill="#F87171" />
                  <circle cx="-6" cy="-5" r="2" fill="#FDBA74" />
                </g>
              </g>
              {/* Bottom-right blue bud + green leaf */}
              <g transform="translate(246, 200)">
                <g className="animate-bloom-in" style={{ animationDelay: '420ms' }}>
                  <path d="M-2 2 Q18 -6 24 10 Q8 16 -2 2" fill="#16A34A" />
                  <circle cx="6" cy="-7" r="5.5" fill="#2563EB" />
                  <circle cx="11" cy="-2" r="4" fill="#60A5FA" />
                  <circle cx="6" cy="-5" r="2" fill="#FDE68A" />
                </g>
              </g>
            </g>
          )}
        </svg>
      </div>

      {/* Message blooms right below the drawn heart */}
      <div
        className="mt-2 transition-all duration-700"
        style={{
          opacity: isDone ? 1 : 0.25,
          transform: isDone ? 'translate3d(0, 0, 0)' : 'translate3d(0, 12px, 0)',
        }}
      >
        <h1 className="font-display text-balance text-3xl font-semibold leading-[1.15] tracking-tight text-[#1E1B24] sm:text-5xl">
          Merci à toi,{' '}
          <span className="italic" style={{ color: palette.accent }}>
            ma fleur.
          </span>
        </h1>

        <p className="mt-3 text-base leading-relaxed text-[#433B4C] sm:text-lg">
          Bonne année 2027 — et merci simplement d’être toi.
        </p>

        <p className="mt-2 text-xs font-medium text-[#6B5B6E]">
          Ce message était unique et ne se rejoue qu’une seule fois.
        </p>
      </div>

      {/* Optional copy & mailto fallback actions if she shared behaviors */}
      {hasBehaviors && (
        <div
          className="mt-7 flex flex-wrap items-center justify-center gap-3 transition-opacity duration-700"
          style={{ opacity: isDone ? 1 : 0 }}
        >
          {emailStatus !== 'sent' && (
            <a
              href={buildMailtoHref(draft)}
              className="inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-semibold text-white transition-transform duration-200 hover:-translate-y-0.5 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-red-300"
              style={{
                backgroundColor: palette.accent,
                boxShadow: `0 12px 26px -10px ${palette.accent}68`,
              }}
            >
              <Mail className="h-4 w-4" aria-hidden="true" />
              <span>Envoyer par e-mail</span>
            </a>
          )}

          <button
            type="button"
            onClick={handleCopy}
            className={`inline-flex cursor-pointer items-center gap-2 rounded-full px-5 py-3 text-sm font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-300 ${
              emailStatus === 'sent'
                ? 'bg-[#15803D] text-white'
                : 'border border-[#E5C9C9] bg-white/85 text-[#5C2424] hover:bg-white'
            }`}
          >
            {copied ? (
              <>
                <Check className="h-4 w-4" aria-hidden="true" />
                <span>Copié !</span>
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" aria-hidden="true" />
                <span>Copier ma réponse</span>
              </>
            )}
          </button>
        </div>
      )}
    </section>
  );
}
