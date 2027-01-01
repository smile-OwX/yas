export type StageId = 'years' | 'merci' | 'question' | 'renard' | 'coeur';

export const STAGE_ORDER: readonly StageId[] = [
  'years',
  'merci',
  'question',
  'renard',
  'coeur',
] as const;

export const STAGE_LABELS: Record<StageId, string> = {
  years: 'Les années',
  merci: 'Merci',
  question: 'À cœur ouvert',
  renard: 'Petit renard',
  coeur: 'Ma fleur',
};

export const START_YEAR = 2009;
export const TARGET_YEAR = 2027;
export const TOTAL_YEAR_CLICKS = TARGET_YEAR - START_YEAR; // 18 clicks

export const YEAR_WISHES: Record<number, string> = {
  2009: 'Tout commence ici — clique pour lancer le voyage.',
  2010: 'Bonne année 2010 ! Que les jolis sourires t’accompagnent.',
  2011: 'Bonne année 2011 ! Plein de douceur et de petites joies.',
  2012: 'Bonne année 2012 ! Des rires lumineux et légers.',
  2013: 'Bonne année 2013 ! De belles découvertes chaque jour.',
  2014: 'Bonne année 2014 ! Que la chance croise toujours ta route.',
  2015: 'Bonne année 2015 ! Des moments doux qui restent longtemps.',
  2016: 'Bonne année 2016 ! De la tendresse et des rêves en grand.',
  2017: 'Bonne année 2017 ! Toujours plus de couleur dans tes journées.',
  2018: 'Bonne année 2018 ! Que tu te sentes entourée et comprise.',
  2019: 'Bonne année 2019 ! Une année remplie de belles étincelles.',
  2020: 'Bonne année 2020 ! De la force, du calme et du courage.',
  2021: 'Bonne année 2021 ! Des horizons ouverts et beaucoup d’espoir.',
  2022: 'Bonne année 2022 ! Ça commence à briller très fort…',
  2023: 'Bonne année 2023 ! Continue de cliquer, ça chauffe !',
  2024: 'Bonne année 2024 ! Plus que quelques petits clics…',
  2025: 'Bonne année 2025 ! Encore deux clics avant l’explosion !',
  2026: 'Bonne année 2026 ! Prête ? Dernier clic pour tout faire éclater !',
  2027: 'Bonne année 2027 ! Même si ce n’est pas encore demain, je voulais déjà te la souhaiter.',
};

export const BEHAVIOR_SUGGESTIONS: readonly string[] = [
  'Répondre parfois trop tard',
  'Être trop têtu',
  'Ne pas assez écouter',
  'Faire la tête sans parler',
  'Oublier certains détails',
  'Être un peu maladroit',
] as const;

export interface YearStepResult {
  nextYear: number;
  didBurst: boolean;
  isComplete: boolean;
}

export function getNextYearState(currentYear: number): YearStepResult {
  if (currentYear >= TARGET_YEAR) {
    return {
      nextYear: TARGET_YEAR,
      didBurst: false,
      isComplete: true,
    };
  }
  const safeYear = Math.max(START_YEAR, Math.floor(currentYear));
  const nextYear = safeYear + 1;
  return {
    nextYear,
    didBurst: nextYear === TARGET_YEAR,
    isComplete: nextYear === TARGET_YEAR,
  };
}

export function getYearProgress(year: number): number {
  const clamped = Math.min(TARGET_YEAR, Math.max(START_YEAR, year));
  return (clamped - START_YEAR) / TOTAL_YEAR_CLICKS;
}

/**
 * Returns 0 for early years, 'low' for building energy (2020-2023),
 * and 'high' right before bursting (2024-2026).
 */
export function getTensionLevel(year: number): 'none' | 'low' | 'high' {
  if (year >= TARGET_YEAR) return 'none';
  if (year >= 2024) return 'high';
  if (year >= 2020) return 'low';
  return 'none';
}

export function getYearWish(year: number): string {
  const clamped = Math.min(TARGET_YEAR, Math.max(START_YEAR, Math.round(year)));
  return YEAR_WISHES[clamped] ?? `Bonne année ${clamped} !`;
}

export function getNextStage(stage: StageId): StageId {
  const idx = STAGE_ORDER.indexOf(stage);
  if (idx === -1 || idx >= STAGE_ORDER.length - 1) return stage;
  return STAGE_ORDER[idx + 1];
}

export function getPrevStage(stage: StageId): StageId {
  const idx = STAGE_ORDER.indexOf(stage);
  if (idx <= 0) return STAGE_ORDER[0];
  return STAGE_ORDER[idx - 1];
}

export function parseStageParam(value: string | null | undefined): StageId | null {
  if (!value) return null;
  const normalized = value.trim().toLowerCase();
  if ((STAGE_ORDER as readonly string[]).includes(normalized)) {
    return normalized as StageId;
  }
  return null;
}

export interface ThemePalette {
  bg: string;
  orbA: string; // Bleu
  orbB: string; // Rouge
  orbC: string; // Vert
  orbD: string; // Orange
  accent: string;
  accentHover: string;
  accentSoft: string;
  accentText: string;
  particleColors: string[];
}

const FOUR_COLOR_PARTICLES = [
  '#2563EB', // bleu
  '#DC2626', // rouge
  '#16A34A', // vert
  '#EA580C', // orange
  '#3B82F6', // bleu clair
  '#F97316', // orange vif
];

export function getPaletteForState(stage: StageId, year: number): ThemePalette {
  const sharedOrbs = {
    orbA: '#60A5FA', // bleu
    orbB: '#F87171', // rouge
    orbC: '#4ADE80', // vert
    orbD: '#FB923C', // orange
    particleColors: FOUR_COLOR_PARTICLES,
  };

  if (stage === 'years') {
    if (year >= 2024) {
      return {
        bg: '#FFF6F4',
        ...sharedOrbs,
        accent: '#DC2626',
        accentHover: '#B91C1C',
        accentSoft: 'rgba(220, 38, 38, 0.12)',
        accentText: '#991B1B',
      };
    }
    if (year >= 2019) {
      return {
        bg: '#FFF8F1',
        ...sharedOrbs,
        accent: '#C2410C',
        accentHover: '#9A3412',
        accentSoft: 'rgba(194, 65, 12, 0.12)',
        accentText: '#9A3412',
      };
    }
    if (year >= 2014) {
      return {
        bg: '#F3FCF6',
        ...sharedOrbs,
        accent: '#15803D',
        accentHover: '#166534',
        accentSoft: 'rgba(21, 128, 61, 0.12)',
        accentText: '#166534',
      };
    }
    return {
      bg: '#F3F8FF',
      ...sharedOrbs,
      accent: '#1D4ED8',
      accentHover: '#1E40AF',
      accentSoft: 'rgba(29, 78, 216, 0.12)',
      accentText: '#1E40AF',
    };
  }

  if (stage === 'merci') {
    return {
      bg: '#F4FCF7',
      ...sharedOrbs,
      accent: '#15803D',
      accentHover: '#166534',
      accentSoft: 'rgba(21, 128, 61, 0.12)',
      accentText: '#166534',
    };
  }

  if (stage === 'question') {
    return {
      bg: '#F3F8FF',
      ...sharedOrbs,
      accent: '#1D4ED8',
      accentHover: '#1E40AF',
      accentSoft: 'rgba(29, 78, 216, 0.12)',
      accentText: '#1E40AF',
    };
  }

  if (stage === 'renard') {
    return {
      bg: '#FFF7F0',
      ...sharedOrbs,
      accent: '#C2410C',
      accentHover: '#9A3412',
      accentSoft: 'rgba(194, 65, 12, 0.12)',
      accentText: '#9A3412',
    };
  }

  // coeur finale
  return {
    bg: '#FFF5F5',
    ...sharedOrbs,
    accent: '#DC2626',
    accentHover: '#B91C1C',
    accentSoft: 'rgba(220, 38, 38, 0.12)',
    accentText: '#991B1B',
  };
}

export interface InitialSessionState {
  stage: StageId;
  year: number;
  isLockedComplete: boolean;
}

export function getInitialSessionState(
  savedCompleted: boolean,
  paramStage: StageId | null,
): InitialSessionState {
  if (savedCompleted) {
    return {
      stage: 'coeur',
      year: TARGET_YEAR,
      isLockedComplete: true,
    };
  }
  const startStage = paramStage ?? 'years';
  return {
    stage: startStage,
    year: startStage === 'years' ? START_YEAR : TARGET_YEAR,
    isLockedComplete: false,
  };
}

export interface FeedbackDraft {
  selectedSuggestions: string[];
  customNote: string;
}

export function buildCombinedBehaviors(draft: FeedbackDraft): string[] {
  const cleanedNote = draft.customNote.trim();
  const items = draft.selectedSuggestions.map((s) => s.trim()).filter(Boolean);
  if (cleanedNote.length > 0) {
    items.push(cleanedNote);
  }
  return items;
}

export function buildShareSummary(draft: FeedbackDraft): string {
  const combined = buildCombinedBehaviors(draft);
  if (combined.length === 0) {
    return 'Bonne année 2027 — merci à toi ma fleur.';
  }
  const bulletLines = combined.map((item) => `• ${item}`).join('\n');
  return `Ce qui m’agace ou me gêne parfois :\n${bulletLines}\n\nMerci d’écouter.`;
}
