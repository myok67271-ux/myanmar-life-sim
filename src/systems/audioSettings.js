
=== မြန်မာ ဘဝစီးပွား ဂိမ်း — အဆင့် (၂) မှတ်စု (src/systems/soundEngine.js) ===

const STORAGE_KEY = 'myanmar_life_sim_audio_v1';

export function createSoundEngine({ getCanPlay = () => true } = {}) {
  let ctx = null;
  let ambientTimer = null;
  let ambientNodes = null;

  let settings = {
    enabled: true,
    muted: false,
    sfxVolume: 0.55,
    ambientVolume: 0.18
  };

  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) settings = { ...settings, ...JSON.parse(raw) };
  } catch {}

  function saveSettings() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    } catch {}
  }

  function ensureContext() {
    if (typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!ctx) ctx = new AudioCtx();
    if (ctx.state === 'suspended') void ctx.resume().catch(() => {});
    return ctx;
  }

  const canPlaySfx = () =>
    Boolean(settings.enabled && !settings.muted && settings.sfxVolume > 0 && getCanPlay());
  const canPlayAmbient = () =>
    Boolean(settings.enabled && !settings.muted && settings.ambientVolume > 0 && getCanPlay());

  function tone({ freq = 520, endFreq = null, duration = 0.08, type = 'sine', volume = 0.25, delay = 0 }) {
    if (!canPlaySfx()) return;
    const ac = ensureContext();
    if (!ac) return;
    const now = ac.currentTime + delay;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq) osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
    const peak = Math.max(0.0001, volume * settings.sfxVolume);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(peak, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  function playCue(cue = 'tap') {
    if (cue === 'tap') return tone({ freq: 620, endFreq: 480, duration: 0.045, type: 'triangle', volume: 0.16 });
    if (cue === 'buy') {
      tone({ freq: 440, duration: 0.06, type: 'sine', volume: 0.22, delay: 0 });
      return tone({ freq: 660, duration: 0.09, type: 'sine', volume: 0.22, delay: 0.065 });
    }
    if (cue === 'payout') {
      tone({ freq: 587, duration: 0.08, type: 'triangle', volume: 0.24, delay: 0 });
      return tone({ freq: 880, duration: 0.14, type: 'triangle', volume: 0.24, delay: 0.08 });
    }
    if (cue === 'lock' || cue === 'error') return tone({ freq: 240, endFreq: 165, duration: 0.14, type: 'sawtooth', volume: 0.16 });
    if (cue === 'sync') {
      tone({ freq: 523, duration: 0.05, type: 'sine', volume: 0.14, delay: 0 });
      return tone({ freq: 784, duration: 0.08, type: 'sine', volume: 0.14, delay: 0.055 });
    }
    if (cue === 'travel_start') return tone({ freq: 140, endFreq: 250, duration: 0.22, type: 'triangle', volume: 0.18 });
    tone({ freq: 540, duration: 0.05, type: 'sine', volume: 0.14 });
  }

  function startAmbient(mode = 'town') {
    stopAmbient();
    if (!canPlayAmbient()) return;
    const ac = ensureContext();
    if (!ac) return;
    const buf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < ch.length; i += 1) ch[i] = (Math.random() * 2 - 1) * 0.35;
    const noise = ac.createBufferSource();
    noise.buffer = buf;
    noise.loop = true;
    const filter = ac.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = mode === 'travel' ? 420 : 240;
    const gain = ac.createGain();
    gain.gain.setValueAtTime(Math.max(0.0001, (mode === 'travel' ? 0.14 : 0.08) * settings.ambientVolume), ac.currentTime);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ac.destination);
    noise.start();
    ambientNodes = { noise, filter, gain };
    if (mode === 'travel') {
      ambientTimer = setInterval(() => {
        if (canPlayAmbient()) tone({ freq: 92, endFreq: 118, duration: 0.35, type: 'sine', volume: 0.12 * settings.ambientVolume });
      }, 1600);
    }
  }

  function stopAmbient() {
    if (ambientTimer) { clearInterval(ambientTimer); ambientTimer = null; }
    if (ambientNodes) {
      try { ambientNodes.noise.stop(); ambientNodes.noise.disconnect(); ambientNodes.filter.disconnect(); ambientNodes.gain.disconnect(); } catch {}
      ambientNodes = null;
    }
  }

  function updateSettings(patch = {}, activeMode = 'town') {
    settings = {
      ...settings,
      ...patch,
      sfxVolume: Math.min(1, Math.max(0, Number(patch.sfxVolume ?? settings.sfxVolume))),
      ambientVolume: Math.min(1, Math.max(0, Number(patch.ambientVolume ?? settings.ambientVolume)))
    };
    saveSettings();
    if (settings.muted || !settings.enabled || settings.ambientVolume === 0) stopAmbient();
    else startAmbient(activeMode);
    return { ...settings };
  }

  return { getSettings: () => ({ ...settings }), updateSettings, playCue, startAmbient, stopAmbient };
}
