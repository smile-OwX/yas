import { STAGE_ORDER, type StageId } from '../utils/storyLogic';

const DOT_COLORS = ['#2563EB', '#16A34A', '#2563EB', '#EA580C', '#DC2626'];

interface StageProgressProps {
  currentStage: StageId;
}

export function StageProgress({ currentStage }: StageProgressProps) {
  const activeIdx = STAGE_ORDER.indexOf(currentStage);

  return (
    <div
      role="progressbar"
      aria-label="Progression"
      aria-valuemin={1}
      aria-valuemax={STAGE_ORDER.length}
      aria-valuenow={activeIdx + 1}
      className="relative z-20 flex w-full items-center justify-center px-4 pb-6 pt-3"
    >
      <div className="flex items-center gap-2.5 sm:gap-3.5">
        {STAGE_ORDER.map((stageId, idx) => {
          const isCurrent = stageId === currentStage;
          const isPast = idx < activeIdx;
          const dotColor = DOT_COLORS[idx] ?? '#DC2626';
          return (
            <span
              key={stageId}
              className="block rounded-full transition-all duration-300"
              style={{
                width: isCurrent ? '28px' : '9px',
                height: '9px',
                backgroundColor: isCurrent
                  ? dotColor
                  : isPast
                    ? `${dotColor}80`
                    : 'rgba(30, 27, 36, 0.16)',
              }}
            />
          );
        })}
      </div>
    </div>
  );
}
