let context = null;
let enabled = true;

export function setSoundEnabled(on) {
  enabled = on !== false;
}

function audio() {
  if (!enabled) return null;
  const Ctx = globalThis.AudioContext || globalThis.webkitAudioContext;
  if (!Ctx) return null;
  try {
    context = context || new Ctx();
    if (context.state === "suspended") {
      const pending = context.resume();
      if (pending && typeof pending.catch === "function") pending.catch(() => {});
    }
  } catch {
    return null;
  }
  return context;
}

function tone(freq, dur, { type = "sine", to, vol = 0.2, at = 0 } = {}) {
  const ac = audio();
  if (!ac) return;
  try {
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    const start = ac.currentTime + at;
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (to) osc.frequency.exponentialRampToValueAtTime(Math.max(to, 1), start + dur);
    gain.gain.setValueAtTime(vol, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + dur);
    osc.connect(gain).connect(ac.destination);
    osc.start(start);
    osc.stop(start + dur + 0.02);
  } catch {
    // A missing or blocked audio device should not break the quiz.
  }
}

function noise(dur, cut, vol, at = 0) {
  const ac = audio();
  if (!ac) return;
  try {
    const length = Math.max(1, Math.ceil(ac.sampleRate * dur));
    const buffer = ac.createBuffer(1, length, ac.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
    const source = ac.createBufferSource();
    const filter = ac.createBiquadFilter();
    const gain = ac.createGain();
    source.buffer = buffer;
    filter.type = "lowpass";
    filter.frequency.value = cut;
    gain.gain.setValueAtTime(vol, ac.currentTime + at);
    source.connect(filter).connect(gain).connect(ac.destination);
    source.start(ac.currentTime + at);
  } catch {
    // A missing or blocked audio device should not break the quiz.
  }
}

/** The click of a stamp landing. */
export function playStamp() {
  noise(0.03, 2500, 0.2);
}

/** A rising chord. The pitch climbs with the streak, and stops climbing at 6. */
export function playChime(streak = 1) {
  const step = Math.max(0, Math.min(Number(streak) || 0, 6));
  [0, 4, 7, 12].forEach((semitone, index) => {
    tone(392 * 2 ** ((semitone + step * 2) / 12), 0.22, {
      type: "triangle",
      vol: 0.13,
      at: 0.06 + index * 0.065,
    });
  });
}

/** Two low notes for a miss. */
export function playBuzz() {
  tone(130, 0.18, { type: "square", vol: 0.1, at: 0.06 });
  tone(98, 0.3, { type: "square", vol: 0.1, at: 0.22 });
}

/** Stamp, then the result. A correct answer chimes. A miss buzzes. */
export function playAnswer(correct, streak = 1) {
  playStamp();
  if (correct) playChime(streak);
  else playBuzz();
}
