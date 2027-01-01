import { ArrowRight, Check } from 'lucide-react';
import {
  BEHAVIOR_SUGGESTIONS,
  buildCombinedBehaviors,
  type FeedbackDraft,
  type ThemePalette,
} from '../utils/storyLogic';

interface StageQuestionProps {
  draft: FeedbackDraft;
  palette: ThemePalette;
  onChangeDraft: (next: FeedbackDraft) => void;
  onContinue: () => void;
}

export function StageQuestion({
  draft,
  palette,
  onChangeDraft,
  onContinue,
}: StageQuestionProps) {
  const combinedCount = buildCombinedBehaviors(draft).length;

  const toggleSuggestion = (item: string) => {
    const exists = draft.selectedSuggestions.includes(item);
    const nextSuggestions = exists
      ? draft.selectedSuggestions.filter((s) => s !== item)
      : [...draft.selectedSuggestions, item];
    onChangeDraft({
      ...draft,
      selectedSuggestions: nextSuggestions,
    });
  };

  return (
    <section
      className="animate-stage-enter relative z-20 mx-auto flex w-full max-w-2xl flex-col items-center px-6 py-4 text-center"
      aria-label="Question ouverte sur mes comportements"
    >
      <p
        className="mb-3 text-sm font-medium tracking-wide"
        style={{ color: palette.accentText }}
      >
        En toute sincérité
      </p>

      <h1 className="font-display text-balance text-3xl font-semibold leading-[1.2] tracking-tight text-[#2B1922] sm:text-4xl">
        Quels sont mes comportements qui t’agacent ou te gênent ?
      </h1>

      <p className="mt-4 max-w-lg text-base leading-relaxed text-[#334155]">
        Tu peux tout me dire librement, sans filtre. Tu peux choisir une piste
        ci-dessous, écrire avec tes mots, ou passer directement à la suite.
      </p>

      <div
        className="mt-7 w-full rounded-3xl p-5 text-left sm:p-7"
        style={{
          backgroundColor: 'rgba(255, 255, 255, 0.78)',
          boxShadow:
            '0 22px 54px -26px rgba(29, 78, 216, 0.22), 0 0 0 1px rgba(255,255,255,0.88) inset',
          backdropFilter: 'blur(12px)',
        }}
      >
        {/* Optional interactive selection buttons */}
        <p className="mb-3 text-xs font-semibold text-[#1E3A8A]">
          Des idées (tu peux en sélectionner plusieurs)
        </p>
        <div className="flex flex-wrap gap-2">
          {BEHAVIOR_SUGGESTIONS.map((item) => {
            const active = draft.selectedSuggestions.includes(item);
            return (
              <button
                key={item}
                type="button"
                aria-pressed={active}
                onClick={() => toggleSuggestion(item)}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-medium transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 sm:text-sm"
                style={{
                  backgroundColor: active ? palette.accent : 'rgba(29, 78, 216, 0.09)',
                  color: active ? '#FFFFFF' : '#1E3A8A',
                }}
              >
                {active && <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
                <span>{item}</span>
              </button>
            );
          })}
        </div>

        {/* Free-form textarea */}
        <label
          htmlFor="behaviors-textarea"
          className="mt-5 mb-2 block text-xs font-semibold text-[#1E3A8A]"
        >
          Ou écris ce que tu as sur le cœur
        </label>
        <textarea
          id="behaviors-textarea"
          rows={3}
          maxLength={1500}
          value={draft.customNote}
          onChange={(e) =>
            onChangeDraft({
              ...draft,
              customNote: e.target.value,
            })
          }
          placeholder="Par exemple : quand je ne réponds pas vite, ou quand je fais semblant que tout va bien…"
          className="w-full resize-none rounded-2xl border border-[#BFDBFE] bg-white/95 px-4 py-3 text-sm leading-relaxed text-[#1E293B] placeholder:text-[#64748B] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/25 sm:text-base"
        />

        <div className="mt-5 flex flex-col items-center justify-between gap-3 sm:flex-row">
          <p className="text-xs text-[#475569]">
            {combinedCount > 0
              ? `${combinedCount} point${combinedCount > 1 ? 's' : ''} noté${combinedCount > 1 ? 's' : ''} avec attention`
              : 'Rien n’est obligatoire — avance quand tu veux.'}
          </p>

          <button
            type="button"
            onClick={onContinue}
            className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-full px-7 py-3 text-sm font-semibold text-white transition-transform duration-200 hover:-translate-y-0.5 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-300 sm:w-auto sm:text-base"
            style={{
              backgroundColor: palette.accent,
              boxShadow: `0 12px 28px -10px ${palette.accent}70`,
            }}
          >
            <span>{combinedCount > 0 ? 'Envoyer au renard' : 'Continuer'}</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </section>
  );
}
