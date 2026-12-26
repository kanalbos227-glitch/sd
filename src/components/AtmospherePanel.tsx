import { useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  Check,
  Crosshair,
  Music,
  Palette,
  Pause,
  Play,
  Shuffle,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
  Wind,
  X,
} from 'lucide-react';
import { atmosphereStore, useAtmosphere } from '../audio/atmosphereStore';
import { AMBIENT_SOUNDS, MUSIC_TRACKS } from '../data/musicTracks';
import { APP_THEMES } from '../data/themes';

type DrawerTab = 'themes' | 'music' | 'ambient';

interface AtmospherePanelProps {
  rightToolbarExtra?: ReactNode;
}

export function AtmospherePanel({ rightToolbarExtra }: AtmospherePanelProps) {
  const [open, setOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<DrawerTab>('themes');
  const { prefs, isMusicPlaying, isMasterMuted, audioUnlocked, currentSceneProfile } =
    useAtmosphere();

  const activeTheme = useMemo(
    () => APP_THEMES.find((t) => t.id === prefs.themeId) ?? APP_THEMES[0],
    [prefs.themeId]
  );

  const activeTrackIndex = useMemo(() => {
    const idx = MUSIC_TRACKS.findIndex((t) => t.id === prefs.trackId);
    return idx >= 0 ? idx : 0;
  }, [prefs.trackId]);

  const activeTrack = MUSIC_TRACKS[activeTrackIndex];

  const activeAmbientCount = useMemo(
    () => AMBIENT_SOUNDS.filter((s) => prefs.ambientEnabled[s.id]).length,
    [prefs.ambientEnabled]
  );

  useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpen(false);
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  const isAutoLive = prefs.autoSceneAudio && audioUnlocked;

  return (
    <>
      <div className="fixed top-20 right-4 z-30 flex items-center gap-2">
        {rightToolbarExtra}
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Tema, müzik ve ortam sesleri panelini aç"
          className="inline-flex items-center gap-2 border border-[var(--t-border-strong)] bg-[var(--t-surface)]/95 backdrop-blur-md px-3.5 py-2 text-xs font-mono text-[var(--t-text)] hover:border-[var(--t-highlight)] transition-colors cursor-pointer shadow-lg whitespace-nowrap shrink-0"
        >
          <Palette className="h-3.5 w-3.5 text-[var(--t-highlight)]" />
          <span className="whitespace-nowrap">Tema ve Ses</span>
          {(isMusicPlaying || activeAmbientCount > 0) && (
            <Volume2 className="h-3.5 w-3.5 text-[var(--t-highlight)]" />
          )}
        </button>
      </div>

      {open && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-black/55 backdrop-blur-[1px]"
          onClick={() => setOpen(false)}
        >
          <aside
            role="dialog"
            aria-modal="true"
            aria-label="Tema, müzik ve ortam sesleri ayarları"
            className="w-full max-w-md h-full bg-[var(--t-bg-alt)] border-l border-[var(--t-border-strong)] flex flex-col shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-4 px-5 py-4 border-b border-[var(--t-border)]">
              <div>
                <p className="font-mono text-[11px] text-[var(--t-highlight)] tracking-[0.06em]">
                  Atmosfer Kontrolü
                </p>
                <h2 className="mt-0.5 font-display text-lg font-semibold text-[var(--t-text)]">
                  Temalar, Müzik ve Çatışma Sesleri
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Paneli kapat"
                className="p-1.5 text-[var(--t-muted)] hover:text-[var(--t-text)] cursor-pointer transition-colors"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Active Mini Summary & Master Volume */}
            <div className="px-5 py-3 border-b border-[var(--t-border)] bg-[var(--t-bg)] space-y-2.5">
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-medium text-[var(--t-text)] truncate">
                    {activeTrack.title}
                  </p>
                  <p className="font-mono text-[10px] text-[var(--t-muted)] truncate">
                    Tema: {activeTheme.name}
                    {activeAmbientCount > 0 ? ` · ${activeAmbientCount} ortam sesi açık` : ''}
                  </p>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => atmosphereStore.skipTrack(-1)}
                    aria-label="Önceki parça"
                    className="p-1.5 text-[var(--t-text-soft)] hover:text-[var(--t-text)] cursor-pointer"
                  >
                    <SkipBack className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => atmosphereStore.togglePlayMusic()}
                    aria-label={isMusicPlaying ? 'Müziği durdur' : 'Müziği çal'}
                    className="h-8 w-8 inline-flex items-center justify-center bg-[var(--t-accent)] text-[var(--t-accent-text)] hover:bg-[var(--t-accent-hover)] transition-colors cursor-pointer"
                  >
                    {isMusicPlaying ? (
                      <Pause className="h-3.5 w-3.5" />
                    ) : (
                      <Play className="h-3.5 w-3.5 ml-0.5" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => atmosphereStore.skipTrack(1)}
                    aria-label="Sonraki parça"
                    className="p-1.5 text-[var(--t-text-soft)] hover:text-[var(--t-text)] cursor-pointer"
                  >
                    <SkipForward className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => atmosphereStore.toggleMasterMute()}
                  aria-label={isMasterMuted ? 'Sesi aç' : 'Sesi kapat'}
                  className="text-[var(--t-muted)] hover:text-[var(--t-text)] cursor-pointer shrink-0"
                >
                  {isMasterMuted ? (
                    <VolumeX className="h-3.5 w-3.5 text-[var(--t-warning)]" />
                  ) : (
                    <Volume2 className="h-3.5 w-3.5" />
                  )}
                </button>
                <span className="font-mono text-[10px] text-[var(--t-muted)] w-12 shrink-0">
                  Genel
                </span>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.01}
                  value={isMasterMuted ? 0 : prefs.masterVolume}
                  onChange={(e) => atmosphereStore.setMasterVolume(Number(e.target.value))}
                  aria-label="Genel ses seviyesi"
                  className="theme-slider w-full"
                />
                <span className="font-mono text-[10px] text-[var(--t-text-soft)] w-8 text-right tabular-nums shrink-0">
                  {Math.round((isMasterMuted ? 0 : prefs.masterVolume) * 100)}%
                </span>
              </div>
            </div>

            {/* Tabs */}
            <div
              role="tablist"
              aria-label="Atmosfer sekmeleri"
              className="grid grid-cols-3 border-b border-[var(--t-border)] bg-[var(--t-surface)]"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'themes'}
                onClick={() => setActiveTab('themes')}
                className={`py-3 text-xs font-mono inline-flex items-center justify-center gap-1.5 border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
                  activeTab === 'themes'
                    ? 'border-[var(--t-highlight)] text-[var(--t-text)] bg-[var(--t-bg-alt)]'
                    : 'border-transparent text-[var(--t-muted)] hover:text-[var(--t-text)]'
                }`}
              >
                <Palette className="h-3.5 w-3.5" />
                Temalar ({APP_THEMES.length})
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'music'}
                onClick={() => setActiveTab('music')}
                className={`py-3 text-xs font-mono inline-flex items-center justify-center gap-1.5 border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
                  activeTab === 'music'
                    ? 'border-[var(--t-highlight)] text-[var(--t-text)] bg-[var(--t-bg-alt)]'
                    : 'border-transparent text-[var(--t-muted)] hover:text-[var(--t-text)]'
                }`}
              >
                <Music className="h-3.5 w-3.5" />
                Müzik ({MUSIC_TRACKS.length})
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'ambient'}
                onClick={() => setActiveTab('ambient')}
                className={`py-3 text-xs font-mono inline-flex items-center justify-center gap-1.5 border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
                  activeTab === 'ambient'
                    ? 'border-[var(--t-highlight)] text-[var(--t-text)] bg-[var(--t-bg-alt)]'
                    : 'border-transparent text-[var(--t-muted)] hover:text-[var(--t-text)]'
                }`}
              >
                <Wind className="h-3.5 w-3.5" />
                Ortam ({AMBIENT_SOUNDS.length})
              </button>
            </div>

            {/* Tab Content */}
            <div className="flex-1 overflow-y-auto p-5">
              {activeTab === 'themes' && (
                <div className="space-y-4">
                  <p className="text-xs leading-relaxed text-[var(--t-muted)]">
                    16 koyu kamp atmosferi ve 4 açık arşiv kağıdı teması. Seçimin tüm
                    sayfalara anında uygulanır ve tarayıcında saklanır.
                  </p>

                  <div className="grid grid-cols-2 gap-3">
                    {APP_THEMES.map((theme) => {
                      const isSelected = theme.id === prefs.themeId;
                      return (
                        <button
                          key={theme.id}
                          type="button"
                          onClick={() => atmosphereStore.selectTheme(theme.id)}
                          className={`text-left p-3 border transition-colors cursor-pointer flex flex-col gap-2 ${
                            isSelected
                              ? 'border-[var(--t-highlight)] bg-[var(--t-surface-hover)]'
                              : 'border-[var(--t-border)] bg-[var(--t-surface)] hover:border-[var(--t-border-strong)]'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-1">
                              <span
                                className="h-4 w-4 border border-black/20"
                                style={{ backgroundColor: theme.vars.bg }}
                              />
                              <span
                                className="h-4 w-4 border border-black/20"
                                style={{ backgroundColor: theme.vars.accent }}
                              />
                              <span
                                className="h-4 w-4 border border-black/20"
                                style={{ backgroundColor: theme.vars.highlight }}
                              />
                            </div>
                            {isSelected && (
                              <Check className="h-3.5 w-3.5 text-[var(--t-highlight)] shrink-0" />
                            )}
                          </div>

                          <div>
                            <p className="text-xs font-medium text-[var(--t-text)] leading-snug">
                              {theme.name}
                            </p>
                            <p className="mt-0.5 text-[11px] text-[var(--t-muted)] leading-snug">
                              {theme.subtitle}
                            </p>
                            <p className="mt-1 font-mono text-[10px] text-[var(--t-text-soft)]">
                              {theme.mode === 'light' ? 'Açık Tema' : 'Koyu Tema'}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {activeTab === 'music' && (
                <div className="space-y-4">
                  <div className="border border-[var(--t-border)] bg-[var(--t-surface)] p-3.5 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[11px] text-[var(--t-muted)]">
                        Müzik Sesi
                      </span>
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => atmosphereStore.toggleShuffle()}
                          className={`inline-flex items-center gap-1 font-mono text-[11px] cursor-pointer transition-colors whitespace-nowrap ${
                            prefs.shuffle
                              ? 'text-[var(--t-highlight)]'
                              : 'text-[var(--t-muted)] hover:text-[var(--t-text)]'
                          }`}
                        >
                          <Shuffle className="h-3 w-3" />
                          Karıştır {prefs.shuffle ? 'Açık' : 'Kapalı'}
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <input
                        type="range"
                        min={0}
                        max={1}
                        step={0.01}
                        value={prefs.musicVolume}
                        onChange={(e) => atmosphereStore.setMusicVolume(Number(e.target.value))}
                        aria-label="Müzik ses seviyesi"
                        className="theme-slider w-full"
                      />
                      <span className="font-mono text-[11px] text-[var(--t-text-soft)] w-9 text-right tabular-nums shrink-0">
                        {Math.round(prefs.musicVolume * 100)}%
                      </span>
                    </div>
                  </div>

                  <div>
                    <p className="text-xs leading-relaxed text-[var(--t-muted)]">
                      1880’lerin kamp akustik gitarı, hüzünlü piyano ve Vahşi Batı çatışma
                      parçalarından oluşan {MUSIC_TRACKS.length} gerçek enstrümantal ses kaydı.
                      Hikaye bölümüne ve seçimine göre yumuşak geçişle uyarlanır.
                    </p>
                  </div>

                  <ul className="divide-y divide-[var(--t-border)] border-y border-[var(--t-border)]">
                    {MUSIC_TRACKS.map((track, idx) => {
                      const isCurrent = track.id === activeTrack.id;
                      const isPlayingThis = isCurrent && isMusicPlaying;
                      return (
                        <li key={track.id}>
                          <button
                            type="button"
                            onClick={() => {
                              if (isPlayingThis) {
                                atmosphereStore.togglePlayMusic();
                              } else {
                                atmosphereStore.playTrack(track.id);
                              }
                            }}
                            className={`w-full text-left px-3 py-3 flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                              isCurrent
                                ? 'bg-[var(--t-surface-hover)]'
                                : 'hover:bg-[var(--t-surface)]'
                            }`}
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <span className="font-mono text-[11px] text-[var(--t-muted)] w-5 shrink-0 tabular-nums">
                                {String(idx + 1).padStart(2, '0')}
                              </span>
                              <div className="min-w-0">
                                <p
                                  className={`text-sm font-medium truncate ${
                                    isCurrent
                                      ? 'text-[var(--t-highlight)]'
                                      : 'text-[var(--t-text)]'
                                  }`}
                                >
                                  {track.title}
                                </p>
                                <p className="text-[11px] text-[var(--t-muted)] truncate">
                                  {track.mood}
                                </p>
                              </div>
                            </div>
                            <span className="shrink-0 text-[var(--t-text-soft)]">
                              {isPlayingThis ? (
                                <Pause className="h-4 w-4 text-[var(--t-highlight)]" />
                              ) : (
                                <Play className="h-3.5 w-3.5" />
                              )}
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}

              {activeTab === 'ambient' && (
                <div className="space-y-5">
                  {currentSceneProfile && (
                    <div className="border border-[var(--t-highlight)]/60 bg-[var(--t-surface-hover)] p-3.5 space-y-2">
                      <div className="flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <p className="font-mono text-[11px] text-[var(--t-highlight)]">
                            Olaya Göre Otomatik Ses · {currentSceneProfile.label}
                          </p>
                          <p className="mt-0.5 text-xs text-[var(--t-text-soft)] leading-snug">
                            {currentSceneProfile.shortDesc}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            atmosphereStore.toggleAutoSceneAudio(currentSceneProfile)
                          }
                          className={`px-3 py-1.5 font-mono text-[11px] border shrink-0 transition-colors cursor-pointer whitespace-nowrap ${
                            isAutoLive
                              ? 'bg-[var(--t-accent)] border-[var(--t-accent)] text-[var(--t-accent-text)]'
                              : 'bg-[var(--t-bg)] border-[var(--t-border-strong)] text-[var(--t-text)] hover:border-[var(--t-highlight)]'
                          }`}
                        >
                          {isAutoLive
                            ? 'Açık'
                            : prefs.autoSceneAudio
                              ? 'Başlat'
                              : 'Kapalı'}
                        </button>
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-1 gap-2">
                    <button
                      type="button"
                      onClick={() => atmosphereStore.applyCombatPreset()}
                      className="w-full text-left border border-[var(--t-highlight)]/70 bg-[var(--t-surface)] hover:border-[var(--t-highlight)] p-3 transition-colors cursor-pointer"
                    >
                      <p className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[var(--t-highlight)]">
                        <Crosshair className="h-3 w-3" />
                        Çatışma Sesi Paketi (Hazır Kombinasyon)
                      </p>
                      <p className="mt-0.5 text-sm font-medium text-[var(--t-text)]">
                        Silah Sesleri + Dörtnala Atlar + Pusu Gerilimi + Çatışma Müziği
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => atmosphereStore.applyCampPreset()}
                      className="w-full text-left border border-[var(--t-border-strong)] bg-[var(--t-surface)] hover:border-[var(--t-highlight)] p-3 transition-colors cursor-pointer"
                    >
                      <p className="font-mono text-[11px] text-[var(--t-highlight)]">
                        Hazır Kombinasyon 1
                      </p>
                      <p className="mt-0.5 text-sm font-medium text-[var(--t-text)]">
                        Red River Valley (Akustik) + Kamp Ateşi + Rüzgar
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => atmosphereStore.applyRainPreset()}
                      className="w-full text-left border border-[var(--t-border-strong)] bg-[var(--t-surface)] hover:border-[var(--t-highlight)] p-3 transition-colors cursor-pointer"
                    >
                      <p className="font-mono text-[11px] text-[var(--t-highlight)]">
                        Hazır Kombinasyon 2
                      </p>
                      <p className="mt-0.5 text-sm font-medium text-[var(--t-text)]">
                        Yağmurlu Gece + Gök Gürültüsü + Rüzgar
                      </p>
                    </button>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-1">
                    <p className="font-mono text-[11px] text-[var(--t-muted)]">
                      Bağımsız Ses Katmanları ({activeAmbientCount} açık)
                    </p>
                    {activeAmbientCount > 0 && (
                      <button
                        type="button"
                        onClick={() => atmosphereStore.stopAllAmbient()}
                        className="font-mono text-[11px] text-[var(--t-warning)] hover:underline underline-offset-4 cursor-pointer whitespace-nowrap"
                      >
                        Tümünü Kapat
                      </button>
                    )}
                  </div>

                  <div className="space-y-3">
                    {AMBIENT_SOUNDS.map((sound) => {
                      const enabled = prefs.ambientEnabled[sound.id];
                      const vol = prefs.ambientVolumes[sound.id];
                      return (
                        <div
                          key={sound.id}
                          className={`border p-3.5 transition-colors space-y-2.5 ${
                            enabled
                              ? 'border-[var(--t-highlight)] bg-[var(--t-surface-hover)]'
                              : 'border-[var(--t-border)] bg-[var(--t-surface)]'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <p className="text-sm font-medium text-[var(--t-text)]">
                                {sound.label}
                              </p>
                              <p className="mt-0.5 text-[11px] leading-snug text-[var(--t-muted)]">
                                {sound.desc}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => atmosphereStore.toggleAmbient(sound.id)}
                              className={`px-3 py-1.5 font-mono text-[11px] border shrink-0 transition-colors cursor-pointer whitespace-nowrap ${
                                enabled
                                  ? 'bg-[var(--t-accent)] border-[var(--t-accent)] text-[var(--t-accent-text)]'
                                  : 'bg-[var(--t-bg)] border-[var(--t-border-strong)] text-[var(--t-text-soft)] hover:text-[var(--t-text)]'
                              }`}
                            >
                              {enabled ? 'Açık' : 'Kapalı'}
                            </button>
                          </div>

                          <div className="flex items-center gap-3">
                            <input
                              type="range"
                              min={0}
                              max={1}
                              step={0.01}
                              value={vol}
                              onChange={(e) =>
                                atmosphereStore.changeAmbientVolume(
                                  sound.id,
                                  Number(e.target.value)
                                )
                              }
                              aria-label={`${sound.label} ses seviyesi`}
                              className="theme-slider w-full"
                            />
                            <span className="font-mono text-[10px] text-[var(--t-text-soft)] w-8 text-right tabular-nums shrink-0">
                              {Math.round(vol * 100)}%
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
