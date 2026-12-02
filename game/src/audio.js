// Generated sound only: a Web Audio engine hum that follows the car's speed, a
// countdown beep, a lap chime and a boost whoosh. No audio files, no network. The
// context is created on the first user gesture, so a screenshot run stays silent.

export function createAudio() {
  let context = null;
  let engineOsc = null;
  let engineOsc2 = null;
  let engineGain = null;
  let skidGain = null;
  let started = false;

  function ensure() {
    if (started) return true;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return false;
      context = new AudioContext();
      const filter = context.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 900;
      engineGain = context.createGain();
      engineGain.gain.value = 0;
      engineOsc = context.createOscillator();
      engineOsc.type = 'sawtooth';
      engineOsc.frequency.value = 60;
      engineOsc2 = context.createOscillator();
      engineOsc2.type = 'square';
      engineOsc2.frequency.value = 90;
      const gain2 = context.createGain();
      gain2.gain.value = 0.4;
      engineOsc.connect(filter);
      engineOsc2.connect(gain2);
      gain2.connect(filter);
      filter.connect(engineGain);
      engineGain.connect(context.destination);
      engineOsc.start();
      engineOsc2.start();

      // Skid: looped white noise through a band-pass, silent until a drift.
      const buffer = context.createBuffer(1, context.sampleRate, context.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
      const noise = context.createBufferSource();
      noise.buffer = buffer;
      noise.loop = true;
      const band = context.createBiquadFilter();
      band.type = 'bandpass';
      band.frequency.value = 1100;
      skidGain = context.createGain();
      skidGain.gain.value = 0;
      noise.connect(band);
      band.connect(skidGain);
      skidGain.connect(context.destination);
      noise.start();
      started = true;
      return true;
    } catch {
      return false;
    }
  }

  function blip(frequency, seconds, volume, when) {
    if (!started) return;
    const t = context.currentTime + (when || 0);
    const osc = context.createOscillator();
    osc.type = 'square';
    osc.frequency.value = frequency;
    const gain = context.createGain();
    gain.gain.setValueAtTime(volume, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + seconds);
    osc.connect(gain);
    gain.connect(context.destination);
    osc.start(t);
    osc.stop(t + seconds + 0.02);
  }

  return {
    /** Call from the start gesture; returns false when audio is unavailable. */
    unlock() {
      if (ensure() && context.state === 'suspended') context.resume();
      return started;
    },
    /** Per frame while racing: speedRatio 0..1, drifting bool, boosting bool. */
    engine(speedRatio, drifting, boosting) {
      if (!started) return;
      const base = 55 + speedRatio * 175 + (boosting ? 60 : 0);
      engineOsc.frequency.setTargetAtTime(base, context.currentTime, 0.05);
      engineOsc2.frequency.setTargetAtTime(base * 1.5, context.currentTime, 0.05);
      engineGain.gain.setTargetAtTime(0.045 + speedRatio * 0.035, context.currentTime, 0.08);
      skidGain.gain.setTargetAtTime(drifting ? 0.05 : 0, context.currentTime, 0.05);
    },
    idle() {
      if (!started) return;
      engineGain.gain.setTargetAtTime(0, context.currentTime, 0.1);
      skidGain.gain.setTargetAtTime(0, context.currentTime, 0.05);
    },
    count(final) {
      blip(final ? 880 : 440, final ? 0.35 : 0.16, 0.12);
    },
    lap() {
      blip(660, 0.12, 0.1);
      blip(990, 0.2, 0.1, 0.12);
    },
    finish() {
      blip(523, 0.16, 0.12);
      blip(659, 0.16, 0.12, 0.15);
      blip(784, 0.3, 0.12, 0.3);
    },
    boost() {
      if (!started) return;
      const t = context.currentTime;
      const buffer = context.createBuffer(1, context.sampleRate * 0.5, context.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < data.length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
      const noise = context.createBufferSource();
      noise.buffer = buffer;
      const band = context.createBiquadFilter();
      band.type = 'bandpass';
      band.frequency.setValueAtTime(500, t);
      band.frequency.exponentialRampToValueAtTime(3200, t + 0.4);
      const gain = context.createGain();
      gain.gain.setValueAtTime(0.12, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
      noise.connect(band);
      band.connect(gain);
      gain.connect(context.destination);
      noise.start(t);
    },
  };
}
