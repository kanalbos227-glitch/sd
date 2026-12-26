import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  CloudRain,
  Crosshair,
  Flame,
  Loader2,
  PenLine,
  RotateCcw,
  Square,
  Volume2,
  VolumeX,
  Wind,
} from 'lucide-react';
import { atmosphereStore, useAtmosphere } from '../audio/atmosphereStore';
import { classifySceneAudio } from '../audio/sceneSoundClassifier';
import { storySpeechPlayer, type SpeechCueItem } from '../audio/speechPlayer';
import { getMemberById } from '../data/campData';
import { CUSTOM_CHOICE_ID } from '../data/storyScenes';
import { computeCampRelations, MemberThoughtsProfile } from '../utils/relations';
import { pickRealisticScenePhoto } from '../utils/sceneMedia';
import {
  CustomChoiceResponse,
  JournalEntry,
  MemberId,
  RequestedPacing,
  RoleAssignment,
  StoryBeat,
  StoryScene,
} from '../types/story';

const PACING_OPTIONS: Array<{ value: RequestedPacing; label: string }> = [
  { value: 'auto', label: 'Otomatik' },
  { value: 'brief', label: 'Kısa Geçiş' },
  { value: 'balanced', label: 'Dengeli' },
  { value: 'tense', label: 'Gerilimli' },
  { value: 'action', label: 'Uzun Aksiyon' },
];

type GroupedBeatBlock =
  | { kind: 'narration'; text: string; isFirst: boolean }
  | { kind: 'dialogue'; lines: Array<{ speaker: string; line: string }> };

function groupStoryBeats(beats: StoryBeat[]): GroupedBeatBlock[] {
  const blocks: GroupedBeatBlock[] = [];
  let sawFirstNarration = false;

  for (const beat of beats) {
    if (beat.type === 'narration') {
      blocks.push({
        kind: 'narration',
        text: beat.text,
        isFirst: !sawFirstNarration,
      });
      sawFirstNarration = true;
    } else {
      const prev = blocks[blocks.length - 1];
      if (prev && prev.kind === 'dialogue') {
        prev.lines.push({ speaker: beat.speaker, line: beat.line });
      } else {
        blocks.push({
          kind: 'dialogue',
          lines: [{ speaker: beat.speaker, line: beat.line }],
        });
      }
    }
  }

  return blocks;
}

function splitParagraphs(text: string): string[] {
  return text
    .split(/\n{1,}/)
    .map((p) => p.trim())
    .filter(Boolean);
}

function isGangSpeaker(speaker: string): boolean {
  return /^(arthur|dutch|hosea|micah)\b/i.test(speaker.trim());
}

function getSpeakerToneClass(speaker: string): string {
  return isGangSpeaker(speaker)
    ? 'text-[var(--t-highlight)]'
    : 'text-[var(--t-warning)]';
}

interface SpeakButtonProps {
  cueId: string;
  speaker: string;
  text: string;
  activeId: string | null;
  loadingId: string | null;
  onToggle: (item: SpeechCueItem) => void;
  titleHint?: string;
}

function SpeakButton({
  cueId,
  speaker,
  text,
  activeId,
  loadingId,
  onToggle,
  titleHint,
}: SpeakButtonProps) {
  const isPlaying = activeId === cueId;
  const isLoading = loadingId === cueId;
  const isBusy = isPlaying || isLoading;

  return (
    <button
      type="button"
      onClick={() => onToggle({ id: cueId, speaker, text })}
      aria-label={isBusy ? 'Seslendirmeyi durdur' : `${titleHint || speaker} sesiyle dinle`}
      title={isBusy ? 'Durdur' : `${titleHint || speaker} sesiyle dinle`}
      className={`inline-flex items-center gap-1 px-2 py-1 font-mono text-[10px] border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
        isBusy
          ? 'border-[var(--t-highlight)] bg-[var(--t-surface-hover)] text-[var(--t-highlight)]'
          : 'border-[var(--t-border)] text-[var(--t-muted)] hover:border-[var(--t-highlight)] hover:text-[var(--t-text)]'
      }`}
    >
      {isLoading ? (
        <Loader2 className="h-3 w-3 animate-spin" />
      ) : isPlaying ? (
        <Square className="h-2.5 w-2.5 fill-current" />
      ) : (
        <Volume2 className="h-3 w-3" />
      )}
      <span>{isLoading ? 'Ses...' : isPlaying ? 'Durdur' : 'Dinle'}</span>
    </button>
  );
}

interface StorySectionProps {
  scenes: StoryScene[];
  assignments: Record<MemberId, RoleAssignment>;
  choicesByScene: Record<string, string>;
  customChoicesByScene: Record<string, string>;
  customResponsesByScene: Record<string, CustomChoiceResponse>;
  onSelectChoice: (sceneId: string, choiceId: string) => void;
  onSaveCustomChoice: (sceneId: string, text: string) => Promise<void>;
  onContinueStory: () => Promise<number | null>;
  onRewriteScene: (sceneId: string, pacing: RequestedPacing) => Promise<boolean>;
  isResponding: boolean;
  respondError: string | null;
  isGeneratingNext: boolean;
  continueError: string | null;
  rewritingSceneId: string | null;
  rewriteError: string | null;
  requestedPacing: RequestedPacing;
  onChangeRequestedPacing: (pacing: RequestedPacing) => void;
  campStats: { morale: number; stealth: number; readiness: number };
  journalEntries: JournalEntry[];
  thoughtProfiles: MemberThoughtsProfile[];
  onOpenThoughts: () => void;
}

function MeterRow({ label, value }: { label: string; value: number }) {
  const clamped = Math.max(0, Math.min(100, value));
  const statusText =
    clamped >= 75 ? 'Güçlü' : clamped >= 50 ? 'Dengeli' : clamped >= 30 ? 'Kırılgan' : 'Kritik';

  return (
    <div className="space-y-1.5">
      <div className="flex items-baseline justify-between gap-2 text-xs">
        <span className="text-[var(--t-text)]">{label}</span>
        <span className="font-mono text-[var(--t-text-soft)] tabular-nums">
          {clamped} / 100 · {statusText}
        </span>
      </div>
      <div className="h-1.5 w-full bg-[var(--t-border)] overflow-hidden">
        <div
          className="h-full bg-[var(--t-highlight)] transition-all duration-300"
          style={{ width: `${clamped}%` }}
        />
      </div>
    </div>
  );
}

export function StorySection({
  scenes,
  assignments,
  choicesByScene,
  customChoicesByScene,
  customResponsesByScene,
  onSelectChoice,
  onSaveCustomChoice,
  onContinueStory,
  onRewriteScene,
  isResponding,
  respondError,
  isGeneratingNext,
  continueError,
  rewritingSceneId,
  rewriteError,
  requestedPacing,
  onChangeRequestedPacing,
  campStats,
  journalEntries,
  thoughtProfiles,
  onOpenThoughts,
}: StorySectionProps) {
  const [activeSceneIndex, setActiveSceneIndex] = useState(0);
  const relations = useMemo(
    () =>
      computeCampRelations(
        assignments,
        scenes,
        choicesByScene,
        customResponsesByScene
      ),
    [assignments, scenes, choicesByScene, customResponsesByScene]
  );
  const safeIndex = Math.min(activeSceneIndex, Math.max(0, scenes.length - 1));
  const scene = scenes[safeIndex];
  const isLastScene = safeIndex === scenes.length - 1;
  const featuredMember = getMemberById(scene.featuredMemberId);
  const selectedChoiceId = choicesByScene[scene.id];
  const savedCustomText = customChoicesByScene[scene.id] ?? '';
  const customResponse = customResponsesByScene[scene.id];
  const isCustomSelected = selectedChoiceId === CUSTOM_CHOICE_ID;

  const [customDraft, setCustomDraft] = useState(savedCustomText);
  const [customPanelOpen, setCustomPanelOpen] = useState(isCustomSelected);
  const [rewritePanelOpen, setRewritePanelOpen] = useState(false);
  const [rewritePacing, setRewritePacing] = useState<RequestedPacing>('action');
  const [imageFailed, setImageFailed] = useState(false);
  const [sidebarSpeakerId, setSidebarSpeakerId] = useState<MemberId>('arthur');
  const [activeSpeechId, setActiveSpeechId] = useState<string | null>(null);
  const [loadingSpeechId, setLoadingSpeechId] = useState<string | null>(null);
  const [isSequencePlaying, setIsSequencePlaying] = useState(false);
  const [speechError, setSpeechError] = useState<string | null>(null);

  const activeSidebarThoughts =
    thoughtProfiles.find((p) => p.member.id === sidebarSpeakerId) ?? thoughtProfiles[0];

  const isGeneratedScene = safeIndex >= 4;
  const isRewritingThis = rewritingSceneId === scene.id;

  useEffect(() => {
    setCustomDraft(customChoicesByScene[scene.id] ?? '');
    setCustomPanelOpen(choicesByScene[scene.id] === CUSTOM_CHOICE_ID);
  }, [scene.id, choicesByScene, customChoicesByScene]);

  useEffect(() => {
    setRewritePanelOpen(false);
    setRewritePacing('action');
    setImageFailed(false);
    setSpeechError(null);
    setIsSequencePlaying(false);
    storySpeechPlayer.stop((active, loading) => {
      setActiveSpeechId(active);
      setLoadingSpeechId(loading);
    });
  }, [scene.id, scene.imageUrl]);

  useEffect(() => {
    return () => {
      storySpeechPlayer.stop();
    };
  }, []);

  const selectedChoice =
    !isCustomSelected ? scene.choices.find((c) => c.id === selectedChoiceId) ?? null : null;

  const atmosphere = useAtmosphere();

  const activeOutcomeText = useMemo(() => {
    if (selectedChoice) {
      return `${selectedChoice.pathLabel} ${selectedChoice.label} ${selectedChoice.outcomeProse}`;
    }
    if (isCustomSelected && customResponse) {
      return `${savedCustomText} ${customResponse.replyLine} ${customResponse.outcomeProse}`;
    }
    return undefined;
  }, [customResponse, isCustomSelected, savedCustomText, selectedChoice]);

  const sceneSoundProfile = useMemo(
    () => classifySceneAudio(scene, activeOutcomeText),
    [scene, activeOutcomeText]
  );

  useEffect(() => {
    atmosphereStore.syncSceneProfile(sceneSoundProfile);
  }, [sceneSoundProfile]);

  const resolvedPhoto = useMemo(() => {
    if (scene.imageUrl) {
      return {
        url: scene.imageUrl,
        alt: scene.imageAlt || `${scene.title} sahne fotoğrafı`,
      };
    }
    if (safeIndex + 1 >= 19) {
      const prevScene = safeIndex > 0 ? scenes[safeIndex - 1] : null;
      const prevUrl =
        prevScene && safeIndex >= 19
          ? prevScene.imageUrl || pickRealisticScenePhoto(prevScene).url
          : null;
      return pickRealisticScenePhoto(scene, prevUrl);
    }
    return null;
  }, [scene, safeIndex, scenes]);

  const groupedBeats = useMemo(
    () => (scene.storyBeats && scene.storyBeats.length > 0 ? groupStoryBeats(scene.storyBeats) : null),
    [scene.storyBeats]
  );

  const sceneSpeechCues = useMemo<SpeechCueItem[]>(() => {
    if (groupedBeats) {
      const cues: SpeechCueItem[] = [];
      groupedBeats.forEach((block, bIdx) => {
        if (block.kind === 'narration') {
          cues.push({
            id: `${scene.id}-beat-nar-${bIdx}`,
            speaker: 'Anlatıcı (Arthur)',
            text: block.text,
          });
        } else {
          block.lines.forEach((line, lIdx) => {
            cues.push({
              id: `${scene.id}-beat-dlg-${bIdx}-${lIdx}`,
              speaker: line.speaker,
              text: line.line,
            });
          });
        }
      });
      return cues;
    }

    const cues: SpeechCueItem[] = scene.openingParagraphs.map((paragraph, idx) => ({
      id: `${scene.id}-open-nar-${idx}`,
      speaker: 'Anlatıcı (Arthur)',
      text: paragraph,
    }));
    scene.dialogue.forEach((line, idx) => {
      cues.push({
        id: `${scene.id}-open-dlg-${idx}`,
        speaker: line.speaker,
        text: line.line,
      });
    });
    return cues;
  }, [groupedBeats, scene.dialogue, scene.id, scene.openingParagraphs]);

  function handleToggleSingleSpeech(item: SpeechCueItem) {
    setSpeechError(null);
    setIsSequencePlaying(false);
    void storySpeechPlayer.toggleSingle(
      item,
      (active, loading) => {
        setActiveSpeechId(active);
        setLoadingSpeechId(loading);
      },
      (msg) => setSpeechError(msg)
    );
  }

  function handleToggleSceneSequence() {
    setSpeechError(null);
    void storySpeechPlayer.toggleSequence(
      sceneSpeechCues,
      (active, loading) => {
        setActiveSpeechId(active);
        setLoadingSpeechId(loading);
      },
      (playingSeq) => setIsSequencePlaying(playingSeq),
      (msg) => setSpeechError(msg),
      isSequencePlaying
    );
  }

  const generatingLabel =
    requestedPacing === 'action'
      ? 'Aksiyon Bölümü Yazılıyor...'
      : requestedPacing === 'tense'
        ? 'Gerilim Bölümü Yazılıyor...'
        : requestedPacing === 'brief'
          ? 'Kısa Bölüm Yazılıyor...'
          : 'Yeni Bölüm Yazılıyor...';

  function handleSelectSceneTab(idx: number) {
    setActiveSceneIndex(idx);
    const nextScene = scenes[idx];
    if (nextScene && atmosphere.prefs.autoSceneAudio) {
      atmosphereStore.syncSceneProfile(classifySceneAudio(nextScene), { forceUnlock: true });
    }
  }

  async function handleCustomSubmit(e: FormEvent) {
    e.preventDefault();
    const trimmed = customDraft.trim();
    if (!trimmed || isResponding) return;
    if (atmosphere.prefs.autoSceneAudio) {
      atmosphereStore.syncSceneProfile(
        classifySceneAudio(scene, trimmed),
        { forceUnlock: true }
      );
    }
    await onSaveCustomChoice(scene.id, trimmed);
  }

  async function handleNextOrContinue() {
    if (!isLastScene) {
      const nextIdx = Math.min(scenes.length - 1, safeIndex + 1);
      handleSelectSceneTab(nextIdx);
      return;
    }
    const newIndex = await onContinueStory();
    if (newIndex !== null) {
      setActiveSceneIndex(newIndex);
    }
  }

  async function handleConfirmRewrite() {
    if (!isGeneratedScene || isRewritingThis || isGeneratingNext) return;
    const ok = await onRewriteScene(scene.id, rewritePacing);
    if (ok) {
      setRewritePanelOpen(false);
    }
  }

  return (
    <section id="hikaye" className="border-b border-[var(--t-border)] bg-[var(--t-bg-alt)] py-20">
      <div className="mx-auto max-w-6xl px-6">
        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4 border-b border-[var(--t-border)] pb-6">
          <div>
            <p className="font-mono text-xs tracking-[0.06em] text-[var(--t-highlight)]">
              Anlatıcı: Arthur Morgan (19) · 1882 Güzü
            </p>
            <h2 className="mt-2 font-display text-3xl font-semibold text-[var(--t-text)]">
              Kamp Ateşi Hikayesi
            </h2>
          </div>

          <div
            role="tablist"
            aria-label="Hikaye bölümleri"
            className="flex flex-wrap items-center gap-1 bg-[var(--t-bg)] p-1 border border-[var(--t-border)]"
          >
            {scenes.map((item, idx) => {
              const isActive = idx === safeIndex;
              const isDone = Boolean(choicesByScene[item.id]);
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => handleSelectSceneTab(idx)}
                  title={item.dateLabel ? `${item.dateLabel} · ${item.title}` : item.title}
                  className={`px-3 py-1.5 font-mono text-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'bg-[var(--t-accent)] text-[var(--t-accent-text)] font-medium'
                      : isDone
                      ? 'text-[var(--t-highlight)] hover:bg-[var(--t-surface-hover)]'
                      : 'text-[var(--t-text-soft)] hover:text-[var(--t-text)] hover:bg-[var(--t-surface-hover)]'
                  }`}
                >
                  {idx + 1}. Bölüm{isDone ? ' ✓' : ''}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-10 grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-12 items-start">
          <article className="max-w-[68ch]">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <p className="font-mono text-xs text-[var(--t-muted)] flex flex-wrap items-center gap-x-2 gap-y-1">
                <span className="font-semibold text-[var(--t-text)]">{scene.chapterNumber}</span>
                <span aria-hidden="true">·</span>
                <span className="text-[var(--t-highlight)] font-medium">
                  {scene.dateLabel || '14 Ekim 1882 · 1. Gün'}
                </span>
                {scene.pacingLabel && (
                  <>
                    <span aria-hidden="true"> · </span>
                    <span
                      className={
                        scene.pacing === 'action' || scene.pacing === 'tense'
                          ? 'text-[var(--t-highlight)]'
                          : 'text-[var(--t-text-soft)]'
                      }
                    >
                      {scene.pacingLabel}
                    </span>
                  </>
                )}
                <span aria-hidden="true"> · </span>
                <span>{scene.timeOfDay}</span>
                <span aria-hidden="true"> · </span>
                <span>{scene.location}</span>
              </p>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => atmosphereStore.toggleAutoSceneAudio(sceneSoundProfile)}
                  title={sceneSoundProfile.shortDesc}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 font-mono text-[11px] border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    atmosphere.prefs.autoSceneAudio && atmosphere.audioUnlocked
                      ? 'border-[var(--t-highlight)] bg-[var(--t-surface-hover)] text-[var(--t-highlight)]'
                      : 'border-[var(--t-border)] text-[var(--t-text-soft)] hover:text-[var(--t-text)] hover:border-[var(--t-muted)]'
                  }`}
                >
                  {!atmosphere.prefs.autoSceneAudio ? (
                    <VolumeX className="h-3 w-3" />
                  ) : sceneSoundProfile.mood === 'gunfight' ||
                    sceneSoundProfile.mood === 'chase' ? (
                    <Crosshair className="h-3 w-3" />
                  ) : sceneSoundProfile.mood === 'storm' ? (
                    <CloudRain className="h-3 w-3" />
                  ) : sceneSoundProfile.mood === 'camp' ? (
                    <Flame className="h-3 w-3" />
                  ) : (
                    <Wind className="h-3 w-3" />
                  )}
                  <span>
                    {atmosphere.prefs.autoSceneAudio && atmosphere.audioUnlocked
                      ? `Ortam: ${sceneSoundProfile.label}`
                      : atmosphere.prefs.autoSceneAudio
                        ? `Ortam Başlat: ${sceneSoundProfile.label}`
                        : 'Olaya Göre Ses: Kapalı'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={handleToggleSceneSequence}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 font-mono text-[11px] border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    isSequencePlaying
                      ? 'border-[var(--t-highlight)] bg-[var(--t-surface-hover)] text-[var(--t-highlight)]'
                      : 'border-[var(--t-border)] text-[var(--t-text-soft)] hover:text-[var(--t-text)] hover:border-[var(--t-muted)]'
                  }`}
                >
                  {isSequencePlaying && loadingSpeechId ? (
                    <Loader2 className="h-3 w-3 animate-spin" />
                  ) : isSequencePlaying ? (
                    <Square className="h-2.5 w-2.5 fill-current" />
                  ) : (
                    <Volume2 className="h-3 w-3" />
                  )}
                  {isSequencePlaying ? 'Okumayı Durdur' : 'Bölümü Sırayla Dinle'}
                </button>

                {isGeneratedScene && (
                  <button
                    type="button"
                    disabled={Boolean(rewritingSceneId) || isGeneratingNext}
                    onClick={() => setRewritePanelOpen((prev) => !prev)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 font-mono text-[11px] text-[var(--t-text-soft)] border border-[var(--t-border)] hover:text-[var(--t-text)] hover:border-[var(--t-muted)] disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    {isRewritingThis ? (
                      <Loader2 className="h-3 w-3 animate-spin" />
                    ) : (
                      <RotateCcw className="h-3 w-3" />
                    )}
                    {isRewritingThis ? 'Yeniden Yazılıyor...' : 'Bu Bölümü Yeniden Yaz'}
                  </button>
                )}
              </div>
            </div>

            {speechError && (
              <p className="mt-3 text-xs text-[var(--t-warning)] border border-[var(--t-warning)]/40 bg-[var(--t-surface)] px-3.5 py-2">
                {speechError}
              </p>
            )}

            <h3 className="mt-2 font-display text-2xl sm:text-3xl font-semibold text-[var(--t-text)]">
              {scene.title}
            </h3>

            {isGeneratedScene && rewritePanelOpen && (
              <div className="mt-4 bg-[var(--t-surface)] border border-[var(--t-border-strong)] p-4 space-y-3">
                <p className="text-xs text-[var(--t-text-soft)]">
                  {safeIndex + 1}. bölümü çatışılan düşmanlar, kanun adamları ve yan karakterlerin
                  doğrudan diyaloglarıyla birlikte yeniden yaz.
                </p>
                <div
                  role="radiogroup"
                  aria-label="Yeniden yazma temposu"
                  className="flex flex-wrap items-center gap-1 bg-[var(--t-bg)] p-1 border border-[var(--t-border)] w-fit"
                >
                  {PACING_OPTIONS.map((option) => {
                    const isActive = rewritePacing === option.value;
                    return (
                      <button
                        key={option.value}
                        type="button"
                        role="radio"
                        aria-checked={isActive}
                        disabled={isRewritingThis}
                        onClick={() => setRewritePacing(option.value)}
                        className={`px-2.5 py-1 font-mono text-[11px] transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 ${
                          isActive
                            ? 'bg-[var(--t-accent)] text-[var(--t-accent-text)]'
                            : 'text-[var(--t-text-soft)] hover:text-[var(--t-text)] hover:bg-[var(--t-surface-hover)]'
                        }`}
                      >
                        {option.label}
                      </button>
                    );
                  })}
                </div>
                {rewriteError && (
                  <p className="text-xs text-[var(--t-warning)]">{rewriteError}</p>
                )}
                <div className="flex items-center gap-2.5 pt-1">
                  <button
                    type="button"
                    disabled={isRewritingThis || isGeneratingNext}
                    onClick={handleConfirmRewrite}
                    className="inline-flex items-center gap-1.5 bg-[var(--t-accent)] px-3.5 py-1.5 text-xs font-medium text-[var(--t-accent-text)] hover:bg-[var(--t-accent-hover)] disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    {isRewritingThis && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    {isRewritingThis
                      ? `${safeIndex + 1}. Bölüm Yeniden Yazılıyor...`
                      : 'Yeniden Yaz'}
                  </button>
                  <button
                    type="button"
                    disabled={isRewritingThis}
                    onClick={() => setRewritePanelOpen(false)}
                    className="px-3 py-1.5 text-xs text-[var(--t-text-soft)] hover:text-[var(--t-text)] transition-colors cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-50"
                  >
                    Vazgeç
                  </button>
                </div>
              </div>
            )}

            {isGeneratedScene && !rewritePanelOpen && rewriteError && (
              <p className="mt-4 text-xs text-[var(--t-warning)] border border-[var(--t-warning)]/40 bg-[var(--t-surface)] px-4 py-2.5">
                {rewriteError}
              </p>
            )}

            {resolvedPhoto && (
              <figure className="mt-6">
                <div className="relative aspect-[16/9] w-full overflow-hidden border border-[var(--t-border)] bg-[var(--t-bg)]">
                  {!imageFailed ? (
                    <img
                      src={resolvedPhoto.url}
                      alt={resolvedPhoto.alt}
                      referrerPolicy="no-referrer"
                      onError={() => setImageFailed(true)}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-[var(--t-surface)] px-6 text-center">
                      <span className="font-mono text-xs text-[var(--t-muted)]">
                        {scene.location} · {scene.timeOfDay}
                      </span>
                    </div>
                  )}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/55 to-transparent"
                  />
                </div>
                <figcaption className="mt-2 font-mono text-[11px] text-[var(--t-muted)]">
                  {scene.location} · {scene.timeOfDay}
                </figcaption>
              </figure>
            )}

            {groupedBeats ? (
              <div className="mt-6 space-y-5">
                {groupedBeats.map((block, idx) =>
                  block.kind === 'narration' ? (
                    <div key={idx} className="flex items-start justify-between gap-3">
                      <p
                        className={`text-[17px] leading-[1.82] text-[var(--t-text-soft)] flex-1 ${
                          block.isFirst ? 'drop-cap' : ''
                        }`}
                      >
                        {block.text}
                      </p>
                      <div className="pt-1.5 shrink-0">
                        <SpeakButton
                          cueId={`${scene.id}-beat-nar-${idx}`}
                          speaker="Anlatıcı (Arthur)"
                          text={block.text}
                          activeId={activeSpeechId}
                          loadingId={loadingSpeechId}
                          onToggle={handleToggleSingleSpeech}
                          titleHint="Arthur / Anlatıcı"
                        />
                      </div>
                    </div>
                  ) : (
                    <div
                      key={idx}
                      className="my-7 border-y border-[var(--t-border)] py-4 space-y-3"
                    >
                      {block.lines.map((line, lineIdx) => (
                        <div
                          key={lineIdx}
                          className="flex items-start justify-between gap-3"
                        >
                          <p className="text-[16px] leading-[1.7] text-[var(--t-text)] flex-1">
                            <span
                              className={`font-mono text-xs mr-3 ${getSpeakerToneClass(
                                line.speaker
                              )}`}
                            >
                              {line.speaker}:
                            </span>
                            <span className="italic">{line.line}</span>
                          </p>
                          <div className="pt-1 shrink-0">
                            <SpeakButton
                              cueId={`${scene.id}-beat-dlg-${idx}-${lineIdx}`}
                              speaker={line.speaker}
                              text={line.line}
                              activeId={activeSpeechId}
                              loadingId={loadingSpeechId}
                              onToggle={handleToggleSingleSpeech}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  )
                )}
              </div>
            ) : (
              <>
                <div className="mt-6 space-y-5 text-[17px] leading-[1.82] text-[var(--t-text-soft)]">
                  {scene.openingParagraphs.map((paragraph, idx) => (
                    <div key={idx} className="flex items-start justify-between gap-3">
                      <p className={`${idx === 0 ? 'drop-cap ' : ''}flex-1`}>{paragraph}</p>
                      <div className="pt-1.5 shrink-0">
                        <SpeakButton
                          cueId={`${scene.id}-open-nar-${idx}`}
                          speaker="Anlatıcı (Arthur)"
                          text={paragraph}
                          activeId={activeSpeechId}
                          loadingId={loadingSpeechId}
                          onToggle={handleToggleSingleSpeech}
                          titleHint="Arthur / Anlatıcı"
                        />
                      </div>
                    </div>
                  ))}
                </div>

                <div className="mt-8 border-y border-[var(--t-border)] py-5 space-y-3">
                  {scene.dialogue.map((line, idx) => (
                    <div key={idx} className="flex items-start justify-between gap-3">
                      <p className="text-[16px] leading-[1.7] text-[var(--t-text)] flex-1">
                        <span
                          className={`font-mono text-xs mr-3 ${getSpeakerToneClass(line.speaker)}`}
                        >
                          {line.speaker}:
                        </span>
                        <span className="italic">{line.line}</span>
                      </p>
                      <div className="pt-1 shrink-0">
                        <SpeakButton
                          cueId={`${scene.id}-open-dlg-${idx}`}
                          speaker={line.speaker}
                          text={line.line}
                          activeId={activeSpeechId}
                          loadingId={loadingSpeechId}
                          onToggle={handleToggleSingleSpeech}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}

            <div className="mt-8">
              <p className="font-medium text-[var(--t-text)] text-[15px]">{scene.promptQuestion}</p>

              <div className="mt-4 space-y-3">
                {scene.choices.map((choice) => {
                  const isPicked = selectedChoiceId === choice.id;
                  return (
                    <button
                      key={choice.id}
                      type="button"
                      onClick={() => {
                        setCustomPanelOpen(false);
                        if (atmosphere.prefs.autoSceneAudio) {
                          atmosphereStore.syncSceneProfile(
                            classifySceneAudio(
                              scene,
                              `${choice.pathLabel} ${choice.label} ${choice.outcomeProse}`
                            ),
                            { forceUnlock: true }
                          );
                        }
                        onSelectChoice(scene.id, choice.id);
                      }}
                      className={`w-full text-left p-4 border transition-colors cursor-pointer ${
                        isPicked
                          ? 'bg-[var(--t-surface-hover)] border-[var(--t-highlight)]'
                          : 'bg-[var(--t-bg)] border-[var(--t-border)] hover:border-[var(--t-muted)]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-4 mb-1.5">
                        <span className="font-mono text-[11px] text-[var(--t-highlight)]">
                          {choice.pathLabel}
                        </span>
                        {isPicked && (
                          <span className="font-mono text-[11px] text-[var(--t-text)] shrink-0">
                            Seçildi
                          </span>
                        )}
                      </div>
                      <span className="block text-[15px] font-medium text-[var(--t-text)]">
                        {choice.label}
                      </span>
                      <p className="mt-1.5 font-mono text-xs text-[var(--t-muted)]">
                        {choice.sublabel}
                      </p>
                    </button>
                  );
                })}

                <div
                  className={`border transition-colors ${
                    isCustomSelected || customPanelOpen
                      ? 'bg-[var(--t-surface-hover)] border-[var(--t-highlight)]'
                      : 'bg-[var(--t-bg)] border-[var(--t-border)] hover:border-[var(--t-muted)]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setCustomPanelOpen((prev) => !prev)}
                    className="w-full text-left p-4 cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-4 mb-1">
                      <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[var(--t-highlight)]">
                        <PenLine className="h-3.5 w-3.5" />
                        Kendi Yazdığın Seçenek
                      </span>
                      {isCustomSelected && (
                        <span className="font-mono text-[11px] text-[var(--t-text)] shrink-0">
                          Seçildi
                        </span>
                      )}
                    </div>
                    <span className="block text-[15px] font-medium text-[var(--t-text)]">
                      {isCustomSelected && savedCustomText
                        ? `“${savedCustomText}”`
                        : 'Kendi sözünü veya hamleni yaz — karşı taraf doğrudan yanıtlasın'}
                    </span>
                  </button>

                  {customPanelOpen && (
                    <form
                      onSubmit={handleCustomSubmit}
                      className="px-4 pb-4 pt-1 border-t border-[var(--t-border-strong)] space-y-3"
                    >
                      <label
                        htmlFor={`custom-choice-${scene.id}`}
                        className="block font-mono text-[11px] text-[var(--t-muted)]"
                      >
                        Arthur’un bu sahnedeki cevabı veya eylemi
                      </label>
                      <textarea
                        id={`custom-choice-${scene.id}`}
                        rows={3}
                        required
                        disabled={isResponding}
                        value={customDraft}
                        onChange={(e) => setCustomDraft(e.target.value)}
                        placeholder="Örn: Dinlenmek hakkımız Hosea. Önce biraz uyuyalım, yarın tekrar bakalım..."
                        className="w-full bg-[var(--t-bg)] border border-[var(--t-border-strong)] p-3 text-sm leading-relaxed text-[var(--t-text)] placeholder:text-[var(--t-muted)] focus:border-[var(--t-highlight)] resize-y disabled:opacity-60"
                      />
                      {respondError && (
                        <p className="text-xs text-[var(--t-warning)]">{respondError}</p>
                      )}
                      <div className="flex items-center justify-between gap-3">
                        <span className="font-mono text-[11px] text-[var(--t-muted)]">
                          {isResponding
                            ? `${featuredMember.name} cevabını düşünüyor...`
                            : 'Karşı taraf karakterine göre cevap verir'}
                        </span>
                        <button
                          type="submit"
                          disabled={isResponding || !customDraft.trim()}
                          className="inline-flex items-center gap-2 bg-[var(--t-accent)] px-4 py-2 text-xs font-medium text-[var(--t-accent-text)] hover:bg-[var(--t-accent-hover)] disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap shrink-0"
                        >
                          {isResponding && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                          {isResponding ? 'Yanıt Alınıyor' : 'Gönder ve Cevap Al'}
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              </div>

              {selectedChoice && (
                <div className="mt-6 bg-[var(--t-surface)] border border-[var(--t-border-strong)] p-5">
                  <div className="flex items-center justify-between gap-3">
                    <p className="font-mono text-xs text-[var(--t-highlight)]">
                      Seçimin Sonucu · {selectedChoice.pathLabel}
                    </p>
                    <SpeakButton
                      cueId={`${scene.id}-outcome-${selectedChoice.id}`}
                      speaker="Anlatıcı (Arthur)"
                      text={selectedChoice.outcomeProse}
                      activeId={activeSpeechId}
                      loadingId={loadingSpeechId}
                      onToggle={handleToggleSingleSpeech}
                      titleHint="Arthur / Anlatıcı"
                    />
                  </div>
                  <div className="mt-2 space-y-3">
                    {splitParagraphs(selectedChoice.outcomeProse).map((para, pIdx) => (
                      <p key={pIdx} className="text-[16px] leading-[1.75] text-[var(--t-text)]">
                        {para}
                      </p>
                    ))}
                  </div>
                  <p className="mt-3 pt-3 border-t border-[var(--t-border)] text-xs text-[var(--t-text-soft)] italic">
                    Günlüğe eklendi: “{selectedChoice.journalLine}”
                  </p>
                </div>
              )}

              {isCustomSelected && savedCustomText && (
                <div className="mt-6 bg-[var(--t-surface)] border border-[var(--t-border-strong)] p-5 space-y-4">
                  <p className="font-mono text-xs text-[var(--t-highlight)]">
                    Seçimin Sonucu · Kendi Yazdığın Seçenek
                  </p>
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-[15px] leading-[1.7] text-[var(--t-text-soft)] flex-1">
                      <span className="font-mono text-xs text-[var(--t-muted)] mr-2">
                        Arthur (19):
                      </span>
                      <span className="italic">“{savedCustomText}”</span>
                    </p>
                    <div className="pt-0.5 shrink-0">
                      <SpeakButton
                        cueId={`${scene.id}-custom-arthur`}
                        speaker="Arthur (19)"
                        text={savedCustomText}
                        activeId={activeSpeechId}
                        loadingId={loadingSpeechId}
                        onToggle={handleToggleSingleSpeech}
                        titleHint="Arthur (19)"
                      />
                    </div>
                  </div>

                  {customResponse ? (
                    <>
                      <div className="flex items-start justify-between gap-3 border-y border-[var(--t-border)] py-3">
                        <p className="text-[16px] leading-[1.75] text-[var(--t-text)] flex-1">
                          <span
                            className={`font-mono text-xs mr-2 ${getSpeakerToneClass(
                              customResponse.speaker
                            )}`}
                          >
                            {customResponse.speaker}:
                          </span>
                          <span className="italic">{customResponse.replyLine}</span>
                        </p>
                        <div className="pt-0.5 shrink-0">
                          <SpeakButton
                            cueId={`${scene.id}-custom-reply`}
                            speaker={customResponse.speaker}
                            text={customResponse.replyLine}
                            activeId={activeSpeechId}
                            loadingId={loadingSpeechId}
                            onToggle={handleToggleSingleSpeech}
                          />
                        </div>
                      </div>
                      <div className="flex items-start justify-between gap-3">
                        <div className="space-y-3 flex-1">
                          {splitParagraphs(customResponse.outcomeProse).map((para, pIdx) => (
                            <p
                              key={pIdx}
                              className="text-[16px] leading-[1.75] text-[var(--t-text)]"
                            >
                              {para}
                            </p>
                          ))}
                        </div>
                        <div className="pt-1 shrink-0">
                          <SpeakButton
                            cueId={`${scene.id}-custom-outcome`}
                            speaker="Anlatıcı (Arthur)"
                            text={customResponse.outcomeProse}
                            activeId={activeSpeechId}
                            loadingId={loadingSpeechId}
                            onToggle={handleToggleSingleSpeech}
                            titleHint="Arthur / Anlatıcı"
                          />
                        </div>
                      </div>
                      <p className="pt-2 border-t border-[var(--t-border)] text-xs text-[var(--t-text-soft)] italic">
                        Günlüğe eklendi: “{customResponse.journalLine}”
                      </p>
                    </>
                  ) : (
                    <p className="text-sm text-[var(--t-text-soft)]">
                      Karşı tarafın cevabını görmek için yukarıdan “Gönder ve Cevap Al” butonuna
                      basabilirsin.
                    </p>
                  )}
                </div>
              )}
            </div>

            {continueError && (
              <p className="mt-6 text-xs text-[var(--t-warning)] border border-[var(--t-warning)]/40 bg-[var(--t-surface)] px-4 py-3">
                {continueError}
              </p>
            )}

            {isLastScene && (
              <div className="mt-10 pt-6 border-t border-[var(--t-border)] space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
                  <span className="font-mono text-[11px] text-[var(--t-muted)]">
                    Sonraki bölüm temposu ({scenes.length + 1}. Bölüm)
                  </span>
                  <div
                    role="radiogroup"
                    aria-label="Sonraki bölüm temposu"
                    className="flex flex-wrap items-center gap-1 bg-[var(--t-bg)] p-1 border border-[var(--t-border)]"
                  >
                    {PACING_OPTIONS.map((option) => {
                      const isActive = requestedPacing === option.value;
                      return (
                        <button
                          key={option.value}
                          type="button"
                          role="radio"
                          aria-checked={isActive}
                          disabled={isGeneratingNext}
                          onClick={() => onChangeRequestedPacing(option.value)}
                          className={`px-2.5 py-1 font-mono text-[11px] transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                            isActive
                              ? 'bg-[var(--t-accent)] text-[var(--t-accent-text)]'
                              : 'text-[var(--t-text-soft)] hover:text-[var(--t-text)] hover:bg-[var(--t-surface-hover)]'
                          }`}
                        >
                          {option.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            <div
              className={`${
                isLastScene ? 'mt-5' : 'mt-10 pt-6 border-t border-[var(--t-border)]'
              } flex flex-wrap items-center justify-between gap-4`}
            >
              <button
                type="button"
                disabled={safeIndex === 0 || isGeneratingNext}
                onClick={() => handleSelectSceneTab(Math.max(0, safeIndex - 1))}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm text-[var(--t-text)] border border-[var(--t-border)] hover:border-[var(--t-muted)] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <ChevronLeft className="h-4 w-4" />
                Önceki Bölüm
              </button>

              <button
                type="button"
                disabled={isGeneratingNext}
                onClick={handleNextOrContinue}
                className={`inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-60 disabled:cursor-not-allowed ${
                  isLastScene
                    ? 'bg-[var(--t-accent)] text-[var(--t-accent-text)] hover:bg-[var(--t-accent-hover)]'
                    : 'text-[var(--t-text)] border border-[var(--t-border)] hover:border-[var(--t-muted)]'
                }`}
              >
                {isGeneratingNext ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    {generatingLabel}
                  </>
                ) : isLastScene ? (
                  <>
                    Devamını Oluştur ({scenes.length + 1}. Bölüm)
                    <ChevronRight className="h-4 w-4" />
                  </>
                ) : (
                  <>
                    Sonraki Bölüm
                    <ChevronRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </div>
          </article>

          <aside className="space-y-8 lg:sticky lg:top-24 border-t border-[var(--t-border)] pt-8 lg:border-t-0 lg:border-l lg:pl-8 lg:pt-0">
            <div>
              <p className="font-mono text-xs text-[var(--t-muted)]">Sahnedeki Karakter</p>
              <p className="mt-1 font-display text-lg text-[var(--t-text)]">{featuredMember.name}</p>
              <p className="font-mono text-xs text-[var(--t-highlight)] tabular-nums">
                {featuredMember.age1882} yaşında · {featuredMember.nickname}
              </p>
              <p className="mt-2 text-sm leading-relaxed text-[var(--t-text-soft)] italic">
                {featuredMember.campfireQuote}
              </p>
            </div>

            <div className="border-t border-[var(--t-border)] pt-6 space-y-4">
              <p className="font-mono text-xs text-[var(--t-muted)]">Kamp Dengesi (Rol + Kararlar)</p>
              <MeterRow label="Çete Morali" value={campStats.morale} />
              <MeterRow label="Sessizlik ve Gizlilik" value={campStats.stealth} />
              <MeterRow label="Blackwater Hazırlığı" value={campStats.readiness} />
            </div>

            <div className="border-t border-[var(--t-border)] pt-6 space-y-4">
              <div className="flex items-baseline justify-between gap-2">
                <p className="font-mono text-xs text-[var(--t-muted)]">Karakter İlişkileri</p>
                <span className="font-mono text-[10px] text-[var(--t-muted)] tabular-nums">
                  Maks %150
                </span>
              </div>
              <ul className="space-y-3.5">
                {relations.individualCards.map(({ member, score, statusLabel }) => {
                  const isLow = score < 40;
                  const isOverHundred = score > 100;
                  const barPct = Math.min(100, Math.round((score / 150) * 100));
                  return (
                    <li key={member.id} className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2.5">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <img
                            src={member.portraitUrl}
                            alt={member.name}
                            referrerPolicy="no-referrer"
                            className="h-7 w-7 object-cover object-top border border-[var(--t-border-strong)] shrink-0"
                          />
                          <span className="text-xs font-medium text-[var(--t-text)] truncate">
                            {member.name.split(' ')[0]}
                          </span>
                        </div>
                        <span
                          className={`font-mono text-[11px] tabular-nums shrink-0 ${
                            isLow
                              ? 'text-[var(--t-warning)]'
                              : isOverHundred
                                ? 'text-[var(--t-highlight)] font-semibold'
                                : 'text-[var(--t-text-soft)]'
                          }`}
                        >
                          %{score} · {statusLabel}
                        </span>
                      </div>
                      <div className="relative h-1.5 w-full bg-[var(--t-border)] overflow-hidden">
                        <div
                          className={`h-full transition-all duration-300 ${
                            isLow ? 'bg-[var(--t-accent)]' : 'bg-[var(--t-highlight)]'
                          }`}
                          style={{ width: `${barPct}%` }}
                        />
                        <span
                          aria-hidden="true"
                          title="%100 sınırı"
                          className="absolute top-0 bottom-0 left-[66.67%] w-px bg-[var(--t-bg)]/80"
                        />
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>

            {activeSidebarThoughts && (
              <div className="border-t border-[var(--t-border)] pt-6 space-y-3.5">
                <div className="flex items-baseline justify-between gap-2">
                  <p className="font-mono text-xs text-[var(--t-muted)]">Çete İçi Düşünceler</p>
                  <button
                    type="button"
                    onClick={onOpenThoughts}
                    className="font-mono text-[11px] text-[var(--t-highlight)] hover:underline underline-offset-4 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    Tümünü Aç (4×3)
                  </button>
                </div>

                <div
                  role="tablist"
                  aria-label="Düşüncesi gösterilen karakter"
                  className="grid grid-cols-4 gap-1 bg-[var(--t-bg)] p-1 border border-[var(--t-border)]"
                >
                  {thoughtProfiles.map((profile) => {
                    const isSelected = profile.member.id === activeSidebarThoughts.member.id;
                    return (
                      <button
                        key={profile.member.id}
                        type="button"
                        role="tab"
                        aria-selected={isSelected}
                        onClick={() => setSidebarSpeakerId(profile.member.id)}
                        className={`py-1 px-1.5 font-mono text-[11px] transition-colors truncate cursor-pointer ${
                          isSelected
                            ? 'bg-[var(--t-accent)] text-[var(--t-accent-text)]'
                            : 'text-[var(--t-text-soft)] hover:text-[var(--t-text)] hover:bg-[var(--t-surface-hover)]'
                        }`}
                      >
                        {profile.member.id === 'arthur'
                          ? 'Sen'
                          : profile.member.name.split(' ')[0]}
                      </button>
                    );
                  })}
                </div>

                <div className="divide-y divide-[var(--t-border)] border-y border-[var(--t-border)]">
                  {activeSidebarThoughts.thoughts.map((item) => {
                    const target = getMemberById(item.targetId);
                    const isLow = item.score < 40;
                    const isOverHundred = item.score > 100;
                    return (
                      <div key={item.targetId} className="py-2.5 space-y-1">
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="text-xs font-medium text-[var(--t-text)]">
                            → {target.name.split(' ')[0]}
                            {item.targetIsPlayer ? ' (Sana)' : ''}
                          </span>
                          <span
                            className={`font-mono text-[10px] tabular-nums shrink-0 ${
                              isLow
                                ? 'text-[var(--t-warning)]'
                                : isOverHundred
                                  ? 'text-[var(--t-highlight)] font-semibold'
                                  : 'text-[var(--t-muted)]'
                            }`}
                          >
                            %{item.score}
                          </span>
                        </div>
                        <p className="text-xs leading-relaxed text-[var(--t-text-soft)]">
                          “{item.thought}”
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="border-t border-[var(--t-border)] pt-6">
              <p className="font-mono text-xs text-[var(--t-muted)]">
                Son Günlük Kayıtları ({journalEntries.length})
              </p>
              <ul className="mt-3 space-y-3">
                {journalEntries.slice(-3).reverse().map((entry) => (
                  <li key={entry.id} className="border-b border-[var(--t-border)] pb-3 last:border-b-0">
                    <p className="text-xs font-medium text-[var(--t-text)]">{entry.title}</p>
                    <p className="mt-1 text-xs leading-relaxed text-[var(--t-text-soft)] line-clamp-3">
                      {entry.body}
                    </p>
                  </li>
                ))}
              </ul>
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
}
