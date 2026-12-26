import { audioEngine } from './audioEngine';

export interface SpeechCueItem {
  id: string;
  speaker: string;
  text: string;
}

export interface AcousticVoiceProfile {
  detuneCents: number;
  lowCutHz: number;
  chestFreqHz: number;
  chestGainDb: number;
  midFreqHz: number;
  midGainDb: number;
  presenceFreqHz: number;
  presenceGainDb: number;
  highShelfFreqHz: number;
  highShelfGainDb: number;
  gravelDrive: number;
  roomMix: number;
  outputGain: number;
}

interface CachedSpeechAudio {
  audioBase64: string;
  mimeType: string;
  playbackRate: number;
  acousticProfile: AcousticVoiceProfile;
  decodedBuffer?: AudioBuffer;
}

const DEFAULT_ACOUSTIC_PROFILE: AcousticVoiceProfile = {
  detuneCents: 0,
  lowCutHz: 85,
  chestFreqHz: 160,
  chestGainDb: 1.5,
  midFreqHz: 1400,
  midGainDb: 1.0,
  presenceFreqHz: 2400,
  presenceGainDb: 1.0,
  highShelfFreqHz: 4800,
  highShelfGainDb: -1.0,
  gravelDrive: 0.05,
  roomMix: 0.14,
  outputGain: 1.05,
};

function base64ToArrayBuffer(base64: string): ArrayBuffer {
  const binary = window.atob(base64);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

function makeGravelCurve(drive: number): Float32Array<ArrayBuffer> {
  const n = 1024;
  const buffer = new ArrayBuffer(n * 4);
  const curve = new Float32Array(buffer);
  const amount = Math.max(0.05, drive) * 8.5;
  for (let i = 0; i < n; i += 1) {
    const x = (i * 2) / n - 1;
    // Smooth warm asymmetric saturation that emphasizes vocal rasp without harsh digital clipping
    const shaped =
      x >= 0
        ? Math.tanh(x * (1 + amount * 0.45))
        : Math.tanh(x * (1 + amount * 0.3));
    curve[i] = shaped / Math.tanh(1 + amount * 0.4);
  }
  return curve;
}

class StorySpeechPlayer {
  private speechCtx: AudioContext | null = null;
  private roomConvolver: ConvolverNode | null = null;
  private activeSource: AudioBufferSourceNode | null = null;
  private activeCleanup: (() => void) | null = null;
  private audioEl: HTMLAudioElement | null = null;
  private cache = new Map<string, CachedSpeechAudio>();
  private inflight = new Map<string, Promise<CachedSpeechAudio>>();
  private activeId: string | null = null;
  private loadingId: string | null = null;
  private sequenceToken = 0;

  private ensureSpeechContext(): AudioContext | null {
    try {
      if (this.speechCtx) {
        if (this.speechCtx.state === 'suspended') {
          void this.speechCtx.resume();
        }
        return this.speechCtx;
      }

      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;

      const ctx = new AudioCtx();
      this.speechCtx = ctx;

      // Short warm wooden-camp early reflection impulse for character projection
      const len = Math.floor(ctx.sampleRate * 0.38);
      const ir = ctx.createBuffer(2, len, ctx.sampleRate);
      for (let ch = 0; ch < 2; ch += 1) {
        const data = ir.getChannelData(ch);
        let lp = 0;
        for (let i = 0; i < len; i += 1) {
          const decay = Math.pow(1 - i / len, 3.6);
          const raw = (Math.random() * 2 - 1) * decay * 0.25;
          lp = lp * 0.72 + raw * 0.28;
          data[i] = lp;
        }
      }
      const convolver = ctx.createConvolver();
      convolver.normalize = true;
      convolver.buffer = ir;
      convolver.connect(ctx.destination);
      this.roomConvolver = convolver;
      return ctx;
    } catch {
      return null;
    }
  }

  private makeKey(speaker: string, text: string): string {
    const s = speaker.toLowerCase();
    let role = 'outsider';
    if (!s || s.includes('anlat') || s.includes('arthur')) role = 'arthur';
    else if (s.includes('dutch')) role = 'dutch';
    else if (s.includes('hosea')) role = 'hosea';
    else if (s.includes('micah')) role = 'micah';
    return `${role}::v2::${text.replace(/[“”]/g, '').trim()}`;
  }

  private async fetchAudio(speaker: string, text: string): Promise<CachedSpeechAudio> {
    const key = this.makeKey(speaker, text);
    const existing = this.cache.get(key);
    if (existing) return existing;

    const pending = this.inflight.get(key);
    if (pending) return pending;

    const promise = (async () => {
      const res = await fetch('/api/story/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ speaker, text }),
      });

      const data = (await res.json()) as {
        audioBase64?: string;
        mimeType?: string;
        playbackRate?: number;
        acousticProfile?: AcousticVoiceProfile;
        error?: string;
      };

      if (!res.ok || !data.audioBase64) {
        throw new Error(data.error || 'Seslendirme oluşturulamadı.');
      }

      const entry: CachedSpeechAudio = {
        audioBase64: data.audioBase64,
        mimeType: data.mimeType || 'audio/wav',
        playbackRate: typeof data.playbackRate === 'number' ? data.playbackRate : 1,
        acousticProfile: data.acousticProfile ?? DEFAULT_ACOUSTIC_PROFILE,
      };
      if (this.cache.size >= 80) {
        const firstKey = this.cache.keys().next().value;
        if (firstKey) this.cache.delete(firstKey);
      }
      this.cache.set(key, entry);
      return entry;
    })().finally(() => {
      this.inflight.delete(key);
    });

    this.inflight.set(key, promise);
    return promise;
  }

  private stopCurrentElement() {
    if (this.activeSource) {
      try {
        this.activeSource.onended = null;
        this.activeSource.stop();
      } catch {
        // ignore if already stopped
      }
      this.activeSource = null;
    }
    if (this.activeCleanup) {
      this.activeCleanup();
      this.activeCleanup = null;
    }
    if (this.audioEl) {
      this.audioEl.pause();
      this.audioEl.onended = null;
      this.audioEl.onerror = null;
      this.audioEl = null;
    }
    this.activeId = null;
    this.loadingId = null;
    audioEngine.setSpeechDucking(false);
  }

  stop(onStateChange?: (activeId: string | null, loadingId: string | null) => void) {
    this.sequenceToken += 1;
    this.stopCurrentElement();
    onStateChange?.(null, null);
  }

  private playFallbackHtmlAudio(
    itemId: string,
    audioData: CachedSpeechAudio,
    onStateChange: (activeId: string | null, loadingId: string | null) => void,
    onComplete?: () => void,
    onError?: (message: string) => void
  ) {
    const el = new Audio(`data:${audioData.mimeType};base64,${audioData.audioBase64}`);
    el.playbackRate = audioData.playbackRate;
    el.preservesPitch = true;
    this.audioEl = el;
    this.loadingId = null;
    this.activeId = itemId;
    audioEngine.setSpeechDucking(true);
    onStateChange(itemId, null);

    el.onended = () => {
      if (this.audioEl === el) {
        this.audioEl = null;
        this.activeId = null;
        audioEngine.setSpeechDucking(false);
        onStateChange(null, null);
        onComplete?.();
      }
    };

    el.onerror = () => {
      if (this.audioEl === el) {
        this.audioEl = null;
        this.activeId = null;
        audioEngine.setSpeechDucking(false);
        onStateChange(null, null);
        onError?.('Ses dosyası oynatılamadı.');
      }
    };

    el.play().catch(() => {
      if (this.audioEl === el) {
        this.audioEl = null;
        this.activeId = null;
        audioEngine.setSpeechDucking(false);
        onStateChange(null, null);
        onError?.('Tarayıcı ses oynatmayı engelledi.');
      }
    });
  }

  private async playWithCharacterDsp(
    itemId: string,
    token: number,
    audioData: CachedSpeechAudio,
    onStateChange: (activeId: string | null, loadingId: string | null) => void,
    onComplete?: () => void,
    onError?: (message: string) => void
  ) {
    const ctx = this.ensureSpeechContext();
    if (!ctx) {
      this.playFallbackHtmlAudio(itemId, audioData, onStateChange, onComplete, onError);
      return;
    }

    try {
      if (ctx.state === 'suspended') {
        await ctx.resume();
      }
      if (!audioData.decodedBuffer) {
        const rawBuf = base64ToArrayBuffer(audioData.audioBase64);
        audioData.decodedBuffer = await ctx.decodeAudioData(rawBuf);
      }
    } catch {
      if (token === this.sequenceToken) {
        this.playFallbackHtmlAudio(itemId, audioData, onStateChange, onComplete, onError);
      }
      return;
    }

    if (token !== this.sequenceToken || !audioData.decodedBuffer) return;

    const p = audioData.acousticProfile;
    const now = ctx.currentTime;

    const src = ctx.createBufferSource();
    src.buffer = audioData.decodedBuffer;
    src.playbackRate.setValueAtTime(audioData.playbackRate, now);

    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(p.lowCutHz, now);

    const chest = ctx.createBiquadFilter();
    chest.type = 'peaking';
    chest.frequency.setValueAtTime(p.chestFreqHz, now);
    chest.Q.value = 0.9;
    chest.gain.setValueAtTime(p.chestGainDb, now);

    const mid = ctx.createBiquadFilter();
    mid.type = 'peaking';
    mid.frequency.setValueAtTime(p.midFreqHz, now);
    mid.Q.value = 1.0;
    mid.gain.setValueAtTime(p.midGainDb, now);

    const presence = ctx.createBiquadFilter();
    presence.type = 'peaking';
    presence.frequency.setValueAtTime(p.presenceFreqHz, now);
    presence.Q.value = 1.1;
    presence.gain.setValueAtTime(p.presenceGainDb, now);

    const highShelf = ctx.createBiquadFilter();
    highShelf.type = 'highshelf';
    highShelf.frequency.setValueAtTime(p.highShelfFreqHz, now);
    highShelf.gain.setValueAtTime(p.highShelfGainDb, now);

    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.setValueAtTime(-18, now);
    compressor.knee.setValueAtTime(12, now);
    compressor.ratio.setValueAtTime(2.8, now);
    compressor.attack.setValueAtTime(0.005, now);
    compressor.release.setValueAtTime(0.2, now);

    const outGain = ctx.createGain();
    outGain.gain.setValueAtTime(p.outputGain, now);

    src.connect(hp);
    hp.connect(chest);
    chest.connect(mid);
    mid.connect(presence);
    presence.connect(highShelf);
    highShelf.connect(compressor);

    const nodesToDisconnect: AudioNode[] = [
      src,
      hp,
      chest,
      mid,
      presence,
      highShelf,
      compressor,
      outGain,
    ];

    compressor.connect(outGain);
    outGain.connect(ctx.destination);

    if (p.roomMix > 0.02 && this.roomConvolver) {
      const roomSend = ctx.createGain();
      roomSend.gain.setValueAtTime(p.roomMix, now);
      outGain.connect(roomSend);
      roomSend.connect(this.roomConvolver);
      nodesToDisconnect.push(roomSend);
    }

    const cleanupChain = () => {
      nodesToDisconnect.forEach((node) => {
        try {
          node.disconnect();
        } catch {
          // ignore already disconnected
        }
      });
    };

    this.activeSource = src;
    this.activeCleanup = cleanupChain;
    this.loadingId = null;
    this.activeId = itemId;
    audioEngine.setSpeechDucking(true);
    onStateChange(itemId, null);

    src.onended = () => {
      if (this.activeSource === src) {
        this.activeSource = null;
        this.activeCleanup = null;
        cleanupChain();
        this.activeId = null;
        audioEngine.setSpeechDucking(false);
        onStateChange(null, null);
        onComplete?.();
      }
    };

    src.start(now);
  }

  async toggleSingle(
    item: SpeechCueItem,
    onStateChange: (activeId: string | null, loadingId: string | null) => void,
    onError: (message: string) => void
  ) {
    const wasPlayingThis = this.activeId === item.id || this.loadingId === item.id;
    this.stop(onStateChange);
    if (wasPlayingThis) return;

    this.ensureSpeechContext();
    const token = ++this.sequenceToken;
    this.loadingId = item.id;
    onStateChange(null, item.id);

    try {
      const audioData = await this.fetchAudio(item.speaker, item.text);
      if (token !== this.sequenceToken) return;
      await this.playWithCharacterDsp(item.id, token, audioData, onStateChange, undefined, onError);
    } catch (err) {
      if (token !== this.sequenceToken) return;
      this.loadingId = null;
      onStateChange(null, null);
      onError(err instanceof Error ? err.message : 'Seslendirme başarısız oldu.');
    }
  }

  async toggleSequence(
    items: SpeechCueItem[],
    onStateChange: (activeId: string | null, loadingId: string | null) => void,
    onSequenceChange: (isPlayingSequence: boolean) => void,
    onError: (message: string) => void,
    currentlyPlayingSequence: boolean
  ) {
    if (currentlyPlayingSequence) {
      this.stop(onStateChange);
      onSequenceChange(false);
      return;
    }

    if (items.length === 0) return;

    this.stop(onStateChange);
    this.ensureSpeechContext();
    const token = ++this.sequenceToken;
    onSequenceChange(true);

    const playIndex = async (idx: number) => {
      if (token !== this.sequenceToken || idx >= items.length) {
        if (token === this.sequenceToken) {
          this.stopCurrentElement();
          onStateChange(null, null);
          onSequenceChange(false);
        }
        return;
      }

      const item = items[idx];
      this.loadingId = item.id;
      onStateChange(null, item.id);

      try {
        const audioData = await this.fetchAudio(item.speaker, item.text);
        if (token !== this.sequenceToken) return;

        // Preload just the next cue silently to keep transitions natural without wasting quota
        const nextItem = items[idx + 1];
        if (nextItem) {
          void this.fetchAudio(nextItem.speaker, nextItem.text).catch(() => {});
        }

        await this.playWithCharacterDsp(
          item.id,
          token,
          audioData,
          onStateChange,
          () => {
            if (token === this.sequenceToken) {
              void playIndex(idx + 1);
            }
          },
          (msg) => {
            if (token === this.sequenceToken) {
              onSequenceChange(false);
              onError(msg);
            }
          }
        );
      } catch (err) {
        if (token !== this.sequenceToken) return;
        this.loadingId = null;
        onStateChange(null, null);
        onSequenceChange(false);
        onError(err instanceof Error ? err.message : 'Seslendirme başarısız oldu.');
      }
    };

    void playIndex(0);
  }
}

export const storySpeechPlayer = new StorySpeechPlayer();
