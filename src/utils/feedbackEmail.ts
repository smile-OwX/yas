import {
  buildCombinedBehaviors,
  buildShareSummary,
  type FeedbackDraft,
} from './storyLogic';

export const TARGET_EMAIL = 'smile.owx@gmail.com';
export const FORMSUBMIT_ENDPOINT = `https://formsubmit.co/ajax/${TARGET_EMAIL}`;
export const MAX_NOTE_LENGTH = 1500;

export type EmailSendStatus =
  | 'idle'
  | 'sending'
  | 'sent'
  | 'needs_activation'
  | 'error'
  | 'skipped';

export interface EmailPayload {
  _subject: string;
  _template: 'table';
  _captcha: 'false';
  selections: string;
  message_libre: string;
  resume: string;
}

export function sanitizeDraft(draft: FeedbackDraft): FeedbackDraft {
  return {
    selectedSuggestions: draft.selectedSuggestions
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 12),
    customNote: draft.customNote.trim().slice(0, MAX_NOTE_LENGTH),
  };
}

export function buildEmailPayload(draft: FeedbackDraft): EmailPayload {
  const clean = sanitizeDraft(draft);
  const selectionsText =
    clean.selectedSuggestions.length > 0
      ? clean.selectedSuggestions.join(', ')
      : '(aucune case cochée)';
  const customText =
    clean.customNote.length > 0 ? clean.customNote : '(aucun texte libre)';

  return {
    _subject: 'Bonne Année 2027 — Ce que je dois changer',
    _template: 'table',
    _captcha: 'false',
    selections: selectionsText,
    message_libre: customText,
    resume: buildShareSummary(clean),
  };
}

export function buildMailtoHref(draft: FeedbackDraft): string {
  const clean = sanitizeDraft(draft);
  const subject = encodeURIComponent('Bonne Année 2027 — Ce que je dois changer');
  const body = encodeURIComponent(buildShareSummary(clean));
  return `mailto:${TARGET_EMAIL}?subject=${subject}&body=${body}`;
}

export async function sendFeedbackByEmail(
  draft: FeedbackDraft,
  fetchImpl: typeof fetch = fetch,
): Promise<EmailSendStatus> {
  const clean = sanitizeDraft(draft);
  if (buildCombinedBehaviors(clean).length === 0) {
    return 'skipped';
  }

  try {
    const response = await fetchImpl(FORMSUBMIT_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(buildEmailPayload(clean)),
    });

    let data: { success?: boolean | string; message?: string } | null = null;
    try {
      data = (await response.json()) as {
        success?: boolean | string;
        message?: string;
      };
    } catch {
      data = null;
    }

    if (!response.ok) {
      return 'error';
    }

    const successFlag = data?.success === true || data?.success === 'true';
    if (successFlag) {
      return 'sent';
    }

    if (typeof data?.message === 'string' && /activat/i.test(data.message)) {
      return 'needs_activation';
    }

    return 'error';
  } catch {
    return 'error';
  }
}
