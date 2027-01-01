import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import type { ThemePalette } from '../utils/storyLogic';
import bouquetImage from '../assets/images/anime_flower_bouquet.png';

const BOUQUET_IMAGE_PATH = bouquetImage;

interface StageMerciProps {
  palette: ThemePalette;
  onContinue: () => void;
}

export function StageMerci({ palette, onContinue }: StageMerciProps) {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <section
      className="animate-stage-enter relative z-20 mx-auto flex w-full max-w-4xl flex-col items-center justify-center px-6 py-4 lg:flex-row lg:items-center lg:gap-12"
      aria-label="Message de remerciement"
    >
      {/* Cute floating anime flower bouquet */}
      <div className="relative mb-6 flex w-full max-w-[260px] shrink-0 flex-col items-center justify-center sm:max-w-[330px] lg:mb-0 lg:w-[44%] lg:max-w-none">
        {!imgFailed ? (
          <>
            <img
              src={BOUQUET_IMAGE_PATH}
              alt="Bouquet de fleurs dessiné style animé en rouge, bleu, orange et vert"
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="animate-float-flower relative z-10 max-h-[340px] w-full object-contain select-none sm:max-h-[390px]"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none mt-1 h-4 w-[52%] rounded-full bg-[#2B1922]/10 blur-md"
            />
          </>
        ) : (
          <div className="flex aspect-[4/3] w-full items-center justify-center rounded-3xl bg-white/60 p-8">
            <svg viewBox="0 0 180 140" className="h-full w-full" aria-hidden="true">
              <path d="M90 120 Q88 78 90 48" stroke="#6B8E72" strokeWidth="3" fill="none" />
              <path d="M90 116 Q72 82 58 60" stroke="#6B8E72" strokeWidth="2.5" fill="none" />
              <path d="M90 116 Q108 82 122 60" stroke="#6B8E72" strokeWidth="2.5" fill="none" />
              <circle cx="90" cy="44" r="16" fill="#E9806E" />
              <circle cx="90" cy="44" r="6" fill="#F8D27A" />
              <circle cx="56" cy="56" r="13" fill="#F0A6B8" />
              <circle cx="56" cy="56" r="5" fill="#F8D27A" />
              <circle cx="124" cy="56" r="13" fill="#F3BA63" />
              <circle cx="124" cy="56" r="5" fill="#FFF3D4" />
            </svg>
          </div>
        )}
      </div>

      {/* Heartfelt gratitude copy */}
      <div className="flex max-w-xl flex-col items-center text-center lg:items-start lg:text-left">
        <p
          className="mb-3 text-sm font-medium tracking-wide"
          style={{ color: palette.accentText }}
        >
          Du fond du cœur
        </p>

        <h1 className="font-display text-balance text-3xl font-semibold leading-[1.18] tracking-tight text-[#2B1922] sm:text-5xl">
          Merci pour tout ce que tu as fait pour moi.
        </h1>

        <p className="mt-5 max-w-lg text-base leading-relaxed text-[#583B46] sm:text-lg">
          Pour ta présence, ta patience, tes attentions et tous ces petits moments
          qui rendent les journées plus douces. Je ne le dis peut-être pas assez
          souvent, mais ça compte énormément pour moi.
        </p>

        <button
          type="button"
          onClick={onContinue}
          className="mt-8 inline-flex cursor-pointer items-center gap-2.5 rounded-full px-8 py-3.5 text-base font-semibold text-white transition-transform duration-200 hover:-translate-y-0.5 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-rose-300"
          style={{
            backgroundColor: palette.accent,
            boxShadow: `0 14px 32px -10px ${palette.accent}68`,
          }}
        >
          <span>Continuer</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </section>
  );
}
