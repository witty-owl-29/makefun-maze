// Tiny WebAudio synth: no audio files, every sound is an oscillator blip
// whose pitch tells you what just happened (gem up, hazard down, win fanfare).

let context = null;

function ensureContext() {
  if (!context) {
    const Factory = window.AudioContext || window.webkitAudioContext;
    if (!Factory) return null;
    context = new Factory();
  }
  if (context.state === 'suspended') context.resume();
  return context;
}

function blip(freq, seconds, type, gain, slideTo) {
  const ctx = ensureContext();
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  const now = ctx.currentTime;
  osc.type = type || 'sine';
  osc.frequency.setValueAtTime(freq, now);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + seconds);
  amp.gain.setValueAtTime(gain || 0.08, now);
  amp.gain.exponentialRampToValueAtTime(0.0001, now + seconds);
  osc.connect(amp).connect(ctx.destination);
  osc.start(now);
  osc.stop(now + seconds + 0.02);
}

export const SOUND_FOR_EVENT = {
  bump: () => blip(120, 0.07, 'square', 0.04),
  'door-open': () => blip(330, 0.22, 'triangle', 0.09, 660),
  'door-locked': () => blip(180, 0.14, 'square', 0.06, 140),
  'gate-shut': () => blip(90, 0.18, 'square', 0.07),
  'shield-block': () => blip(880, 0.18, 'triangle', 0.09, 1320),
  win: () => [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => blip(f, 0.28, 'triangle', 0.1), i * 110)),
  'time-up': () => blip(392, 0.5, 'sawtooth', 0.07, 147),
};

export function playEventSound(event) {
  try {
    if (event.startsWith('pickup:')) {
      const kind = event.slice(7);
      blip(kind === 'gem' ? 1180 : 740, 0.14, 'sine', 0.08, kind === 'gem' ? 1760 : 990);
    } else if (event.startsWith('hit:')) {
      blip(220, 0.3, 'sawtooth', 0.09, 82);
    } else if (SOUND_FOR_EVENT[event]) {
      SOUND_FOR_EVENT[event]();
    }
  } catch (err) {
    // Audio is decoration; a blocked context must never break the game.
  }
}
