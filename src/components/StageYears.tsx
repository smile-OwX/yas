import { useState, useRef, type MouseEvent } from 'react';
import { ArrowRight } from 'lucide-react';
import {
  START_YEAR,
  TARGET_YEAR,
  TOTAL_YEAR_CLICKS,
  getTensionLevel,
  getYearProgress,
  getYearWish,
  type ThemePalette,
} from '../utils/storyLogic';

interface StageYearsProps {
  year: number;
  isBursting: boolean;
  palette: ThemePalette;
  onYearClick: (originX: number, originY: number) => void;
  onContinue: () => void;
}

export function StageYears({
  year,
  isBursting,
  palette,
  onYearClick,
  onContinue,
}: StageYearsProps) {
  const [bumpKey, setBumpKey] = useState(0);
  const buttonRef = useRef<HTMLButtonElement | null>(null);

  const isComplete = year >= TARGET_YEAR;
  const progress = getYearProgress(year);
  const tension = getTensionLevel(year);
  const wish = getYearWish(year);
  const clicksDone = year - START_YEAR;
  const remaining = TARGET_YEAR - year;

  const handleTap = (e: MouseEvent<HTMLButtonElement>) => {
    const rect = buttonRef.current?.getBoundingClientRect();
    const originX =
      e.clientX > 0
        ? e.clientX
        : rect
          ? rect.left + rect.width / 2
          : window.innerWidth / 2;
    const originY =
      e.clientY > 0
        ? e.clientY
        : rect
          ? rect.top + rect.height / 2
          : window.innerHeight / 2;

    setBumpKey((k) => k + 1);
    onYearClick(originX, originY);
  };

  const tensionClass =
    tension === 'high'
      ? 'animate-tension-high'
      : tension === 'low'
        ? 'animate-tension-low'
        : '';

  return (
    <section
      className="animate-stage-enter relative z-20 flex w-full max-w-3xl flex-col items-center justify-center px-6 text-center"
      aria-label="Compteur des années de 2009 à 2027"
    >
      <p
        className="mb-3 text-sm font-medium tracking-wide"
        style={{ color: palette.accentText }}
      >
        {isComplete ? 'Éclosion réussie · 2027' : `Pour toi · ${START_YEAR} → ${TARGET_YEAR}`}
      </p>

      {/* Main interactive year centerpiece */}
      <div className="relative flex min-h-[210px] w-full items-center justify-center sm:min-h-[260px]">
        {/* Expanding shockwave rings on the 2027 burst */}
        {isBursting && (
          <>
            <span
              aria-hidden="true"
              className="animate-burst-ring pointer-events-none absolute left-1/2 top-1/2 h-64 w-64 rounded-full border-[3px]"
              style={{ borderColor: palette.accent }}
            />
            <span
              aria-hidden="true"
              className="animate-burst-ring pointer-events-none absolute left-1/2 top-1/2 h-48 w-48 rounded-full border-2"
              style={{
                borderColor: '#F5B041',
                animationDelay: '120ms',
              }}
            />
          </>
        )}

        {/* Radiant crack lines as 2026 nears bursting */}
        {!isComplete && tension !== 'none' && (
          <svg
            aria-hidden="true"
            viewBox="0 0 360 220"
            className="pointer-events-none absolute inset-0 mx-auto h-full w-full max-w-[440px]"
            style={{ opacity: tension === 'high' ? 0.85 : 0.4 }}
          >
            <g
              stroke={palette.accent}
              strokeWidth={tension === 'high' ? 2.5 : 1.5}
              strokeLinecap="round"
            >
              <line x1="180" y1="12" x2="180" y2={tension === 'high' ? 38 : 26} />
              <line x1="180" y1="208" x2="180" y2={tension === 'high' ? 182 : 194} />
              <line x1="42" y1="54" x2={tension === 'high' ? 76 : 60} y2="70" />
              <line x1="318" y1="54" x2={tension === 'high' ? 284 : 300} y2="70" />
              <line x1="36" y1="166" x2={tension === 'high' ? 72 : 56} y2="148" />
              <line x1="324" y1="166" x2={tension === 'high' ? 288 : 304} y2="148" />
              <line x1="104" y1="20" x2="118" y2={tension === 'high' ? 42 : 30} />
              <line x1="256" y1="20" x2="242" y2={tension === 'high' ? 42 : 30} />
            </g>
          </svg>
        )}

        <button
          ref={buttonRef}
          type="button"
          onClick={handleTap}
          data-testid="year-trigger"
          aria-label={
            isComplete
              ? 'Année 2027 atteinte, cliquer pour relancer des feux d’artifice'
              : `Année ${year}. Cliquer pour passer à ${year + 1}`
          }
          className="group relative cursor-pointer select-none rounded-[2.5rem] px-8 py-6 transition-shadow duration-200 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-rose-300 active:scale-[0.97] sm:px-14 sm:py-8"
          style={{
            backgroundColor: isComplete
              ? 'rgba(255, 255, 255, 0.72)'
              : 'rgba(255, 255, 255, 0.56)',
            boxShadow: isComplete
              ? `0 26px 70px -24px ${palette.accent}55, 0 0 0 1px rgba(255,255,255,0.85) inset`
              : tension === 'high'
                ? `0 22px 58px -20px ${palette.accent}66, 0 0 0 1.5px ${palette.accent}44 inset`
                : `0 18px 46px -22px rgba(90, 42, 54, 0.24), 0 0 0 1px rgba(255,255,255,0.75) inset`,
            backdropFilter: 'blur(14px)',
          }}
        >
          <span className={`block ${tensionClass}`}>
            <span
              key={`${year}-${bumpKey}`}
              className={`font-display tabular-nums block font-semibold leading-none tracking-tight ${
                isComplete ? 'animate-reveal-2027' : 'animate-year-bump'
              }`}
              style={{
                fontSize: 'clamp(4.4rem, 15vw, 8.8rem)',
                color: palette.accent,
              }}
            >
              {year}
            </span>
          </span>
        </button>
      </div>

      {/* Dynamic wish text for the current year */}
      <div className="mt-6 flex min-h-[4.2rem] max-w-xl flex-col items-center justify-center">
        <p
          key={year}
          data-testid="year-wish"
          className={`animate-wish-fade text-balance text-lg leading-relaxed sm:text-xl ${
            isComplete ? 'font-display font-medium italic' : 'font-normal'
          }`}
          style={{ color: isComplete ? '#2B1922' : '#4A2F3A' }}
        >
          {wish}
        </p>
      </div>

      {/* Minimal hairline progress track before burst */}
      {!isComplete ? (
        <div className="mt-7 flex w-full max-w-xs flex-col items-center gap-3">
          <div className="h-2 w-full overflow-hidden rounded-full bg-black/[0.08]">
            <div
              className="h-full rounded-full transition-transform duration-300 ease-out"
              style={{
                background: 'linear-gradient(90deg, #2563EB 0%, #16A34A 38%, #EA580C 72%, #DC2626 100%)',
                transformOrigin: 'left center',
                transform: `scaleX(${Math.max(0.04, progress)})`,
              }}
            />
          </div>
          <p className="text-xs font-medium text-[#6C4C58] tabular-nums">
            {clicksDone === 0
              ? 'Clique sur 2009 pour commencer'
              : remaining === 1
                ? 'Dernier clic pour faire éclater 2027'
                : `${clicksDone} / ${TOTAL_YEAR_CLICKS} clics · encore ${remaining} avant 2027`}
          </p>
        </div>
      ) : (
        <div className="animate-wish-fade mt-8 flex flex-col items-center gap-3">
          <button
            type="button"
            onClick={onContinue}
            className="inline-flex cursor-pointer items-center gap-2.5 rounded-full px-8 py-3.5 text-base font-semibold text-white transition-transform duration-200 hover:-translate-y-0.5 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-rose-300"
            style={{
              backgroundColor: palette.accent,
              boxShadow: `0 14px 32px -10px ${palette.accent}70`,
            }}
          >
            <span>Continuer</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
          <p className="text-xs text-[#6C4C58]">
            Tu peux encore cliquer sur 2027 pour relancer des feux d’artifice
          </p>
        </div>
      )}
    </section>
  );
}
