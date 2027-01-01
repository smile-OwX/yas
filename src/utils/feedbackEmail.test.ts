import test from 'node:test';
import assert from 'node:assert/strict';
import {
  TARGET_EMAIL,
  MAX_NOTE_LENGTH,
  sanitizeDraft,
  buildEmailPayload,
  buildMailtoHref,
  sendFeedbackByEmail,
} from './feedbackEmail';

test('sanitizeDraft trims whitespace and enforces max note length', () => {
  const longNote = 'a'.repeat(MAX_NOTE_LENGTH + 200);
  const clean = sanitizeDraft({
    selectedSuggestions: ['  Être trop têtu  ', ''],
    customNote: `  ${longNote}  `,
  });
  assert.deepEqual(clean.selectedSuggestions, ['Être trop têtu']);
  assert.equal(clean.customNote.length, MAX_NOTE_LENGTH);
});

test('buildEmailPayload includes structured French fields and summary', () => {
  const payload = buildEmailPayload({
    selectedSuggestions: ['Répondre parfois trop tard'],
    customNote: 'Prévenir quand tu pars',
  });
  assert.match(payload._subject, /2027/);
  assert.equal(payload.selections, 'Répondre parfois trop tard');
  assert.equal(payload.message_libre, 'Prévenir quand tu pars');
  assert.match(payload.resume, /• Répondre parfois trop tard/);
  assert.match(payload.resume, /• Prévenir quand tu pars/);
});

test('buildMailtoHref encodes recipient email, subject, and body safely', () => {
  const href = buildMailtoHref({
    selectedSuggestions: ['Être trop têtu'],
    customNote: 'Moins de silence',
  });
  assert.ok(href.startsWith(`mailto:${TARGET_EMAIL}?subject=`));
  assert.match(href, /&body=/);
  assert.ok(decodeURIComponent(href).includes('Moins de silence'));
});

test('sendFeedbackByEmail skips empty drafts without calling fetch', async () => {
  let called = false;
  const mockFetch = (async () => {
    called = true;
    throw new Error('Should not be called');
  }) as unknown as typeof fetch;

  const status = await sendFeedbackByEmail(
    { selectedSuggestions: [], customNote: '   ' },
    mockFetch,
  );
  assert.equal(status, 'skipped');
  assert.equal(called, false);
});

test('sendFeedbackByEmail handles success, activation notice, and network errors', async () => {
  const sample = {
    selectedSuggestions: ['Être trop têtu'],
    customNote: 'Écouter davantage',
  };

  const okFetch = (async () => ({
    ok: true,
    json: async () => ({ success: 'true' }),
  })) as unknown as typeof fetch;
  assert.equal(await sendFeedbackByEmail(sample, okFetch), 'sent');

  const activateFetch = (async () => ({
    ok: true,
    json: async () => ({
      success: 'false',
      message: 'This form needs Activation. We have sent you an email.',
    }),
  })) as unknown as typeof fetch;
  assert.equal(
    await sendFeedbackByEmail(sample, activateFetch),
    'needs_activation',
  );

  const failFetch = (async () => {
    throw new Error('Offline');
  }) as unknown as typeof fetch;
  assert.equal(await sendFeedbackByEmail(sample, failFetch), 'error');
});
