/**
 * Clear, warm Web Audio API music-box synthesizer with gentle looping melody
 * and properly resumed AudioContext so sound plays reliably on first interaction.
 */

const PENTATONIC_FREQS = [
  329.63, // E4
  392.0,  // G4
  440.0,  // A4
  493.88, // B4
  523.25, // C5
  587.33, // D5
  659.25, // E5
  783.99, // G5
  880.0,  // A5
  987.77, // B5
];

// Gentle music-box loop melody (frequencies in Hz, null = soft rest)
const MELODY_NOTES: ReadonlyArray<number | null> = [
  523.25, 659.25, 783.99, 659.25,
  587.33, 493.88, 392.0,  null,
  440.0,  523.25, 659.25, 523.25,
  493.88, 587.33, 523.25, null,
];

let sharedCtx: AudioContext | null = null;
let melodyTimer: number | null = null;
let melodyStep = 0;

function ensureAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!sharedCtx) {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return null;
    try {
      sharedCtx = new AudioCtx();
    } catch {
      return null;
    }
  }
  return sharedCtx;
}

function withActiveContext(fn: (ctx: AudioContext) => void): void {
  const ctx = ensureAudioContext();
  if (!ctx) return;
  if (ctx.state === 'suspended') {
    ctx
      .resume()
      .then(() => fn(ctx))
      .catch(() => {});
  } else {
    fn(ctx);
  }
}

function playTone(
  ctx: AudioContext,
  freq: number,
  startOffset: number,
  duration: number,
  volume: number,
  type: OscillatorType = 'triangle',
) {
  const now = ctx.currentTime + startOffset;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(volume, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + duration + 0.05);
}

export function unlockAudio(): void {
  const ctx = ensureAudioContext();
  if (ctx && ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }
}

export function startAmbientMelody(): void {
  if (typeof window === 'undefined' || melodyTimer !== null) return;
  unlockAudio();

  const playNext = () => {
    const note = MELODY_NOTES[melodyStep % MELODY_NOTES.length];
    melodyStep += 1;
    if (note) {
      withActiveContext((ctx) => {
        playTone(ctx, note, 0, 0.72, 0.065, 'sine');
        playTone(ctx, note * 2, 0.01, 0.42, 0.018, 'sine');
      });
    }
  };

  playNext();
  melodyTimer = window.setInterval(playNext, 540);
}

export function stopAmbientMelody(): void {
  if (melodyTimer !== null) {
    window.clearInterval(melodyTimer);
    melodyTimer = null;
  }
}

export function playYearChime(stepIndex: number, enabled: boolean): void {
  if (!enabled) return;
  withActiveContext((ctx) => {
    const note = PENTATONIC_FREQS[stepIndex % PENTATONIC_FREQS.length];
    playTone(ctx, note, 0, 0.48, 0.2, 'triangle');
    playTone(ctx, note * 2, 0.02, 0.32, 0.075, 'sine');
  });
}

export function playBurstChord(enabled: boolean): void {
  if (!enabled) return;
  withActiveContext((ctx) => {
    const chord = [523.25, 659.25, 783.99, 1046.5, 1318.51];
    chord.forEach((freq, i) => {
      playTone(ctx, freq, i * 0.06, 1.15, 0.16, i < 3 ? 'triangle' : 'sine');
    });
  });
}

export function playTransitionTone(enabled: boolean): void {
  if (!enabled) return;
  withActiveContext((ctx) => {
    playTone(ctx, 440.0, 0, 0.45, 0.12, 'triangle');
    playTone(ctx, 587.33, 0.09, 0.55, 0.13, 'sine');
  });
}

export function playHeartBloom(enabled: boolean): void {
  if (!enabled) return;
  withActiveContext((ctx) => {
    const arp = [392.0, 493.88, 587.33, 659.25, 783.99, 1046.5];
    arp.forEach((freq, i) => {
      playTone(ctx, freq, i * 0.11, 1.25, 0.14, 'triangle');
    });
  });
}

export function playFireworkBurst(enabled: boolean): void {
  if (!enabled) return;
  withActiveContext((ctx) => {
    const now = ctx.currentTime;

    // Warm muffled firework pop using filtered white noise
    const dur = 0.42;
    const sampleCount = Math.floor(ctx.sampleRate * dur);
    const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / sampleCount, 2.2);
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1600, now);
    filter.frequency.exponentialRampToValueAtTime(220, now + dur);

    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.18, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    noise.connect(filter);
    filter.connect(nGain);
    nGain.connect(ctx.destination);
    noise.start(now);

    // Subtle soft thump
    const thump = ctx.createOscillator();
    const tGain = ctx.createGain();
    thump.type = 'sine';
    thump.frequency.setValueAtTime(135, now);
    thump.frequency.exponentialRampToValueAtTime(42, now + 0.18);
    tGain.gain.setValueAtTime(0.14, now);
    tGain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    thump.connect(tGain);
    tGain.connect(ctx.destination);
    thump.start(now);
    thump.stop(now + 0.24);

    // Joyful sparkling crackle chimes
    const sparkles = [1046.5, 1318.51, 1567.98];
    sparkles.forEach((baseFreq, i) => {
      const freq = baseFreq * (0.94 + Math.random() * 0.14);
      playTone(ctx, freq, 0.05 + i * 0.065 + Math.random() * 0.03, 0.24, 0.045, 'sine');
    });
  });
}
