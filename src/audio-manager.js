// Sample-only audio manager for KaChaForest (咔嚓森林).
// Loads pre-baked 44.1 kHz MP3 assets exclusively via fetch/decodeAudioData
// for short SFX and HTMLAudioElement loops for ambient forest beds.

const AUDIO_BASE = './assets/audio/';

const TREE_AUDIO_MAP = {
  sycamore: {
    sampleGroup: 'crunch_thick_dry',
    pitchRange: [0.92, 1.06],
    volumeRange: [0.85, 1.0],
  },
  weeping_willow: {
    sampleGroup: 'crunch_light_rustle',
    pitchRange: [1.02, 1.15],
    volumeRange: [0.75, 0.92],
  },
  poplar: {
    sampleGroup: 'crunch_standard_crisp',
    pitchRange: [0.95, 1.1],
    volumeRange: [0.8, 0.98],
  },
  camphor: {
    sampleGroup: 'crunch_leathery_snap',
    pitchRange: [0.94, 1.08],
    volumeRange: [0.82, 0.96],
  },
  pagoda_tree: {
    sampleGroup: 'crunch_fine_scatter',
    pitchRange: [1.0, 1.14],
    volumeRange: [0.78, 0.95],
  },
  ginkgo: {
    sampleGroup: 'crunch_ginkgo_crisp',
    pitchRange: [0.96, 1.1],
    volumeRange: [0.85, 1.0],
  },
  red_maple: {
    sampleGroup: 'crunch_maple_sharp',
    pitchRange: [1.0, 1.15],
    volumeRange: [0.85, 1.0],
  },
  tulip_tree: {
    sampleGroup: 'crunch_hollow_crisp',
    pitchRange: [0.92, 1.06],
    volumeRange: [0.85, 1.0],
  },
  magnolia: {
    sampleGroup: 'crunch_deep_crack',
    pitchRange: [0.88, 1.02],
    volumeRange: [0.88, 1.0],
  },
  cedar: {
    sampleGroup: 'crunch_frost_needle',
    pitchRange: [1.05, 1.18],
    volumeRange: [0.82, 0.98],
  },
  monstera: {
    sampleGroup: 'crunch_fibrous_tear',
    pitchRange: [0.86, 1.0],
    volumeRange: [0.88, 1.0],
  },
  redwood: {
    sampleGroup: 'crunch_twig_crisp',
    pitchRange: [0.96, 1.12],
    volumeRange: [0.85, 1.0],
  },
  ancient_ginkgo: {
    sampleGroup: 'crunch_ssr_gold_symphony',
    pitchRange: [0.98, 1.08],
    volumeRange: [0.9, 1.0],
  },
  moonlight_sakura: {
    sampleGroup: 'crunch_ssr_sakura_chime',
    pitchRange: [1.02, 1.14],
    volumeRange: [0.85, 1.0],
  },
};

const SPECIAL_SFX_FILES = {
  dew_pop: 'dew_pop.mp3',
  sweep_rustle: 'sweep_rustle.mp3',
  hold_creak: 'hold_creak.mp3',
  king_burst: 'king_burst.mp3',
  box_open: 'box_open.mp3',
  branch_shake: 'branch_shake.mp3',
};

const CLIMATE_BGM_MAP = {
  autumn_clear: 'bgm_breeze.mp3',
  breeze: 'bgm_breeze.mp3',
  bgm_breeze: 'bgm_breeze.mp3',
  gentle_breeze: 'bgm_breeze.mp3',
  misty_rain: 'bgm_rain.mp3',
  rain: 'bgm_rain.mp3',
  bgm_rain: 'bgm_rain.mp3',
  light_rain: 'bgm_rain.mp3',
  golden_sun: 'bgm_sun.mp3',
  sun: 'bgm_sun.mp3',
  bgm_sun: 'bgm_sun.mp3',
  warm_sun: 'bgm_sun.mp3',
  quiet_snow: 'bgm_snow.mp3',
  snow: 'bgm_snow.mp3',
  bgm_snow: 'bgm_snow.mp3',
  light_snow: 'bgm_snow.mp3',
};

const MIX_FILES = {
  campfire: 'mix_campfire.mp3',
  stream: 'mix_stream.mp3',
};

const PROP_AUDIO_MAP = {
  seedball: { file: 'sweep_rustle.mp3', rate: 1.08, volume: 0.78, cooldownMs: 120 },
  samara: { file: 'branch_shake.mp3', rate: 1.12, volume: 0.80, cooldownMs: 140 },
  acorn: { file: 'dew_pop.mp3', rate: 0.92, volume: 0.88, cooldownMs: 110 },
  pinecone: { file: 'hold_creak.mp3', rate: 0.96, volume: 0.84, cooldownMs: 160 },
  frost_pinecone: { file: 'dew_pop.mp3', rate: 1.24, volume: 0.92, cooldownMs: 120 },
  sakura_twig: { file: 'box_open.mp3', rate: 1.14, volume: 0.86, cooldownMs: 180 },
};

const VARIATIONS_PER_GROUP = 2;

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function randRange(lo, hi) {
  return lo + Math.random() * (hi - lo);
}

function nowMs() {
  return typeof performance !== 'undefined' && performance.now
    ? performance.now()
    : Date.now();
}

function getAudioContextCtor() {
  if (typeof window === 'undefined') return null;
  return window.AudioContext || window.webkitAudioContext || null;
}

function resolveBgmFile(climateId) {
  if (climateId && Object.prototype.hasOwnProperty.call(CLIMATE_BGM_MAP, climateId)) {
    return CLIMATE_BGM_MAP[climateId];
  }
  return 'bgm_breeze.mp3';
}

export class AudioManager {
  constructor() {
    this._ctx = null;
    this._masterGain = null;
    this._buffers = new Map();
    this._loading = new Map();
    this._preloadStarted = false;
    this._lastVariation = new Map();
    this._lastPlayMs = new Map();

    this._muted = false;
    this._paused = false;
    this._unlocked = false;

    this._climateId = 'autumn_clear';
    this._desiredBgmFile = null;
    this._ambientStarted = false;
    this._ambientNeedsRetry = false;
    this._bgmAudio = null;
    this._bgmFile = null;

    this._mixState = { campfire: false, stream: false };
    this._mixAudios = { campfire: null, stream: null };

    this._bgmVolume = 0.28;
    this._mixVolume = 0.24;
    this._sfxMasterVolume = 0.92;
  }

  _ensureContext() {
    if (this._ctx) return this._ctx;
    const Ctor = getAudioContextCtor();
    if (!Ctor) return null;
    try {
      this._ctx = new Ctor();
      if (this._ctx && typeof this._ctx.createGain === 'function') {
        this._masterGain = this._ctx.createGain();
        this._masterGain.gain.value = this._muted || this._paused ? 0 : this._sfxMasterVolume;
        this._masterGain.connect(this._ctx.destination);
      }
    } catch (_err) {
      this._ctx = null;
      this._masterGain = null;
    }
    return this._ctx;
  }

  _syncMasterGain() {
    if (!this._masterGain || !this._ctx) return;
    try {
      const target = this._muted || this._paused ? 0 : this._sfxMasterVolume;
      if (typeof this._masterGain.gain.setValueAtTime === 'function') {
        this._masterGain.gain.setValueAtTime(target, this._ctx.currentTime || 0);
      } else {
        this._masterGain.gain.value = target;
      }
    } catch (_err) {
      // Ignore host audio restrictions
    }
  }

  _loadBuffer(fileName) {
    if (this._buffers.has(fileName)) {
      return Promise.resolve(this._buffers.get(fileName));
    }
    if (this._loading.has(fileName)) {
      return this._loading.get(fileName);
    }
    const ctx = this._ensureContext();
    if (!ctx || typeof fetch !== 'function' || typeof ctx.decodeAudioData !== 'function') {
      return Promise.resolve(null);
    }

    const url = AUDIO_BASE + fileName;
    const promise = fetch(url)
      .then((res) => {
        if (!res || !res.ok) return null;
        return res.arrayBuffer();
      })
      .then((arr) => {
        if (!arr) return null;
        return new Promise((resolve) => {
          let settled = false;
          const done = (decoded) => {
            if (settled) return;
            settled = true;
            if (decoded) {
              this._buffers.set(fileName, decoded);
            }
            resolve(decoded || null);
          };
          try {
            const p = ctx.decodeAudioData(arr, done, () => done(null));
            if (p && typeof p.then === 'function') {
              p.then(done).catch(() => done(null));
            }
          } catch (_err) {
            done(null);
          }
        });
      })
      .catch(() => null)
      .finally(() => {
        this._loading.delete(fileName);
      });

    this._loading.set(fileName, promise);
    return promise;
  }

  preloadAll() {
    if (this._preloadStarted) return;
    this._preloadStarted = true;
    Object.values(SPECIAL_SFX_FILES).forEach((file) => {
      this._loadBuffer(file);
    });
    Object.values(TREE_AUDIO_MAP).forEach((cfg) => {
      for (let i = 1; i <= VARIATIONS_PER_GROUP; i++) {
        this._loadBuffer(`${cfg.sampleGroup}_${i}.mp3`);
      }
    });
  }

  _playBuffer(fileName, rate = 1.0, volume = 0.85, cooldownKey = '', minGapMs = 0) {
    if (this._muted || this._paused) return;
    if (cooldownKey && minGapMs > 0) {
      const t = nowMs();
      const prev = this._lastPlayMs.get(cooldownKey) || 0;
      if (t - prev < minGapMs) return;
      this._lastPlayMs.set(cooldownKey, t);
    }

    const ctx = this._ensureContext();
    if (!ctx) return;

    if (ctx.state === 'suspended' && typeof ctx.resume === 'function') {
      try {
        const res = ctx.resume();
        if (res && typeof res.catch === 'function') res.catch(() => {});
      } catch (_err) {
        // Ignore resume failure before gesture
      }
    }

    const buf = this._buffers.get(fileName);
    if (!buf) {
      // Trigger lazy load and softly fall back to one-shot Audio clip
      this._loadBuffer(fileName);
      this._playFallbackElement(fileName, rate, volume);
      return;
    }

    try {
      if (typeof ctx.createBufferSource !== 'function' || typeof ctx.createGain !== 'function') {
        return;
      }
      const src = ctx.createBufferSource();
      src.buffer = buf;
      if (src.playbackRate) {
        src.playbackRate.value = clamp(rate, 0.5, 2.0);
      }
      const gain = ctx.createGain();
      gain.gain.value = clamp(volume, 0.0, 1.2);
      src.connect(gain);
      gain.connect(this._masterGain || ctx.destination);
      src.start(0);
    } catch (_err) {
      // Ignore playback errors in restricted/headless hosts
    }
  }

  _playFallbackElement(fileName, rate, volume) {
    if (typeof Audio !== 'function' || this._muted || this._paused) return;
    try {
      const el = new Audio(AUDIO_BASE + fileName);
      el.volume = clamp(volume * this._sfxMasterVolume, 0, 1);
      if ('playbackRate' in el) {
        el.playbackRate = clamp(rate, 0.5, 2.0);
      }
      const p = el.play();
      if (p && typeof p.catch === 'function') {
        p.catch(() => {});
      }
    } catch (_err) {
      // Silently degrade
    }
  }

  _createLoopAudio(fileName, volume) {
    if (typeof Audio !== 'function') return null;
    try {
      const el = new Audio(AUDIO_BASE + fileName);
      el.loop = true;
      el.volume = clamp(volume, 0, 1);
      return el;
    } catch (_err) {
      return null;
    }
  }

  _tryPlayLoop(el) {
    if (!el || this._muted || this._paused) return;
    try {
      const p = el.play();
      if (p && typeof p.then === 'function') {
        p.then(() => {
          this._ambientNeedsRetry = false;
        }).catch(() => {
          this._ambientNeedsRetry = true;
        });
      }
    } catch (_err) {
      this._ambientNeedsRetry = true;
    }
  }

  _pauseLoop(el) {
    if (!el) return;
    try {
      el.pause();
    } catch (_err) {
      // Ignore
    }
  }

  _syncAmbientPlayback() {
    const shouldPlay = this._ambientStarted && !this._muted && !this._paused;

    // Main climate BGM
    if (this._desiredBgmFile) {
      if (this._bgmFile !== this._desiredBgmFile || !this._bgmAudio) {
        if (this._bgmAudio) {
          this._pauseLoop(this._bgmAudio);
          this._bgmAudio = null;
        }
        this._bgmFile = this._desiredBgmFile;
        this._bgmAudio = this._createLoopAudio(this._bgmFile, this._bgmVolume);
      }
      if (this._bgmAudio) {
        this._bgmAudio.volume = this._bgmVolume;
        if (shouldPlay) {
          this._tryPlayLoop(this._bgmAudio);
        } else {
          this._pauseLoop(this._bgmAudio);
        }
      }
    }

    // Optional milestone mix loops (campfire / stream)
    Object.keys(MIX_FILES).forEach((key) => {
      const enabled = !!this._mixState[key];
      if (!enabled) {
        if (this._mixAudios[key]) {
          this._pauseLoop(this._mixAudios[key]);
        }
        return;
      }
      if (!this._mixAudios[key]) {
        this._mixAudios[key] = this._createLoopAudio(MIX_FILES[key], this._mixVolume);
      }
      const el = this._mixAudios[key];
      if (el) {
        el.volume = this._mixVolume;
        if (shouldPlay) {
          this._tryPlayLoop(el);
        } else {
          this._pauseLoop(el);
        }
      }
    });
  }

  isMuted() {
    return this._muted;
  }

  setMuted(muted) {
    this._muted = !!muted;
    this._syncMasterGain();
    this._syncAmbientPlayback();
  }

  setPaused(paused) {
    this._paused = !!paused;
    this._syncMasterGain();
    if (this._ctx) {
      try {
        if (this._paused && typeof this._ctx.suspend === 'function' && this._ctx.state === 'running') {
          const p = this._ctx.suspend();
          if (p && typeof p.catch === 'function') p.catch(() => {});
        } else if (!this._paused && this._unlocked && typeof this._ctx.resume === 'function' && this._ctx.state === 'suspended') {
          const p = this._ctx.resume();
          if (p && typeof p.catch === 'function') p.catch(() => {});
        }
      } catch (_err) {
        // Ignore
      }
    }
    this._syncAmbientPlayback();
  }

  unlock() {
    this._unlocked = true;
    const ctx = this._ensureContext();
    if (ctx && ctx.state === 'suspended' && !this._paused && typeof ctx.resume === 'function') {
      try {
        const p = ctx.resume();
        if (p && typeof p.catch === 'function') p.catch(() => {});
      } catch (_err) {
        // Ignore
      }
    }
    this._syncMasterGain();
    this.preloadAll();
    if (this._ambientStarted && !this._muted && !this._paused) {
      const hasPausedMix = Object.values(this._mixAudios).some((a) => a && a.paused);
      if (this._ambientNeedsRetry || (this._bgmAudio && this._bgmAudio.paused) || hasPausedMix) {
        this._syncAmbientPlayback();
      }
    }
  }

  startAmbient(climateId, mixOpts = null) {
    if (climateId) {
      this._climateId = climateId;
    }
    if (mixOpts && typeof mixOpts === 'object') {
      if (typeof mixOpts.campfire === 'boolean') {
        this._mixState.campfire = mixOpts.campfire;
      }
      if (typeof mixOpts.stream === 'boolean') {
        this._mixState.stream = mixOpts.stream;
      }
    }
    this._desiredBgmFile = resolveBgmFile(this._climateId);
    this._ambientStarted = true;
    this._syncAmbientPlayback();
  }

  updateMix(mixOpts = {}) {
    if (!mixOpts || typeof mixOpts !== 'object') return;
    if (typeof mixOpts.campfire === 'boolean') {
      this._mixState.campfire = mixOpts.campfire;
    }
    if (typeof mixOpts.stream === 'boolean') {
      this._mixState.stream = mixOpts.stream;
    }
    this._syncAmbientPlayback();
  }

  playLeafCrunch(treeId, opts = {}) {
    const cfg = treeId && Object.prototype.hasOwnProperty.call(TREE_AUDIO_MAP, treeId)
      ? TREE_AUDIO_MAP[treeId]
      : TREE_AUDIO_MAP.ginkgo;
    const group = cfg.sampleGroup;
    const prevIdx = this._lastVariation.get(group) || 0;
    const idx = (prevIdx % VARIATIONS_PER_GROUP) + 1;
    this._lastVariation.set(group, idx);
    const fileName = `${group}_${idx}.mp3`;

    let rate = randRange(cfg.pitchRange[0], cfg.pitchRange[1]);
    let vol = randRange(cfg.volumeRange[0], cfg.volumeRange[1]);

    const crackLevel = Number(opts && opts.crackLevel) || 0;
    if (crackLevel > 0) {
      // Progressive tension pitch rise on multi-tap thick leaves
      rate += Math.min(0.08, crackLevel * 0.03);
      vol = Math.min(1.0, vol + 0.04);
    }
    if (opts && opts.isGolden) {
      rate += 0.045;
      vol = Math.min(1.0, vol + 0.08);
    }
    if (opts && opts.isFever) {
      rate += 0.05;
      vol = Math.min(1.0, vol + 0.06);
    }
    const comboCount = Number(opts && opts.comboCount) || 0;
    if (comboCount > 1 && !opts.isKing) {
      // 连击渐进微升调，增强连续捏叶的愉悦韵律感
      rate += Math.min(0.075, (comboCount - 1) * 0.008);
    }
    const dryness = Number(opts && opts.drynessMultiplier) || 1.0;
    if (dryness > 1.0) {
      // 高干燥度树种略微清脆，低干燥度保持温润厚实
      rate += Math.min(0.04, (dryness - 1.0) * 0.06);
    }
    if (opts && opts.isWet) {
      // 湿叶微降调且略微收轻音量，凸显未抖干前的闷润手感
      rate -= 0.07;
      vol *= 0.86;
    }
    if (opts && opts.isFrost) {
      // 霜叶清冷高频微抬调，强化碎冰脆响辨识度
      rate += 0.075;
      vol = Math.min(1.0, vol + 0.05);
    }
    if (opts && opts.isThick) {
      // 厚叶略降调且增强实体感
      rate -= 0.045;
      vol = Math.min(1.0, vol + 0.06);
    }
    if (opts && opts.isKing) {
      rate -= 0.08;
      vol = 1.0;
    }
    // 轻微随机抖动防听觉疲劳（合规预烘焙播放，无运行时滤波/合成）
    rate = clamp(rate + randRange(-0.014, 0.014), 0.78, 1.32);

    this._playBuffer(fileName, rate, vol, 'leaf_crunch', 22);
  }

  playDewPop() {
    this._playBuffer(SPECIAL_SFX_FILES.dew_pop, randRange(0.96, 1.08), 0.9, 'dew_pop', 45);
  }

  playSweepRustle() {
    this._playBuffer(SPECIAL_SFX_FILES.sweep_rustle, randRange(0.94, 1.06), 0.72, 'sweep_rustle', 140);
  }

  playHoldCreak() {
    this._playBuffer(SPECIAL_SFX_FILES.hold_creak, randRange(0.97, 1.05), 0.78, 'hold_creak', 220);
  }

  playKingBurst() {
    this._playBuffer(SPECIAL_SFX_FILES.king_burst, randRange(0.96, 1.03), 1.0, 'king_burst', 120);
  }

  playBoxOpen(rarity = 'N') {
    const rateMap = { N: 0.98, R: 1.0, SR: 1.04, SSR: 1.08 };
    const volMap = { N: 0.85, R: 0.9, SR: 0.95, SSR: 1.0 };
    const rate = rateMap[rarity] || 1.0;
    const vol = volMap[rarity] || 0.9;
    this._playBuffer(SPECIAL_SFX_FILES.box_open, rate, vol, 'box_open', 200);
  }

  playBranchShake() {
    this._playBuffer(SPECIAL_SFX_FILES.branch_shake, randRange(0.95, 1.06), 0.82, 'branch_shake', 160);
  }

  playPropTrigger(propType, opts = {}) {
    const cfg = (propType && Object.prototype.hasOwnProperty.call(PROP_AUDIO_MAP, propType))
      ? PROP_AUDIO_MAP[propType]
      : PROP_AUDIO_MAP.pinecone;
    const rateJitter = randRange(-0.03, 0.03);
    const rate = clamp(cfg.rate + rateJitter + (opts && opts.isBonus ? 0.05 : 0), 0.78, 1.35);
    const vol = clamp(cfg.volume * (opts && opts.volumeScale ? opts.volumeScale : 1), 0.4, 1.0);
    this._playBuffer(cfg.file, rate, vol, `prop_${propType || 'pinecone'}`, cfg.cooldownMs);
  }
}

export const audioManager = new AudioManager();
export { TREE_AUDIO_MAP, CLIMATE_BGM_MAP, SPECIAL_SFX_FILES, MIX_FILES, PROP_AUDIO_MAP };
