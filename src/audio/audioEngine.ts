import { AMBIENT_SOUNDS, AmbientId, MUSIC_TRACKS, MusicTrack } from '../data/musicTracks';

interface AmbientNodeHandle {
  gain: GainNode;
  cleanup: () => void;
}

interface MusicDeck {
  audio: HTMLAudioElement;
  trackId: string;
  gainLevel: number;
  fadeRaf: number | null;
}

const GUNFIGHT_SFX_URLS = {
  revolvers: [
    '/audio/sfx/revolver-1.mp3',
    '/audio/sfx/revolver-2.mp3',
    '/audio/sfx/revolver-3.mp3',
    '/audio/sfx/revolver-4.mp3',
  ],
  rifles: ['/audio/sfx/rifle-1.mp3', '/audio/sfx/rifle-2.mp3'],
  shotguns: ['/audio/sfx/shotgun-1.mp3', '/audio/sfx/shotgun-2.mp3'],
  distant: '/audio/sfx/rifle-distant.mp3',
  cocking: '/audio/sfx/cocking-1.mp3',
};

function pickRandom<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

class AtmosphereAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private ambientBus: GainNode | null = null;
  private canyonConvolver: ConvolverNode | null = null;

  private bufferCache = new Map<string, AudioBuffer>();
  private inflightBuffers = new Map<string, Promise<AudioBuffer | null>>();

  private isMusicPlaying = false;
  private activeDeck: MusicDeck | null = null;
  private fadingDecks = new Set<MusicDeck>();
  private musicVolume = 0.88;
  private masterVolume = 0.95;
  private isSpeechDucked = false;

  private ambientHandles: Partial<Record<AmbientId, AmbientNodeHandle>> = {};

  private ensureContext(): AudioContext {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return this.ctx;
    }

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AudioCtx();
    this.ctx = ctx;

    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -13;
    compressor.knee.value = 18;
    compressor.ratio.value = 3.2;
    compressor.attack.value = 0.004;
    compressor.release.value = 0.18;

    const masterWarmth = ctx.createBiquadFilter();
    masterWarmth.type = 'highshelf';
    masterWarmth.frequency.value = 4200;
    masterWarmth.gain.value = -1.8;

    const masterGain = ctx.createGain();
    masterGain.gain.value = this.masterVolume;
    masterGain.connect(masterWarmth);
    masterWarmth.connect(compressor);
    compressor.connect(ctx.destination);
    this.masterGain = masterGain;

    const ambientBus = ctx.createGain();
    ambientBus.gain.value = this.isSpeechDucked ? 0.36 : 0.72;
    ambientBus.connect(masterGain);
    this.ambientBus = ambientBus;

    // Realistic exterior canyon / open valley impulse response for RDR2-grade firearm echoes
    const irLen = Math.floor(ctx.sampleRate * 1.9);
    const impulse = ctx.createBuffer(2, irLen, ctx.sampleRate);
    const slap1 = Math.floor(ctx.sampleRate * 0.14);
    const slap2 = Math.floor(ctx.sampleRate * 0.31);
    const slap3 = Math.floor(ctx.sampleRate * 0.56);

    for (let ch = 0; ch < 2; ch += 1) {
      const data = impulse.getChannelData(ch);
      let lp = 0;
      const stereoOffset = ch === 0 ? 0 : Math.floor(ctx.sampleRate * 0.018);
      for (let i = 0; i < irLen; i += 1) {
        const decay = Math.pow(1 - i / irLen, 3.0);
        let sample = (Math.random() * 2 - 1) * decay * 0.2;
        if (Math.abs(i - (slap1 + stereoOffset)) < 90) {
          sample += (Math.random() * 2 - 1) * 0.45;
        }
        if (Math.abs(i - (slap2 + stereoOffset)) < 130) {
          sample += (Math.random() * 2 - 1) * 0.28;
        }
        if (Math.abs(i - (slap3 + stereoOffset)) < 160) {
          sample += (Math.random() * 2 - 1) * 0.16;
        }
        lp = lp * 0.68 + sample * 0.32;
        data[i] = lp;
      }
    }

    const convolver = ctx.createConvolver();
    convolver.normalize = true;
    convolver.buffer = impulse;
    this.canyonConvolver = convolver;

    return ctx;
  }

  private async loadBuffer(url: string): Promise<AudioBuffer | null> {
    const cached = this.bufferCache.get(url);
    if (cached) return cached;

    const inflight = this.inflightBuffers.get(url);
    if (inflight) return inflight;

    const ctx = this.ensureContext();
    const task = fetch(url)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.arrayBuffer();
      })
      .then((arr) => ctx.decodeAudioData(arr))
      .then((decoded) => {
        this.bufferCache.set(url, decoded);
        this.inflightBuffers.delete(url);
        return decoded;
      })
      .catch(() => {
        this.inflightBuffers.delete(url);
        return null;
      });

    this.inflightBuffers.set(url, task);
    return task;
  }

  public hasUnlockedContext(): boolean {
    return (this.ctx !== null && this.ctx.state === 'running') || this.isMusicPlaying;
  }

  public unlock(): void {
    this.ensureContext();
  }

  private computeTargetMusicElementVolume(): number {
    const duckFactor = this.isSpeechDucked ? 0.38 : 1;
    const raw = this.masterVolume * this.musicVolume * 0.62 * duckFactor;
    return Math.max(0, Math.min(1, raw));
  }

  private rampDeckVolume(
    deck: MusicDeck,
    target: number,
    durationMs: number,
    onDone?: () => void
  ) {
    if (deck.fadeRaf !== null) {
      window.cancelAnimationFrame(deck.fadeRaf);
      deck.fadeRaf = null;
    }

    const startVol = deck.gainLevel;
    const startTime = performance.now();
    const clampedTarget = Math.max(0, Math.min(1, target));

    if (durationMs <= 16) {
      deck.gainLevel = clampedTarget;
      deck.audio.volume = clampedTarget;
      onDone?.();
      return;
    }

    const step = (now: number) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / durationMs);
      const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      const current = startVol + (clampedTarget - startVol) * eased;
      deck.gainLevel = current;
      deck.audio.volume = Math.max(0, Math.min(1, current));

      if (t < 1) {
        deck.fadeRaf = window.requestAnimationFrame(step);
      } else {
        deck.fadeRaf = null;
        onDone?.();
      }
    };

    deck.fadeRaf = window.requestAnimationFrame(step);
  }

  private fadeOutAndDisposeDeck(deck: MusicDeck, durationMs = 550) {
    this.fadingDecks.add(deck);
    this.rampDeckVolume(deck, 0, durationMs, () => {
      try {
        deck.audio.pause();
        deck.audio.currentTime = 0;
        deck.audio.src = '';
      } catch {
        // ignore cleanup error
      }
      this.fadingDecks.delete(deck);
    });
  }

  public setSpeechDucking(ducked: boolean) {
    this.isSpeechDucked = ducked;
    if (this.ambientBus && this.ctx) {
      this.ambientBus.gain.setTargetAtTime(ducked ? 0.36 : 0.72, this.ctx.currentTime, 0.16);
    }
    if (this.activeDeck && this.isMusicPlaying) {
      this.rampDeckVolume(this.activeDeck, this.computeTargetMusicElementVolume(), 240);
    }
  }

  public setMasterVolume(vol: number) {
    this.masterVolume = Math.max(0, Math.min(1, vol));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.masterVolume, this.ctx.currentTime, 0.05);
    }
    if (this.activeDeck && this.isMusicPlaying) {
      this.rampDeckVolume(this.activeDeck, this.computeTargetMusicElementVolume(), 80);
    }
  }

  public setMusicVolume(vol: number) {
    this.musicVolume = Math.max(0, Math.min(1, vol));
    if (this.activeDeck && this.isMusicPlaying) {
      this.rampDeckVolume(this.activeDeck, this.computeTargetMusicElementVolume(), 80);
    }
  }

  public playTrack(trackId: string) {
    const track = MUSIC_TRACKS.find((t) => t.id === trackId) ?? MUSIC_TRACKS[0];
    this.ensureContext();

    if (this.activeDeck && this.activeDeck.trackId === track.id && this.isMusicPlaying) {
      this.rampDeckVolume(this.activeDeck, this.computeTargetMusicElementVolume(), 240);
      return;
    }

    if (this.activeDeck) {
      const prev = this.activeDeck;
      this.activeDeck = null;
      this.fadeOutAndDisposeDeck(prev, 650);
    }

    const audio = new Audio(track.audioUrl);
    audio.loop = true;
    audio.preload = 'auto';
    audio.volume = 0;

    const deck: MusicDeck = {
      audio,
      trackId: track.id,
      gainLevel: 0,
      fadeRaf: null,
    };

    this.activeDeck = deck;
    this.isMusicPlaying = true;

    const targetVol = this.computeTargetMusicElementVolume();
    void audio
      .play()
      .then(() => {
        if (this.activeDeck === deck && this.isMusicPlaying) {
          this.rampDeckVolume(deck, targetVol, 700);
        }
      })
      .catch(() => {
        // Ignore browser autoplay rejection before gesture
      });
  }

  public stopMusic() {
    this.isMusicPlaying = false;
    if (this.activeDeck) {
      const deck = this.activeDeck;
      this.activeDeck = null;
      this.fadeOutAndDisposeDeck(deck, 380);
    }
  }

  // ---- Real Recorded Sample Ambient & RDR2 Gunfight Engine ----

  public setAmbient(id: AmbientId, enabled: boolean, volume: number) {
    if (!enabled || volume <= 0.001) {
      const existing = this.ambientHandles[id];
      if (existing) {
        existing.cleanup();
        delete this.ambientHandles[id];
      }
      return;
    }

    const ctx = this.ensureContext();
    const existing = this.ambientHandles[id];
    if (existing) {
      existing.gain.gain.setTargetAtTime(volume, ctx.currentTime, 0.14);
      return;
    }

    const handle =
      id === 'gunfight'
        ? this.buildGunfightNode(ctx, volume)
        : this.buildSampleLoopNode(ctx, id, volume);

    if (handle) {
      this.ambientHandles[id] = handle;
    }
  }

  private buildSampleLoopNode(
    ctx: AudioContext,
    id: AmbientId,
    volume: number
  ): AmbientNodeHandle | null {
    if (!this.ambientBus) return null;
    const def = AMBIENT_SOUNDS.find((s) => s.id === id);
    if (!def?.audioUrl) return null;

    const out = ctx.createGain();
    out.gain.setValueAtTime(0.0001, ctx.currentTime);
    out.gain.linearRampToValueAtTime(volume, ctx.currentTime + 0.6);
    out.connect(this.ambientBus);

    let disposed = false;
    let activeSource: AudioBufferSourceNode | null = null;

    void this.loadBuffer(def.audioUrl).then((buffer) => {
      if (disposed || !buffer || !this.ctx) return;
      const src = this.ctx.createBufferSource();
      src.buffer = buffer;
      src.loop = true;

      // Trim micro MP3 padding margins so loop points remain seamless and click-free
      const safeDur = buffer.duration;
      if (safeDur > 1.0) {
        src.loopStart = 0.08;
        src.loopEnd = safeDur - 0.12;
      }

      const startOffset =
        safeDur > 6 ? 0.25 + Math.random() * Math.max(0.5, safeDur - 4.5) : 0.08;

      src.connect(out);
      src.start(this.ctx.currentTime + 0.02, startOffset);
      activeSource = src;
    });

    return {
      gain: out,
      cleanup: () => {
        disposed = true;
        try {
          out.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.14);
        } catch {
          // ignore
        }
        window.setTimeout(() => {
          if (activeSource) {
            try {
              activeSource.stop();
              activeSource.disconnect();
            } catch {
              // already stopped
            }
          }
          try {
            out.disconnect();
          } catch {
            // ignore
          }
        }, 420);
      },
    };
  }

  private buildGunfightNode(ctx: AudioContext, volume: number): AmbientNodeHandle | null {
    if (!this.ambientBus) return null;

    const out = ctx.createGain();
    out.gain.setValueAtTime(0.0001, ctx.currentTime);
    out.gain.linearRampToValueAtTime(volume, ctx.currentTime + 0.25);
    out.connect(this.ambientBus);

    // Canyon slapback reverb send
    const canyonWet = ctx.createGain();
    canyonWet.gain.value = 0.42;
    const canyonLp = ctx.createBiquadFilter();
    canyonLp.type = 'lowpass';
    canyonLp.frequency.value = 1450;

    if (this.canyonConvolver) {
      this.canyonConvolver.connect(canyonLp);
      canyonLp.connect(canyonWet);
      canyonWet.connect(out);
    }

    let disposed = false;
    const timers: number[] = [];

    const allUrls = [
      ...GUNFIGHT_SFX_URLS.revolvers,
      ...GUNFIGHT_SFX_URLS.rifles,
      ...GUNFIGHT_SFX_URLS.shotguns,
      GUNFIGHT_SFX_URLS.distant,
      GUNFIGHT_SFX_URLS.cocking,
    ];

    const playClip = (
      buffer: AudioBuffer,
      when: number,
      opts: { gain: number; pan: number; rate: number; distant?: boolean; skipReverb?: boolean }
    ) => {
      if (disposed || !this.ctx) return;
      const c = this.ctx;
      const src = c.createBufferSource();
      src.buffer = buffer;
      src.playbackRate.setValueAtTime(opts.rate, when);

      const gainNode = c.createGain();
      gainNode.gain.setValueAtTime(opts.gain, when);

      let tail: AudioNode = gainNode;
      if (opts.distant) {
        const distLp = c.createBiquadFilter();
        distLp.type = 'lowpass';
        distLp.frequency.setValueAtTime(920 + Math.random() * 380, when);
        distLp.Q.value = 0.5;
        src.connect(distLp);
        distLp.connect(gainNode);
      } else {
        src.connect(gainNode);
      }

      if (typeof c.createStereoPanner === 'function') {
        const panner = c.createStereoPanner();
        panner.pan.setValueAtTime(opts.pan, when);
        tail.connect(panner);
        tail = panner;
      }

      tail.connect(out);
      if (!opts.skipReverb && this.canyonConvolver) {
        const revSend = c.createGain();
        revSend.gain.setValueAtTime(opts.distant ? 0.65 : 0.36, when);
        tail.connect(revSend);
        revSend.connect(this.canyonConvolver);
      }

      src.start(when);
    };

    const pickShotBuffer = (category: 'close' | 'distant'): AudioBuffer | null => {
      if (category === 'distant') {
        const dBuf = this.bufferCache.get(GUNFIGHT_SFX_URLS.distant);
        const candidates = [
          dBuf,
          ...GUNFIGHT_SFX_URLS.rifles.map((u) => this.bufferCache.get(u)),
          ...GUNFIGHT_SFX_URLS.revolvers.map((u) => this.bufferCache.get(u)),
        ].filter((b): b is AudioBuffer => Boolean(b));
        return candidates.length > 0 ? pickRandom(candidates) : null;
      }

      const roll = Math.random();
      const poolUrls =
        roll < 0.52
          ? GUNFIGHT_SFX_URLS.revolvers
          : roll < 0.8
            ? GUNFIGHT_SFX_URLS.rifles
            : GUNFIGHT_SFX_URLS.shotguns;
      const loaded = poolUrls
        .map((u) => this.bufferCache.get(u))
        .filter((b): b is AudioBuffer => Boolean(b));
      if (loaded.length > 0) return pickRandom(loaded);

      const fallback = allUrls
        .map((u) => this.bufferCache.get(u))
        .filter((b): b is AudioBuffer => Boolean(b));
      return fallback.length > 0 ? pickRandom(fallback) : null;
    };

    const scheduleNextExchange = (initial = false) => {
      if (disposed || !this.ctx) return;
      const c = this.ctx;
      let t = c.currentTime + (initial ? 0.08 : 0.05);

      const cockingBuf = this.bufferCache.get(GUNFIGHT_SFX_URLS.cocking);
      const shooterPan = (Math.random() * 2 - 1) * 0.45;
      if (cockingBuf && Math.random() < (initial ? 0.55 : 0.3)) {
        playClip(cockingBuf, t, {
          gain: 0.45,
          pan: shooterPan,
          rate: 0.96 + Math.random() * 0.08,
          skipReverb: true,
        });
        t += 0.24 + Math.random() * 0.14;
      }

      // Close volley: 1-3 realistic shots with organic spacing
      const shotCount = Math.random() < 0.35 ? 1 : Math.random() < 0.72 ? 2 : 3;
      for (let i = 0; i < shotCount; i += 1) {
        const buf = pickShotBuffer('close');
        if (buf) {
          playClip(buf, t, {
            gain: 0.82 + Math.random() * 0.24,
            pan: Math.max(-0.85, Math.min(0.85, shooterPan + (Math.random() - 0.5) * 0.25)),
            rate: 0.94 + Math.random() * 0.11,
            distant: false,
          });
        }
        t += 0.28 + Math.random() * 0.46;
      }

      // Distant posse / sheriff return fire from opposite side of the canyon
      if (Math.random() < 0.65) {
        const returnCount = Math.random() < 0.6 ? 1 : 2;
        let retT = t + 0.32 + Math.random() * 0.65;
        const returnPan = shooterPan >= 0 ? -(0.35 + Math.random() * 0.45) : 0.35 + Math.random() * 0.45;
        for (let j = 0; j < returnCount; j += 1) {
          const distBuf = pickShotBuffer('distant');
          if (distBuf) {
            playClip(distBuf, retT, {
              gain: 0.44 + Math.random() * 0.18,
              pan: returnPan,
              rate: 0.93 + Math.random() * 0.1,
              distant: true,
            });
          }
          retT += 0.35 + Math.random() * 0.5;
        }
      }

      const restMs = 2400 + Math.random() * 2800;
      timers.push(window.setTimeout(() => scheduleNextExchange(false), restMs));
    };

    void Promise.all(allUrls.map((url) => this.loadBuffer(url))).then(() => {
      if (disposed) return;
      scheduleNextExchange(true);
    });

    return {
      gain: out,
      cleanup: () => {
        disposed = true;
        timers.forEach((idTimer) => window.clearTimeout(idTimer));
        try {
          out.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.12);
        } catch {
          // ignore
        }
        window.setTimeout(() => {
          try {
            if (this.canyonConvolver) {
              this.canyonConvolver.disconnect(canyonLp);
            }
          } catch {
            // ignore
          }
          try {
            canyonLp.disconnect();
            canyonWet.disconnect();
            out.disconnect();
          } catch {
            // ignore
          }
        }, 380);
      },
    };
  }
}

export const audioEngine = new AtmosphereAudioEngine();
