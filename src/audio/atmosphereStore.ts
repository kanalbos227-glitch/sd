import { useSyncExternalStore } from 'react';
import { audioEngine } from './audioEngine';
import { SceneSoundProfile } from './sceneSoundClassifier';
import { AMBIENT_SOUNDS, AmbientId, MUSIC_TRACKS } from '../data/musicTracks';
import { APP_THEMES, applyThemeToDocument } from '../data/themes';

export interface PersistedAtmospherePrefs {
  themeId: string;
  trackId: string;
  musicVolume: number;
  masterVolume: number;
  shuffle: boolean;
  autoSceneAudio: boolean;
  ambientEnabled: Record<AmbientId, boolean>;
  ambientVolumes: Record<AmbientId, number>;
}

export interface AtmosphereSnapshot {
  prefs: PersistedAtmospherePrefs;
  isMusicPlaying: boolean;
  isMasterMuted: boolean;
  audioUnlocked: boolean;
  currentSceneProfile: SceneSoundProfile | null;
}

const ATMOSPHERE_STORAGE_KEY = 'vdl-1882-atmosphere-v1';

function buildDefaultAmbientState(): {
  enabled: Record<AmbientId, boolean>;
  volumes: Record<AmbientId, number>;
} {
  const enabled = {} as Record<AmbientId, boolean>;
  const volumes = {} as Record<AmbientId, number>;
  for (const sound of AMBIENT_SOUNDS) {
    enabled[sound.id] = false;
    volumes[sound.id] = sound.defaultVolume;
  }
  return { enabled, volumes };
}

function loadAtmospherePrefs(): PersistedAtmospherePrefs {
  const defaultAmbient = buildDefaultAmbientState();
  const fallback: PersistedAtmospherePrefs = {
    themeId: APP_THEMES[0].id,
    trackId: MUSIC_TRACKS[0].id,
    musicVolume: 0.88,
    masterVolume: 0.95,
    shuffle: false,
    autoSceneAudio: true,
    ambientEnabled: defaultAmbient.enabled,
    ambientVolumes: defaultAmbient.volumes,
  };

  try {
    const raw = window.localStorage.getItem(ATMOSPHERE_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<PersistedAtmospherePrefs>;
    const safeEnabled = { ...defaultAmbient.enabled };
    const safeVolumes = { ...defaultAmbient.volumes };
    for (const sound of AMBIENT_SOUNDS) {
      if (parsed.ambientEnabled && typeof parsed.ambientEnabled[sound.id] === 'boolean') {
        safeEnabled[sound.id] = parsed.ambientEnabled[sound.id];
      }
      if (parsed.ambientVolumes && typeof parsed.ambientVolumes[sound.id] === 'number') {
        safeVolumes[sound.id] = Math.max(0, Math.min(1, parsed.ambientVolumes[sound.id]));
      }
    }
    return {
      themeId:
        typeof parsed.themeId === 'string' &&
        APP_THEMES.some((t) => t.id === parsed.themeId)
          ? parsed.themeId
          : fallback.themeId,
      trackId:
        typeof parsed.trackId === 'string' &&
        MUSIC_TRACKS.some((t) => t.id === parsed.trackId)
          ? parsed.trackId
          : fallback.trackId,
      musicVolume:
        typeof parsed.musicVolume === 'number'
          ? Math.max(0, Math.min(1, parsed.musicVolume))
          : fallback.musicVolume,
      masterVolume:
        typeof parsed.masterVolume === 'number'
          ? Math.max(0, Math.min(1, parsed.masterVolume))
          : fallback.masterVolume,
      shuffle: Boolean(parsed.shuffle),
      autoSceneAudio:
        typeof parsed.autoSceneAudio === 'boolean'
          ? parsed.autoSceneAudio
          : fallback.autoSceneAudio,
      ambientEnabled: safeEnabled,
      ambientVolumes: safeVolumes,
    };
  } catch {
    return fallback;
  }
}

class AtmosphereStore {
  private state: AtmosphereSnapshot;
  private listeners = new Set<() => void>();

  constructor() {
    const initialPrefs = loadAtmospherePrefs();
    applyThemeToDocument(initialPrefs.themeId);
    audioEngine.setMasterVolume(initialPrefs.masterVolume);
    audioEngine.setMusicVolume(initialPrefs.musicVolume);
    this.state = {
      prefs: initialPrefs,
      isMusicPlaying: false,
      isMasterMuted: false,
      audioUnlocked: false,
      currentSceneProfile: null,
    };
  }

  private emit() {
    for (const listener of this.listeners) {
      listener();
    }
  }

  private persistPrefs(nextPrefs: PersistedAtmospherePrefs) {
    try {
      window.localStorage.setItem(ATMOSPHERE_STORAGE_KEY, JSON.stringify(nextPrefs));
    } catch {
      // ignore storage quota errors
    }
  }

  private updateState(partial: Partial<AtmosphereSnapshot>) {
    const prevPrefs = this.state.prefs;
    this.state = { ...this.state, ...partial };
    if (partial.prefs && partial.prefs !== prevPrefs) {
      this.persistPrefs(partial.prefs);
    }
    this.emit();
  }

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  getSnapshot = (): AtmosphereSnapshot => this.state;

  selectTheme(themeId: string) {
    applyThemeToDocument(themeId);
    this.updateState({
      prefs: { ...this.state.prefs, themeId },
    });
  }

  playTrack(trackId: string) {
    audioEngine.playTrack(trackId);
    this.updateState({
      prefs: { ...this.state.prefs, trackId },
      isMusicPlaying: true,
      audioUnlocked: true,
    });
  }

  togglePlayMusic() {
    if (this.state.isMusicPlaying) {
      audioEngine.stopMusic();
      this.updateState({ isMusicPlaying: false });
    } else {
      audioEngine.playTrack(this.state.prefs.trackId);
      this.updateState({ isMusicPlaying: true, audioUnlocked: true });
    }
  }

  skipTrack(direction: -1 | 1) {
    const currentIdx = Math.max(
      0,
      MUSIC_TRACKS.findIndex((t) => t.id === this.state.prefs.trackId)
    );
    let nextIdx: number;
    if (this.state.prefs.shuffle && MUSIC_TRACKS.length > 1) {
      do {
        nextIdx = Math.floor(Math.random() * MUSIC_TRACKS.length);
      } while (nextIdx === currentIdx);
    } else {
      nextIdx = (currentIdx + direction + MUSIC_TRACKS.length) % MUSIC_TRACKS.length;
    }
    const nextTrack = MUSIC_TRACKS[nextIdx];
    if (this.state.isMusicPlaying) {
      audioEngine.playTrack(nextTrack.id);
    }
    this.updateState({
      prefs: { ...this.state.prefs, trackId: nextTrack.id },
      audioUnlocked: this.state.isMusicPlaying ? true : this.state.audioUnlocked,
    });
  }

  toggleShuffle() {
    this.updateState({
      prefs: { ...this.state.prefs, shuffle: !this.state.prefs.shuffle },
    });
  }

  setMusicVolume(value: number) {
    const clamped = Math.max(0, Math.min(1, value));
    audioEngine.setMusicVolume(clamped);
    this.updateState({
      prefs: { ...this.state.prefs, musicVolume: clamped },
    });
  }

  setMasterVolume(value: number) {
    const clamped = Math.max(0, Math.min(1, value));
    audioEngine.setMasterVolume(clamped);
    this.updateState({
      isMasterMuted: false,
      prefs: { ...this.state.prefs, masterVolume: clamped },
    });
  }

  toggleMasterMute() {
    const nextMuted = !this.state.isMasterMuted;
    audioEngine.setMasterVolume(nextMuted ? 0 : this.state.prefs.masterVolume);
    this.updateState({ isMasterMuted: nextMuted });
  }

  toggleAmbient(id: AmbientId) {
    const nextEnabled = !this.state.prefs.ambientEnabled[id];
    const volume = this.state.prefs.ambientVolumes[id];
    audioEngine.setAmbient(id, nextEnabled, volume);
    this.updateState({
      audioUnlocked: true,
      prefs: {
        ...this.state.prefs,
        autoSceneAudio: false,
        ambientEnabled: { ...this.state.prefs.ambientEnabled, [id]: nextEnabled },
      },
    });
  }

  changeAmbientVolume(id: AmbientId, value: number) {
    const clamped = Math.max(0, Math.min(1, value));
    const shouldEnable = clamped > 0.01 ? this.state.prefs.ambientEnabled[id] : false;
    if (this.state.prefs.ambientEnabled[id]) {
      audioEngine.setAmbient(id, shouldEnable, clamped);
    }
    this.updateState({
      prefs: {
        ...this.state.prefs,
        ambientVolumes: { ...this.state.prefs.ambientVolumes, [id]: clamped },
        ambientEnabled: { ...this.state.prefs.ambientEnabled, [id]: shouldEnable },
      },
    });
  }

  stopAllAmbient() {
    const nextEnabled = buildDefaultAmbientState().enabled;
    for (const sound of AMBIENT_SOUNDS) {
      audioEngine.setAmbient(sound.id, false, 0);
    }
    this.updateState({
      prefs: {
        ...this.state.prefs,
        autoSceneAudio: false,
        ambientEnabled: nextEnabled,
      },
    });
  }

  private applyAmbientMix(
    mix: Partial<Record<AmbientId, number>>,
    options?: { trackId?: string; autoSceneAudio?: boolean; playMusic?: boolean }
  ) {
    const nextEnabled = buildDefaultAmbientState().enabled;
    const nextVolumes = { ...this.state.prefs.ambientVolumes };
    for (const sound of AMBIENT_SOUNDS) {
      const targetVol = mix[sound.id];
      if (typeof targetVol === 'number' && targetVol > 0) {
        nextEnabled[sound.id] = true;
        nextVolumes[sound.id] = targetVol;
      } else {
        nextEnabled[sound.id] = false;
      }
      audioEngine.setAmbient(sound.id, nextEnabled[sound.id], nextVolumes[sound.id]);
    }

    let nextMusicPlaying = this.state.isMusicPlaying;
    let nextTrackId = this.state.prefs.trackId;
    if (options?.trackId) {
      nextTrackId = options.trackId;
      if (options.playMusic) {
        audioEngine.playTrack(options.trackId);
        nextMusicPlaying = true;
      }
    }

    this.updateState({
      audioUnlocked: true,
      isMusicPlaying: nextMusicPlaying,
      prefs: {
        ...this.state.prefs,
        trackId: nextTrackId,
        autoSceneAudio:
          typeof options?.autoSceneAudio === 'boolean'
            ? options.autoSceneAudio
            : this.state.prefs.autoSceneAudio,
        ambientEnabled: nextEnabled,
        ambientVolumes: nextVolumes,
      },
    });
  }

  applyCampPreset() {
    this.applyAmbientMix(
      { wind_plains: 0.44, campfire: 0.5 },
      { trackId: 'red-river-valley', playMusic: true, autoSceneAudio: false }
    );
  }

  applyRainPreset() {
    this.applyAmbientMix(
      { rain: 0.48, thunder: 0.44, wind_plains: 0.34 },
      { trackId: 'sonbahar-sisi', playMusic: true, autoSceneAudio: false }
    );
  }

  applyCombatPreset() {
    this.applyAmbientMix(
      { gunfight: 0.44, hooves: 0.34, tense_pulse: 0.3, wind_plains: 0.24 },
      { trackId: 'blackwater-catismasi', playMusic: true, autoSceneAudio: false }
    );
  }

  syncSceneProfile(profile: SceneSoundProfile, options?: { forceUnlock?: boolean }) {
    const unlockedNow = this.state.audioUnlocked || audioEngine.hasUnlockedContext();
    const shouldApply =
      this.state.prefs.autoSceneAudio && (Boolean(options?.forceUnlock) || unlockedNow);

    if (!shouldApply) {
      if (
        this.state.currentSceneProfile?.mood !== profile.mood ||
        this.state.currentSceneProfile?.shortDesc !== profile.shortDesc
      ) {
        this.updateState({ currentSceneProfile: profile });
      }
      return;
    }

    if (options?.forceUnlock) {
      audioEngine.unlock();
    }

    const mixAlreadyMatches = AMBIENT_SOUNDS.every((sound) => {
      const targetVol = profile.ambient[sound.id];
      const shouldBeEnabled = typeof targetVol === 'number' && targetVol > 0;
      const isEnabled = Boolean(this.state.prefs.ambientEnabled[sound.id]);
      if (isEnabled !== shouldBeEnabled) return false;
      if (!shouldBeEnabled) return true;
      return Math.abs((this.state.prefs.ambientVolumes[sound.id] ?? 0) - targetVol) < 0.005;
    });

    if (
      mixAlreadyMatches &&
      this.state.audioUnlocked &&
      this.state.currentSceneProfile?.mood === profile.mood &&
      this.state.currentSceneProfile?.shortDesc === profile.shortDesc
    ) {
      return;
    }

    this.state = { ...this.state, currentSceneProfile: profile };
    if (mixAlreadyMatches && this.state.audioUnlocked) {
      this.emit();
      return;
    }

    this.applyAmbientMix(profile.ambient, {
      trackId: this.state.isMusicPlaying ? profile.suggestedTrackId : undefined,
      playMusic: this.state.isMusicPlaying,
      autoSceneAudio: true,
    });
  }

  toggleAutoSceneAudio(profile: SceneSoundProfile) {
    const currentlyLive = this.state.prefs.autoSceneAudio && this.state.audioUnlocked;
    if (currentlyLive) {
      const nextEnabled = buildDefaultAmbientState().enabled;
      for (const sound of AMBIENT_SOUNDS) {
        audioEngine.setAmbient(sound.id, false, 0);
      }
      this.updateState({
        currentSceneProfile: profile,
        prefs: {
          ...this.state.prefs,
          autoSceneAudio: false,
          ambientEnabled: nextEnabled,
        },
      });
      return;
    }

    audioEngine.unlock();
    this.state = {
      ...this.state,
      currentSceneProfile: profile,
      prefs: { ...this.state.prefs, autoSceneAudio: true },
    };
    this.applyAmbientMix(profile.ambient, {
      trackId: this.state.isMusicPlaying ? profile.suggestedTrackId : undefined,
      playMusic: this.state.isMusicPlaying,
      autoSceneAudio: true,
    });
  }
}

export const atmosphereStore = new AtmosphereStore();

export function useAtmosphere() {
  return useSyncExternalStore(atmosphereStore.subscribe, atmosphereStore.getSnapshot);
}
