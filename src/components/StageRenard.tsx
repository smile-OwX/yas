import { useState } from 'react';
import { ArrowRight, Check, Mail } from 'lucide-react';
import {
  buildCombinedBehaviors,
  type FeedbackDraft,
  type ThemePalette,
} from '../utils/storyLogic';
import { buildMailtoHref, type EmailSendStatus } from '../utils/feedbackEmail';
import foxImage from '../assets/images/anime_fox_cute.png';

const FOX_IMAGE_PATH = foxImage;

interface StageRenardProps {
  draft: FeedbackDraft;
  palette: ThemePalette;
  emailStatus: EmailSendStatus;
  onContinue: () => void;
}

export function StageRenard({
  draft,
  palette,
  emailStatus,
  onContinue,
}: StageRenardProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const sharedItems = buildCombinedBehaviors(draft);

  return (
    <section
      className="animate-stage-enter relative z-20 mx-auto flex w-full max-w-4xl flex-col items-center justify-center px-6 py-4 lg:flex-row lg:items-center lg:gap-10"
      aria-label="Message du petit renard"
    >
      {/* Cute floating anime fox illustration */}
      <div className="relative mb-3 flex w-full max-w-[210px] shrink-0 flex-col items-center justify-center sm:mb-5 sm:max-w-[300px] lg:mb-0 lg:w-[44%] lg:max-w-none">
        {!imgFailed ? (
          <>
            <img
              src={FOX_IMAGE_PATH}
              alt="Un joli petit renard de dessin animé qui tient une petite fleur"
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="animate-float-gentle relative z-10 max-h-[240px] w-full object-contain select-none sm:max-h-[340px]"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none mt-1 h-4 w-[58%] rounded-full bg-[#4A2512]/12 blur-md"
            />
          </>
        ) : (
          <div className="flex aspect-square w-full items-center justify-center rounded-full bg-amber-50/70 p-8">
            <svg viewBox="0 0 180 180" className="h-full w-full" aria-hidden="true">
              <polygon points="48,78 60,32 88,62" fill="#D96638" />
              <polygon points="132,78 120,32 92,62" fill="#D96638" />
              <polygon points="56,74 64,44 82,64" fill="#FFF3E5" />
              <polygon points="124,74 116,44 98,64" fill="#FFF3E5" />
              <ellipse cx="90" cy="94" rx="46" ry="38" fill="#E07142" />
              <path d="M44 94 Q90 128 136 94 Q122 132 90 132 Q58 132 44 94 Z" fill="#FFF7EE" />
              <circle cx="72" cy="88" r="5" fill="#2B1922" />
              <circle cx="108" cy="88" r="5" fill="#2B1922" />
              <circle cx="62" cy="100" r="6" fill="#F29B9B" opacity="0.55" />
              <circle cx="118" cy="100" r="6" fill="#F29B9B" opacity="0.55" />
              <circle cx="90" cy="102" r="5" fill="#2B1922" />
            </svg>
          </div>
        )}
      </div>

      {/* Sincere speech card from the little fox */}
      <div className="flex max-w-xl flex-col items-center lg:items-start">
        <div
          className="relative rounded-[1.75rem] p-5 text-center sm:rounded-[2rem] sm:p-8 lg:text-left"
          style={{
            backgroundColor: 'rgba(255, 255, 255, 0.78)',
            boxShadow:
              '0 24px 60px -28px rgba(138, 62, 32, 0.28), 0 0 0 1px rgba(255,255,255,0.9) inset',
            backdropFilter: 'blur(14px)',
          }}
        >
          <p
            className="mb-2 text-xs font-medium tracking-wide sm:mb-3 sm:text-sm"
            style={{ color: palette.accentText }}
          >
            Le petit renard te murmure
          </p>

          <h1 className="font-display text-balance text-2xl font-semibold leading-[1.22] text-[#2B1922] sm:text-3xl">
            « Désolé si je t’agace… »
          </h1>

          <p className="mt-3 text-sm leading-relaxed text-[#4C3328] sm:mt-4 sm:text-lg">
            Je vais changer dans la mesure du possible, et je devais déjà le faire
            depuis longtemps.
          </p>

          <p className="font-display mt-3 text-base font-medium italic leading-relaxed text-[#9C3E1E] sm:mt-4 sm:text-xl">
            Toi, tu es presque parfaite… donc tu peux aller encore plus loin.
          </p>

          {sharedItems.length > 0 && (
            <div className="mt-4 border-t border-[#ECDDD0] pt-3 text-left sm:mt-5 sm:pt-4">
              <p className="text-xs font-medium text-[#7A5443]">
                Promis, je garde précieusement ce que tu m’as dit ({sharedItems.length}) :
              </p>
              <p className="mt-1 text-xs leading-relaxed text-[#573B2E] sm:mt-1.5 sm:text-sm">
                {sharedItems.join(' · ')}
              </p>

              {emailStatus === 'sending' && (
                <p className="mt-2 text-xs text-[#8A5A44]">
                  Envoi de ton message en cours…
                </p>
              )}
              {emailStatus === 'sent' && (
                <p className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-[#15803D]">
                  <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>C’est bien envoyé par e-mail.</span>
                </p>
              )}
              {(emailStatus === 'needs_activation' || emailStatus === 'error') && (
                <a
                  href={buildMailtoHref(draft)}
                  className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-[#C2410C] underline underline-offset-2 hover:text-[#9A3412]"
                >
                  <Mail className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Envoyer aussi via mon application mail</span>
                </a>
              )}
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={onContinue}
          className="mt-5 inline-flex cursor-pointer items-center gap-2.5 rounded-full px-8 py-3 text-sm font-semibold text-white transition-transform duration-200 hover:-translate-y-0.5 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orange-300 sm:mt-7 sm:py-3.5 sm:text-base"
          style={{
            backgroundColor: palette.accent,
            boxShadow: `0 14px 32px -10px ${palette.accent}68`,
          }}
        >
          <span>Une dernière surprise</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </section>
  );
}
