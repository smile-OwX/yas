/**
 * Subtle, warm Web Audio API synthesizer for gentle kalimba chimes.
 * Completely optional and gracefully ignored if blocked or disabled.
 */

const PENTATONIC_FREQS = [
  261.63, // C4
  293.66, // D4
  329.63, // E4
  392.0,  // G4
  440.0,  // A4
  523.25, // C5
  587.33, // D5
  659.25, // E5
  783.99, // G5
  880.0,  // A5
];

let sharedCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (sharedCtx) {
    if (sharedCtx.state === 'suspended') {
      sharedCtx.resume().catch(() => {});
    }
    return sharedCtx;
  }
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;
  try {
    sharedCtx = new AudioCtx();
    return sharedCtx;
  } catch {
    return null;
  }
}

function playTone(
  ctx: AudioContext,
  freq: number,
  startOffset: number,
  duration: number,
  volume: number,
  type: OscillatorType = 'sine',
) {
  const now = ctx.currentTime + startOffset;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(volume, now + 0.018);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + duration + 0.04);
}

export function playYearChime(stepIndex: number, enabled: boolean): void {
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  const note = PENTATONIC_FREQS[stepIndex % PENTATONIC_FREQS.length];
  playTone(ctx, note, 0, 0.42, 0.09, 'triangle');
  playTone(ctx, note * 2, 0.02, 0.28, 0.028, 'sine');
}

export function playBurstChord(enabled: boolean): void {
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  const chord = [523.25, 659.25, 783.99, 1046.5, 1318.51];
  chord.forEach((freq, i) => {
    playTone(ctx, freq, i * 0.055, 0.95, 0.08, i < 3 ? 'triangle' : 'sine');
  });
}

export function playTransitionTone(enabled: boolean): void {
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  playTone(ctx, 392.0, 0, 0.45, 0.055, 'sine');
  playTone(ctx, 523.25, 0.09, 0.55, 0.06, 'sine');
}

export function playHeartBloom(enabled: boolean): void {
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  const arp = [329.63, 392.0, 493.88, 587.33, 659.25, 987.77];
  arp.forEach((freq, i) => {
    playTone(ctx, freq, i * 0.11, 1.1, 0.06, 'sine');
  });
}
