import { useCallback, useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { ParticleCanvas, type ParticleCanvasHandle } from './components/ParticleCanvas';
import { StageYears } from './components/StageYears';
import { StageMerci } from './components/StageMerci';
import { StageQuestion } from './components/StageQuestion';
import { StageRenard } from './components/StageRenard';
import { StageCoeur } from './components/StageCoeur';
import { StageProgress } from './components/StageProgress';
import {
  START_YEAR,
  TARGET_YEAR,
  STAGE_LABELS,
  getInitialSessionState,
  getNextStage,
  getNextYearState,
  getPaletteForState,
  parseStageParam,
  type FeedbackDraft,
  type StageId,
} from './utils/storyLogic';
import {
  playBurstChord,
  playHeartBloom,
  playTransitionTone,
  playYearChime,
} from './utils/sound';
import {
  sendFeedbackByEmail,
  type EmailSendStatus,
} from './utils/feedbackEmail';

const FEEDBACK_STORAGE_KEY = 'ma_fleur_feedback_v1';
const COMPLETED_STORAGE_KEY = 'ma_fleur_completed_v1';
const EMAIL_SENT_STORAGE_KEY = 'ma_fleur_email_sent_v1';

function loadSavedDraft(): FeedbackDraft {
  try {
    const raw = window.localStorage.getItem(FEEDBACK_STORAGE_KEY);
    if (!raw) return { selectedSuggestions: [], customNote: '' };
    const parsed = JSON.parse(raw) as Partial<FeedbackDraft>;
    return {
      selectedSuggestions: Array.isArray(parsed.selectedSuggestions)
        ? parsed.selectedSuggestions.filter((x): x is string => typeof x === 'string')
        : [],
      customNote: typeof parsed.customNote === 'string' ? parsed.customNote : '',
    };
  } catch {
    return { selectedSuggestions: [], customNote: '' };
  }
}

function loadCompletedFlag(): boolean {
  try {
    return window.localStorage.getItem(COMPLETED_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

function loadEmailSentFlag(): boolean {
  try {
    return window.localStorage.getItem(EMAIL_SENT_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

export default function App() {
  const initialRef = useRef(
    typeof window === 'undefined'
      ? { stage: 'years' as StageId, year: START_YEAR, isLockedComplete: false }
      : getInitialSessionState(
          loadCompletedFlag(),
          parseStageParam(new URLSearchParams(window.location.search).get('stage')),
        ),
  );

  const [stage, setStage] = useState<StageId>(initialRef.current.stage);
  const [year, setYear] = useState<number>(initialRef.current.year);
  const [alreadyCompleted] = useState<boolean>(initialRef.current.isLockedComplete);
  const [isBursting, setIsBursting] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [draft, setDraft] = useState<FeedbackDraft>(() =>
    typeof window === 'undefined' ? { selectedSuggestions: [], customNote: '' } : loadSavedDraft(),
  );
  const [emailStatus, setEmailStatus] = useState<EmailSendStatus>(() =>
    typeof window !== 'undefined' && loadEmailSentFlag() ? 'sent' : 'idle',
  );

  const canvasRef = useRef<ParticleCanvasHandle | null>(null);
  const burstTimerRef = useRef<number | null>(null);

  const palette = getPaletteForState(stage, year);

  // Sync body state for accessibility and deterministic inspection
  useEffect(() => {
    document.body.dataset.stage = stage;
    document.body.dataset.year = String(year);
    document.body.dataset.completed = String(stage === 'coeur' || alreadyCompleted);
    document.body.dataset.emailStatus = emailStatus;
  }, [stage, year, alreadyCompleted, emailStatus]);

  // Persist one-time completion as soon as the final heart stage is reached
  useEffect(() => {
    if (stage === 'coeur') {
      try {
        window.localStorage.setItem(COMPLETED_STORAGE_KEY, 'true');
      } catch {
        // Storage unavailable
      }
    }
  }, [stage]);

  // Persist user's answers cleanly in localStorage
  useEffect(() => {
    try {
      window.localStorage.setItem(FEEDBACK_STORAGE_KEY, JSON.stringify(draft));
    } catch {
      // Storage unavailable
    }
  }, [draft]);

  useEffect(() => {
    return () => {
      if (burstTimerRef.current) window.clearTimeout(burstTimerRef.current);
    };
  }, []);

  const triggerBurstHighlight = useCallback(() => {
    setIsBursting(false);
    window.requestAnimationFrame(() => {
      setIsBursting(true);
      if (burstTimerRef.current) window.clearTimeout(burstTimerRef.current);
      burstTimerRef.current = window.setTimeout(() => setIsBursting(false), 1100);
    });
  }, []);

  const handleYearClick = useCallback(
    (originX: number, originY: number) => {
      const step = getNextYearState(year);

      if (step.didBurst) {
        setYear(step.nextYear);
        playBurstChord(soundEnabled);
        triggerBurstHighlight();
        canvasRef.current?.burst(originX, originY, 120, 'grand');
        window.setTimeout(() => {
          canvasRef.current?.centerBurst(65, 'grand');
        }, 260);
        return;
      }

      if (year >= TARGET_YEAR) {
        playBurstChord(soundEnabled);
        canvasRef.current?.burst(originX, originY, 55, 'grand');
        return;
      }

      setYear(step.nextYear);
      playYearChime(step.nextYear - START_YEAR, soundEnabled);
      canvasRef.current?.burst(originX, originY, 18 + Math.floor((step.nextYear - START_YEAR) * 1.4), 'soft');
    },
    [year, soundEnabled, triggerBurstHighlight],
  );

  const goToNextStage = useCallback(() => {
    setStage((prev) => {
      const next = getNextStage(prev);
      playTransitionTone(soundEnabled);
      if (next === 'merci' || next === 'renard') {
        canvasRef.current?.centerBurst(30, 'soft');
      }
      return next;
    });
  }, [soundEnabled]);

  const handleQuestionContinue = useCallback(() => {
    const hasContent =
      draft.selectedSuggestions.length > 0 || draft.customNote.trim().length > 0;

    if (hasContent && emailStatus !== 'sent' && emailStatus !== 'sending') {
      setEmailStatus('sending');
      sendFeedbackByEmail(draft).then((result) => {
        setEmailStatus(result);
        if (result === 'sent') {
          try {
            window.localStorage.setItem(EMAIL_SENT_STORAGE_KEY, 'true');
          } catch {
            // Storage unavailable
          }
        }
      });
    }

    goToNextStage();
  }, [draft, emailStatus, goToNextStage]);

  const handleHeartComplete = useCallback(() => {
    playHeartBloom(soundEnabled);
    canvasRef.current?.centerBurst(64, 'grand');
  }, [soundEnabled]);

  return (
    <div
      className="relative flex min-h-screen w-full flex-col justify-between overflow-hidden transition-colors duration-700 ease-out"
      style={{ backgroundColor: palette.bg }}
    >
      {/* Vivid harmonious 4-color ambient orbs: bleu, rouge, vert, orange */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
        <div
          className="animate-orb-a absolute -left-24 -top-24 h-[440px] w-[440px] rounded-full opacity-45 blur-[95px]"
          style={{ backgroundColor: palette.orbA }}
        />
        <div
          className="animate-orb-b absolute -right-24 -top-16 h-[420px] w-[420px] rounded-full opacity-42 blur-[95px]"
          style={{ backgroundColor: palette.orbD }}
        />
        <div
          className="animate-orb-b absolute -bottom-28 -left-16 h-[440px] w-[440px] rounded-full opacity-42 blur-[95px]"
          style={{ backgroundColor: palette.orbC, animationDelay: '-5s' }}
        />
        <div
          className="animate-orb-a absolute -bottom-24 -right-24 h-[460px] w-[460px] rounded-full opacity-45 blur-[95px]"
          style={{ backgroundColor: palette.orbB, animationDelay: '-3s' }}
        />
      </div>

      {/* Fullscreen 2D Canvas for gentle floating petals & celebratory bursts */}
      <ParticleCanvas
        ref={canvasRef}
        colors={palette.particleColors}
        ambientDensity={stage === 'coeur' ? 28 : 20}
        petalMode={stage !== 'question'}
      />

      {/* Minimal quiet header (no back button — one-time forward flow) */}
      <header className="relative z-20 flex w-full items-center justify-between px-5 pt-5 sm:px-8 sm:pt-6">
        <div className="min-w-[40px]" aria-hidden="true" />

        <span className="font-display text-sm font-medium tracking-wide text-[#3D3342]">
          {STAGE_LABELS[stage]}
        </span>

        <button
          type="button"
          onClick={() => setSoundEnabled((prev) => !prev)}
          aria-label={soundEnabled ? 'Couper la musique douce' : 'Activer la musique douce'}
          aria-pressed={!soundEnabled}
          className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-white/65 text-[#332B38] transition-colors hover:bg-white/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-300"
        >
          {soundEnabled ? (
            <Volume2 className="h-4 w-4" aria-hidden="true" />
          ) : (
            <VolumeX className="h-4 w-4" aria-hidden="true" />
          )}
        </button>
      </header>

      {/* Main animated stage area */}
      <main className="relative z-20 flex flex-1 items-center justify-center py-6">
        {stage === 'years' && (
          <StageYears
            key="stage-years"
            year={year}
            isBursting={isBursting}
            palette={palette}
            onYearClick={handleYearClick}
            onContinue={goToNextStage}
          />
        )}

        {stage === 'merci' && (
          <StageMerci
            key="stage-merci"
            palette={palette}
            onContinue={goToNextStage}
          />
        )}

        {stage === 'question' && (
          <StageQuestion
            key="stage-question"
            draft={draft}
            palette={palette}
            onChangeDraft={setDraft}
            onContinue={handleQuestionContinue}
          />
        )}

        {stage === 'renard' && (
          <StageRenard
            key="stage-renard"
            draft={draft}
            palette={palette}
            emailStatus={emailStatus}
            onContinue={goToNextStage}
          />
        )}

        {stage === 'coeur' && (
          <StageCoeur
            key="stage-coeur"
            draft={draft}
            palette={palette}
            alreadyCompleted={alreadyCompleted}
            emailStatus={emailStatus}
            onHeartComplete={handleHeartComplete}
          />
        )}
      </main>

      {/* Non-clickable colorful progress bar */}
      <StageProgress currentStage={stage} />
    </div>
  );
}
