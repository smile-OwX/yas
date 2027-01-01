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
  playFireworkBurst,
  playHeartBloom,
  playTransitionTone,
  playYearChime,
  startAmbientMelody,
  stopAmbientMelody,
  unlockAudio,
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
  const [audioStarted, setAudioStarted] = useState(false);
  const [draft, setDraft] = useState<FeedbackDraft>(() =>
    typeof window === 'undefined' ? { selectedSuggestions: [], customNote: '' } : loadSavedDraft(),
  );
  const [emailStatus, setEmailStatus] = useState<EmailSendStatus>(() =>
    typeof window !== 'undefined' && loadEmailSentFlag() ? 'sent' : 'idle',
  );

  const canvasRef = useRef<ParticleCanvasHandle | null>(null);
  const burstTimerRef = useRef<number | null>(null);
  const fireworkTimersRef = useRef<number[]>([]);
  const fireworkIntervalRef = useRef<number | null>(null);

  const palette = getPaletteForState(stage, year);

  // Start music-box loop on first user gesture when sound is enabled
  useEffect(() => {
    if (!soundEnabled) {
      stopAmbientMelody();
      return;
    }
    if (audioStarted) {
      startAmbientMelody();
    }
    const handleFirstGesture = () => {
      unlockAudio();
      setAudioStarted(true);
      startAmbientMelody();
    };
    window.addEventListener('pointerdown', handleFirstGesture, { once: true });
    return () => {
      window.removeEventListener('pointerdown', handleFirstGesture);
    };
  }, [soundEnabled, audioStarted]);

  useEffect(() => {
    return () => {
      stopAmbientMelody();
    };
  }, []);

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

  const clearFireworks = useCallback(() => {
    fireworkTimersRef.current.forEach((id) => window.clearTimeout(id));
    fireworkTimersRef.current = [];
    if (fireworkIntervalRef.current !== null) {
      window.clearInterval(fireworkIntervalRef.current);
      fireworkIntervalRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      if (burstTimerRef.current) window.clearTimeout(burstTimerRef.current);
      clearFireworks();
    };
  }, [clearFireworks]);

  // Keep gentle celebratory fireworks going while the user admires 2027
  useEffect(() => {
    if (stage === 'years' && year >= TARGET_YEAR) {
      const startRepeat = () => {
        if (fireworkIntervalRef.current !== null) return;
        fireworkIntervalRef.current = window.setInterval(() => {
          const w = window.innerWidth;
          const h = window.innerHeight;
          const leftSide = Math.random() < 0.5;
          const tx = leftSide ? w * (0.14 + Math.random() * 0.24) : w * (0.62 + Math.random() * 0.24);
          const ty = h * (0.16 + Math.random() * 0.3);
          canvasRef.current?.launchFirework(tx, ty);
        }, 2800);
      };
      startRepeat();
      return () => {
        if (fireworkIntervalRef.current !== null) {
          window.clearInterval(fireworkIntervalRef.current);
          fireworkIntervalRef.current = null;
        }
      };
    }
    clearFireworks();
  }, [stage, year, clearFireworks]);

  const launchFireworksFinale = useCallback(() => {
    const w = window.innerWidth;
    const h = window.innerHeight;

    // Immediate vivid twin bursts framing 2027 cleanly
    canvasRef.current?.fireworkBurst(w * 0.24, h * 0.28, '#2563EB', '#FACC15');
    canvasRef.current?.fireworkBurst(w * 0.76, h * 0.26, '#DC2626', '#FB923C');

    const schedule: Array<{ delay: number; tx: number; ty: number }> = [
      { delay: 360, tx: w * 0.16, ty: h * 0.42 },
      { delay: 760, tx: w * 0.84, ty: h * 0.38 },
      { delay: 1180, tx: w * 0.32, ty: h * 0.18 },
      { delay: 1620, tx: w * 0.68, ty: h * 0.18 },
      { delay: 2100, tx: w * 0.2, ty: h * 0.24 },
    ];

    schedule.forEach(({ delay, tx, ty }) => {
      const id = window.setTimeout(() => {
        canvasRef.current?.launchFirework(tx, ty);
      }, delay);
      fireworkTimersRef.current.push(id);
    });
  }, []);

  const handleFireworkBoom = useCallback(() => {
    playFireworkBurst(soundEnabled);
  }, [soundEnabled]);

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
        canvasRef.current?.burst(originX, originY, 100, 'grand');
        launchFireworksFinale();
        return;
      }

      if (year >= TARGET_YEAR) {
        playBurstChord(soundEnabled);
        canvasRef.current?.burst(originX, originY, 45, 'grand');
        canvasRef.current?.fireworkBurst(
          Math.max(90, Math.min(window.innerWidth - 90, originX + (Math.random() - 0.5) * 260)),
          Math.max(90, window.innerHeight * (0.18 + Math.random() * 0.25)),
        );
        canvasRef.current?.launchFirework();
        return;
      }

      setYear(step.nextYear);
      playYearChime(step.nextYear - START_YEAR, soundEnabled);
      canvasRef.current?.burst(originX, originY, 18 + Math.floor((step.nextYear - START_YEAR) * 1.4), 'soft');
    },
    [year, soundEnabled, triggerBurstHighlight, launchFireworksFinale],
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

  const handleToggleSound = () => {
    setSoundEnabled((prev) => {
      const next = !prev;
      if (next) {
        unlockAudio();
        setAudioStarted(true);
        startAmbientMelody();
        playTransitionTone(true);
      } else {
        stopAmbientMelody();
      }
      return next;
    });
  };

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

      {/* Fullscreen 2D Canvas for floating drawn flowers, fireworks & bursts */}
      <ParticleCanvas
        ref={canvasRef}
        colors={palette.particleColors}
        ambientDensity={stage === 'coeur' ? 28 : 20}
        petalMode={stage !== 'question'}
        onFireworkBoom={handleFireworkBoom}
      />

      {/* Minimal quiet header (no back button — one-time forward flow) */}
      <header className="relative z-20 flex w-full items-center justify-between px-5 pt-5 sm:px-8 sm:pt-6">
        <div className="min-w-[68px]" aria-hidden="true" />

        <span className="font-display text-sm font-medium tracking-wide text-[#3D3342]">
          {STAGE_LABELS[stage]}
        </span>

        <button
          type="button"
          onClick={handleToggleSound}
          aria-label={soundEnabled ? 'Couper la musique douce' : 'Activer la musique douce'}
          aria-pressed={!soundEnabled}
          className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full bg-white/75 px-3.5 text-xs font-semibold text-[#332B38] shadow-sm transition-colors hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-300"
        >
          {soundEnabled ? (
            <>
              <Volume2 className="h-4 w-4 text-[#1D4ED8]" aria-hidden="true" />
              <span>Son</span>
            </>
          ) : (
            <>
              <VolumeX className="h-4 w-4 text-[#64748B]" aria-hidden="true" />
              <span>Muet</span>
            </>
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
