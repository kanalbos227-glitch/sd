import { useEffect, useMemo, useState } from 'react';
import { AtmospherePanel } from './components/AtmospherePanel';
import { BlackwaterSection } from './components/BlackwaterSection';
import { CampExtrasSection } from './components/CampExtrasSection';
import { GangRosterSection } from './components/GangRosterSection';
import { GangThoughtsDrawer } from './components/GangThoughtsDrawer';
import { HeroSection } from './components/HeroSection';
import { JournalModal } from './components/JournalModal';
import { RoleAssignmentSection } from './components/RoleAssignmentSection';
import { StorySection } from './components/StorySection';
import { TopBar } from './components/TopBar';
import {
  GANG_MEMBERS,
  createDefaultState,
  getApproachById,
  getMemberById,
  getRoleById,
} from './data/campData';
import { CUSTOM_CHOICE_ID, STORY_SCENES } from './data/storyScenes';
import {
  buildRelationsPromptSummary,
  computeCampRelations,
  computeGangThoughts,
} from './utils/relations';
import {
  BlackwaterApproachId,
  CampRoleId,
  CustomChoiceResponse,
  MemberId,
  PersistedCampState,
  RequestedPacing,
  StoryScene,
  SupplyLevels,
} from './types/story';
import { computeStoryTimeline } from './utils/storyTimeline';

const STORAGE_KEY = 'vdl-1882-camp-state-v4';

function ensureMicahPath(scene: StoryScene, chapterNumber: number): StoryScene {
  if (chapterNumber < 7) return scene;
  const hasMicah = scene.choices.some((c) => c.pathLabel === "Micah'ın Yolu");
  if (hasMicah) return scene;

  const micahChoice = {
    id: `${scene.id}-micah-auto`,
    pathLabel: "Micah'ın Yolu" as const,
    label: '“Fazla beklemenin faydası yok; şimdi hızlıca bastırıp işi bitirelim.”',
    sublabel: 'Hızlı ve sert hamle · Hazırlık +11, Gizlilik -6',
    outcomeProse:
      'Micah’ın gözlerinde karanlık bir kıvılcım parladı ve elini kemerindeki altıpatlara götürdü. “Sonunda korkmadan konuşan biri çıktı,” diye fısıldadı. Gerilim yükselirken geri dönüşün her an daha zorlaşacağını hissettim.',
    journalLine:
      'Micah’ın yolunu seçip beklemek yerine hızlı ve sert bir hamleden yana tavır aldım.',
    moraleDelta: -2,
    stealthDelta: -6,
    readinessDelta: 11,
    trustTarget: 'micah' as const,
    trustDelta: 2,
  };

  const instinctIdx = scene.choices.findIndex((c) => c.pathLabel === 'Kendi İçgüdün');
  const nextChoices = [...scene.choices];
  if (instinctIdx >= 0) {
    nextChoices.splice(instinctIdx, 0, micahChoice);
  } else {
    nextChoices.push(micahChoice);
  }
  return { ...scene, choices: nextChoices };
}

function loadInitialState(): PersistedCampState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultState();
    const parsed = JSON.parse(raw) as Partial<PersistedCampState>;
    const defaults = createDefaultState();
    return {
      assignments: parsed.assignments
        ? { ...defaults.assignments, ...parsed.assignments }
        : defaults.assignments,
      choicesByScene: parsed.choicesByScene ?? defaults.choicesByScene,
      customChoicesByScene: parsed.customChoicesByScene ?? defaults.customChoicesByScene,
      customResponsesByScene:
        parsed.customResponsesByScene ?? defaults.customResponsesByScene,
      generatedScenes: Array.isArray(parsed.generatedScenes)
        ? parsed.generatedScenes.map((scene, idx) =>
            ensureMicahPath(scene, STORY_SCENES.length + idx + 1)
          )
        : defaults.generatedScenes,
      journalEntries:
        Array.isArray(parsed.journalEntries) && parsed.journalEntries.length > 0
          ? parsed.journalEntries
          : defaults.journalEntries,
      selectedApproachId: parsed.selectedApproachId ?? defaults.selectedApproachId,
      charterLocked: Boolean(parsed.charterLocked),
      strongboxBalance:
        typeof parsed.strongboxBalance === 'number'
          ? parsed.strongboxBalance
          : defaults.strongboxBalance,
      supplyLevels: parsed.supplyLevels
        ? { ...defaults.supplyLevels!, ...parsed.supplyLevels }
        : defaults.supplyLevels,
      scoutedLocationIds: Array.isArray(parsed.scoutedLocationIds)
        ? parsed.scoutedLocationIds
        : defaults.scoutedLocationIds,
    };
  } catch {
    return createDefaultState();
  }
}

export default function App() {
  const [state, setState] = useState<PersistedCampState>(loadInitialState);
  const [journalOpen, setJournalOpen] = useState(false);
  const [thoughtsOpen, setThoughtsOpen] = useState(false);
  const [isResponding, setIsResponding] = useState(false);
  const [respondError, setRespondError] = useState<string | null>(null);
  const [isGeneratingNext, setIsGeneratingNext] = useState(false);
  const [continueError, setContinueError] = useState<string | null>(null);
  const [requestedPacing, setRequestedPacing] = useState<RequestedPacing>('auto');
  const [rewritingSceneId, setRewritingSceneId] = useState<string | null>(null);
  const [rewriteError, setRewriteError] = useState<string | null>(null);

  const allScenes = useMemo(() => {
    const rawScenes = [...STORY_SCENES, ...state.generatedScenes];
    const timelineDates = computeStoryTimeline(rawScenes);
    return rawScenes.map((scene, idx) => ({
      ...scene,
      dateLabel: timelineDates[idx] || scene.dateLabel || '14 Ekim 1882 · 1. Gün',
    }));
  }, [state.generatedScenes]);

  const thoughtProfiles = useMemo(
    () =>
      computeGangThoughts(
        state.assignments,
        allScenes,
        state.choicesByScene,
        state.customResponsesByScene
      ),
    [
      state.assignments,
      allScenes,
      state.choicesByScene,
      state.customResponsesByScene,
    ]
  );

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore storage quota errors gracefully
    }
  }, [state]);

  const campStats = useMemo(() => {
    let morale = 42;
    let stealth = 40;
    let readiness = 22;

    for (const member of GANG_MEMBERS) {
      const assignedRoleId = state.assignments[member.id].roleId;
      const role = getRoleById(assignedRoleId);
      morale += Math.round(role.moraleDelta * 0.45);
      stealth += Math.round(role.stealthDelta * 0.45);
      readiness += Math.round(role.readinessDelta * 0.4);

      if (member.cautionRoleIds.includes(assignedRoleId)) {
        morale -= 10;
        stealth -= 8;
        readiness -= 6;
      } else if (member.recommendedRoleIds.includes(assignedRoleId)) {
        morale += 3;
        stealth += 2;
        readiness += 3;
      }
    }

    for (const scene of allScenes) {
      const pickedId = state.choicesByScene[scene.id];
      if (pickedId === CUSTOM_CHOICE_ID) {
        const reply = state.customResponsesByScene[scene.id];
        if (reply) {
          morale += reply.moraleDelta;
          stealth += reply.stealthDelta;
          readiness += reply.readinessDelta;
        } else {
          morale += 2;
          stealth += 2;
          readiness += 2;
        }
        continue;
      }
      const choice = scene.choices.find((c) => c.id === pickedId);
      if (choice) {
        morale += choice.moraleDelta;
        stealth += choice.stealthDelta;
        readiness += choice.readinessDelta;
      }
    }

    const approach = getApproachById(state.selectedApproachId);
    stealth += Math.round(approach.stealthModifier * 0.5);
    readiness += Math.round(approach.readinessModifier * 0.5);

    return {
      morale: Math.max(0, Math.min(100, morale)),
      stealth: Math.max(0, Math.min(100, stealth)),
      readiness: Math.max(0, Math.min(100, readiness)),
    };
  }, [
    allScenes,
    state.assignments,
    state.choicesByScene,
    state.customResponsesByScene,
    state.selectedApproachId,
  ]);

  const completedScenesCount = Object.keys(state.choicesByScene).length;

  function buildRoleSummary(): string {
    return GANG_MEMBERS.map((member) => {
      const a = state.assignments[member.id];
      const role = getRoleById(a.roleId);
      return `${member.name} (${member.age1882}): ${role.title}${a.customNote ? ` — ${a.customNote}` : ''}`;
    }).join('\n');
  }

  function buildRelationsSummary(): string {
    const { pairs } = computeCampRelations(
      state.assignments,
      allScenes,
      state.choicesByScene,
      state.customResponsesByScene
    );
    return buildRelationsPromptSummary(pairs);
  }

  function handleSelectChoice(sceneId: string, choiceId: string) {
    const scene = allScenes.find((s) => s.id === sceneId);
    const choice = scene?.choices.find((c) => c.id === choiceId);
    if (!scene || !choice) return;

    setRespondError(null);
    setState((prev) => {
      const filtered = prev.journalEntries.filter((entry) => entry.sceneId !== sceneId);
      return {
        ...prev,
        choicesByScene: {
          ...prev.choicesByScene,
          [sceneId]: choiceId,
        },
        journalEntries: [
          ...filtered,
          {
            id: `scene-${sceneId}`,
            dateLabel: scene.dateLabel || '14 Ekim 1882 · 1. Gün',
            title: `${scene.title} (${choice.pathLabel})`,
            body: choice.journalLine,
            source: 'scene',
            sceneId,
          },
        ],
      };
    });
  }

  async function handleSaveCustomChoice(sceneId: string, text: string) {
    if (isResponding) return;
    const scene = allScenes.find((s) => s.id === sceneId);
    if (!scene) return;

    setRespondError(null);
    setIsResponding(true);

    try {
      const featured = getMemberById(scene.featuredMemberId);
      const sceneContext = [
        ...scene.openingParagraphs,
        ...scene.dialogue.map((d) => `${d.speaker}: ${d.line}`),
        `Soru: ${scene.promptQuestion}`,
      ].join('\n');

      const recentHistory = state.journalEntries
        .slice(-5)
        .map((e) => `- ${e.title}: ${e.body}`)
        .join('\n');

      const res = await fetch('/api/story/respond', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userText: text,
          sceneTitle: scene.title,
          sceneContext,
          featuredSpeaker: `${featured.name} (${featured.age1882})`,
          roleSummary: buildRoleSummary(),
          relationsSummary: buildRelationsSummary(),
          recentHistory,
          scenePacing: scene.pacing,
        }),
      });

      const data = (await res.json()) as CustomChoiceResponse & { error?: string };
      if (!res.ok) {
        throw new Error(data.error || 'Cevap alınamadı.');
      }

      setState((prev) => {
        const filtered = prev.journalEntries.filter((entry) => entry.sceneId !== sceneId);
        return {
          ...prev,
          choicesByScene: {
            ...prev.choicesByScene,
            [sceneId]: CUSTOM_CHOICE_ID,
          },
          customChoicesByScene: {
            ...prev.customChoicesByScene,
            [sceneId]: text,
          },
          customResponsesByScene: {
            ...prev.customResponsesByScene,
            [sceneId]: data,
          },
          journalEntries: [
            ...filtered,
            {
              id: `scene-${sceneId}`,
              dateLabel: scene.dateLabel || '14 Ekim 1882 · 1. Gün',
              title: `${scene.title} (Kendi Seçimin)`,
              body: `Arthur: “${text}” — ${data.speaker}: ${data.replyLine} ${data.journalLine}`,
              source: 'custom',
              sceneId,
            },
          ],
        };
      });
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Cevap alınırken bir hata oluştu.';
      setRespondError(msg);
    } finally {
      setIsResponding(false);
    }
  }

  async function handleContinueStory(): Promise<number | null> {
    if (isGeneratingNext) return null;
    setContinueError(null);
    setIsGeneratingNext(true);

    try {
      const nextChapterNumber = allScenes.length + 1;
      const lastScene = allScenes[allScenes.length - 1];
      const approach = getApproachById(state.selectedApproachId);
      const lastPickedId = lastScene ? state.choicesByScene[lastScene.id] : undefined;
      let lastChoiceOutcome = '';
      if (lastScene && lastPickedId) {
        if (lastPickedId === CUSTOM_CHOICE_ID) {
          const customText = state.customChoicesByScene[lastScene.id] ?? '';
          const customResp = state.customResponsesByScene[lastScene.id];
          lastChoiceOutcome = customResp
            ? `Arthur “${customText}” dedi. ${customResp.speaker}: ${customResp.replyLine} ${customResp.outcomeProse}`
            : `Arthur “${customText}” dedi.`;
        } else {
          const match = lastScene.choices.find((c) => c.id === lastPickedId);
          if (match) {
            lastChoiceOutcome = `Seçilen yol (${match.pathLabel}): ${match.label} -> ${match.outcomeProse}`;
          }
        }
      }

      const lastParagraphs = lastScene
        ? lastScene.openingParagraphs.length > 4
          ? [
              ...lastScene.openingParagraphs.slice(0, 1),
              '...',
              ...lastScene.openingParagraphs.slice(-2),
            ].join(' ')
          : lastScene.openingParagraphs.join(' ')
        : '';

      const lastSceneSummary = lastScene
        ? [
            `${lastScene.chapterNumber}: ${lastScene.title}${lastScene.pacingLabel ? ` (${lastScene.pacingLabel})` : ''}`,
            lastParagraphs,
            lastChoiceOutcome,
          ]
            .filter(Boolean)
            .join('\n')
        : '';

      const journalSummary = state.journalEntries
        .slice(-5)
        .map((e) => `[${e.dateLabel}] ${e.title}: ${e.body}`)
        .join('\n');

      const res = await fetch('/api/story/continue', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nextChapterNumber,
          requestedPacing,
          roleSummary: buildRoleSummary(),
          relationsSummary: buildRelationsSummary(),
          selectedApproach: `${approach.title} (${approach.riskLabel}) — ${approach.description}`,
          journalSummary,
          lastSceneSummary,
          statsSummary: `Moral ${campStats.morale}/100, Gizlilik ${campStats.stealth}/100, Blackwater Hazırlığı ${campStats.readiness}/100`,
        }),
      });

      const data = (await res.json()) as StoryScene & { error?: string };
      if (!res.ok) {
        throw new Error(data.error || 'Yeni bölüm oluşturulamadı.');
      }

      const nextIndex = allScenes.length;
      const normalizedScene = ensureMicahPath(data, nextIndex + 1);
      setState((prev) => ({
        ...prev,
        generatedScenes: [...prev.generatedScenes, normalizedScene],
      }));
      return nextIndex;
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Yeni bölüm oluşturulurken bir hata oluştu.';
      setContinueError(msg);
      return null;
    } finally {
      setIsGeneratingNext(false);
    }
  }

  async function handleRewriteScene(sceneId: string, pacing: RequestedPacing): Promise<boolean> {
    if (rewritingSceneId || isGeneratingNext) return false;
    const sceneIndex = allScenes.findIndex((s) => s.id === sceneId);
    const genIndex = sceneIndex - STORY_SCENES.length;
    if (sceneIndex < STORY_SCENES.length || genIndex < 0) return false;

    const targetScene = allScenes[sceneIndex];
    const prevScene = allScenes[sceneIndex - 1];
    const chapterNumber = sceneIndex + 1;

    setRewriteError(null);
    setRewritingSceneId(sceneId);

    try {
      const approach = getApproachById(state.selectedApproachId);
      const prevPickedId = prevScene ? state.choicesByScene[prevScene.id] : undefined;
      let prevChoiceOutcome = '';
      if (prevScene && prevPickedId) {
        if (prevPickedId === CUSTOM_CHOICE_ID) {
          const customText = state.customChoicesByScene[prevScene.id] ?? '';
          const customResp = state.customResponsesByScene[prevScene.id];
          prevChoiceOutcome = customResp
            ? `Arthur “${customText}” dedi. ${customResp.speaker}: ${customResp.replyLine} ${customResp.outcomeProse}`
            : `Arthur “${customText}” dedi.`;
        } else {
          const match = prevScene.choices.find((c) => c.id === prevPickedId);
          if (match) {
            prevChoiceOutcome = `Seçilen yol (${match.pathLabel}): ${match.label} -> ${match.outcomeProse}`;
          }
        }
      }

      const prevParagraphs = prevScene
        ? prevScene.openingParagraphs.length > 4
          ? [
              ...prevScene.openingParagraphs.slice(0, 1),
              '...',
              ...prevScene.openingParagraphs.slice(-2),
            ].join(' ')
          : prevScene.openingParagraphs.join(' ')
        : '';

      const lastSceneSummary = prevScene
        ? [
            `${prevScene.chapterNumber}: ${prevScene.title}${prevScene.pacingLabel ? ` (${prevScene.pacingLabel})` : ''}`,
            prevParagraphs,
            prevChoiceOutcome,
          ]
            .filter(Boolean)
            .join('\n')
        : '';

      const rewriteContext = [
        `Başlık: ${targetScene.title}`,
        `Zaman ve mekân: ${targetScene.timeOfDay} · ${targetScene.location}`,
        `Mevcut olay akışı:\n${targetScene.openingParagraphs.slice(0, 5).join('\n')}`,
        targetScene.dialogue.length > 0
          ? `Önceki konuşmalardan kesit:\n${targetScene.dialogue
              .slice(0, 6)
              .map((d) => `${d.speaker}: ${d.line}`)
              .join('\n')}`
          : '',
      ]
        .filter(Boolean)
        .join('\n\n')
        .slice(0, 2100);

      const priorSceneIds = new Set(allScenes.slice(0, sceneIndex).map((s) => s.id));
      const journalSummary = state.journalEntries
        .filter((e) => !e.sceneId || priorSceneIds.has(e.sceneId))
        .slice(-5)
        .map((e) => `[${e.dateLabel}] ${e.title}: ${e.body}`)
        .join('\n');

      const res = await fetch('/api/story/continue', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nextChapterNumber: chapterNumber,
          requestedPacing: pacing,
          rewriteContext,
          roleSummary: buildRoleSummary(),
          relationsSummary: buildRelationsSummary(),
          selectedApproach: `${approach.title} (${approach.riskLabel}) — ${approach.description}`,
          journalSummary,
          lastSceneSummary,
          statsSummary: `Moral ${campStats.morale}/100, Gizlilik ${campStats.stealth}/100, Blackwater Hazırlığı ${campStats.readiness}/100`,
        }),
      });

      const data = (await res.json()) as StoryScene & { error?: string };
      if (!res.ok) {
        throw new Error(data.error || 'Bölüm yeniden yazılamadı.');
      }

      const normalizedScene = ensureMicahPath(data, chapterNumber);
      setState((prev) => {
        const nextGenerated = [...prev.generatedScenes];
        const targetPos = nextGenerated.findIndex((s) => s.id === sceneId);
        if (targetPos < 0) return prev;
        nextGenerated[targetPos] = normalizedScene;

        const nextChoices = { ...prev.choicesByScene };
        delete nextChoices[sceneId];
        const nextCustomChoices = { ...prev.customChoicesByScene };
        delete nextCustomChoices[sceneId];
        const nextCustomResponses = { ...prev.customResponsesByScene };
        delete nextCustomResponses[sceneId];

        return {
          ...prev,
          generatedScenes: nextGenerated,
          choicesByScene: nextChoices,
          customChoicesByScene: nextCustomChoices,
          customResponsesByScene: nextCustomResponses,
          journalEntries: prev.journalEntries.filter((e) => e.sceneId !== sceneId),
        };
      });
      return true;
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Bölüm yeniden yazılırken bir hata oluştu.';
      setRewriteError(msg);
      return false;
    } finally {
      setRewritingSceneId(null);
    }
  }

  function handleChangeRole(memberId: MemberId, roleId: CampRoleId) {
    setState((prev) => ({
      ...prev,
      assignments: {
        ...prev.assignments,
        [memberId]: {
          ...prev.assignments[memberId],
          roleId,
        },
      },
    }));
  }

  function handleChangeNote(memberId: MemberId, customNote: string) {
    setState((prev) => ({
      ...prev,
      assignments: {
        ...prev.assignments,
        [memberId]: {
          ...prev.assignments[memberId],
          customNote,
        },
      },
    }));
  }

  function handleApplyRecommended() {
    const nextAssignments = {} as PersistedCampState['assignments'];
    for (const member of GANG_MEMBERS) {
      nextAssignments[member.id] = {
        roleId: member.defaultRoleId,
        customNote: member.defaultDutyNote,
      };
    }
    setState((prev) => ({
      ...prev,
      assignments: nextAssignments,
    }));
  }

  function handleToggleLock() {
    setState((prev) => ({
      ...prev,
      charterLocked: !prev.charterLocked,
    }));
  }

  function handleSelectApproach(id: BlackwaterApproachId) {
    setState((prev) => ({
      ...prev,
      selectedApproachId: id,
    }));
  }

  function handleBuySupply(key: keyof SupplyLevels, cost: number, amount: number) {
    setState((prev) => {
      const currentBalance = prev.strongboxBalance ?? 142;
      const currentSupplies: SupplyLevels = prev.supplyLevels ?? {
        food: 68,
        ammo: 54,
        medicine: 45,
        horseCare: 72,
      };
      if (currentBalance < cost || currentSupplies[key] >= 100) return prev;
      return {
        ...prev,
        strongboxBalance: currentBalance - cost,
        supplyLevels: {
          ...currentSupplies,
          [key]: Math.min(100, currentSupplies[key] + amount),
        },
      };
    });
  }

  function handleDonateStrongbox(amount: number) {
    setState((prev) => ({
      ...prev,
      strongboxBalance: (prev.strongboxBalance ?? 142) + amount,
    }));
  }

  function handleToggleScouted(locationId: string) {
    setState((prev) => {
      const list = prev.scoutedLocationIds ?? ['loc-camp-ridge'];
      const exists = list.includes(locationId);
      return {
        ...prev,
        scoutedLocationIds: exists
          ? list.filter((id) => id !== locationId)
          : [...list, locationId],
      };
    });
  }

  function handleAddJournalNote(title: string, body: string) {
    const nextDate = new Date().toLocaleDateString('tr-TR', {
      day: '2-digit',
      month: 'long',
    });
    setState((prev) => ({
      ...prev,
      journalEntries: [
        ...prev.journalEntries,
        {
          id: `custom-${Date.now()}`,
          dateLabel: `${nextDate} · 1882 Notu`,
          title,
          body,
          source: 'custom',
        },
      ],
    }));
  }

  function handleResetAll() {
    const fresh = createDefaultState();
    setState(fresh);
    setRespondError(null);
    setContinueError(null);
    setRewriteError(null);
    setJournalOpen(false);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
  }

  return (
    <div className="min-h-screen bg-[var(--t-bg)] text-[var(--t-text)] flex flex-col">
      <TopBar onOpenJournal={() => setJournalOpen(true)} />
      <AtmospherePanel
        rightToolbarExtra={
          <button
            type="button"
            onClick={() => setThoughtsOpen(true)}
            aria-label="Çetedeki herkesin birbirine ve sana karşı düşüncelerini aç"
            className="inline-flex items-center gap-2 border border-[var(--t-border-strong)] bg-[var(--t-surface)]/95 backdrop-blur-md px-3.5 py-2 text-xs font-mono text-[var(--t-text)] hover:border-[var(--t-highlight)] transition-colors cursor-pointer shadow-lg whitespace-nowrap shrink-0"
          >
            <span>Çete Düşünceleri</span>
          </button>
        }
      />

      <main className="flex-1">
        <HeroSection
          completedScenesCount={completedScenesCount}
          totalScenesCount={allScenes.length}
          charterLocked={state.charterLocked}
        />

        <StorySection
          scenes={allScenes}
          assignments={state.assignments}
          choicesByScene={state.choicesByScene}
          customChoicesByScene={state.customChoicesByScene}
          customResponsesByScene={state.customResponsesByScene}
          onSelectChoice={handleSelectChoice}
          onSaveCustomChoice={handleSaveCustomChoice}
          onContinueStory={handleContinueStory}
          onRewriteScene={handleRewriteScene}
          isResponding={isResponding}
          respondError={respondError}
          isGeneratingNext={isGeneratingNext}
          continueError={continueError}
          rewritingSceneId={rewritingSceneId}
          rewriteError={rewriteError}
          requestedPacing={requestedPacing}
          onChangeRequestedPacing={setRequestedPacing}
          campStats={campStats}
          journalEntries={state.journalEntries}
          thoughtProfiles={thoughtProfiles}
          onOpenThoughts={() => setThoughtsOpen(true)}
        />

        <GangRosterSection
          assignments={state.assignments}
          thoughtProfiles={thoughtProfiles}
          onOpenThoughts={() => setThoughtsOpen(true)}
        />

        <RoleAssignmentSection
          assignments={state.assignments}
          charterLocked={state.charterLocked}
          onChangeRole={handleChangeRole}
          onChangeNote={handleChangeNote}
          onApplyRecommended={handleApplyRecommended}
          onToggleLock={handleToggleLock}
        />

        <CampExtrasSection
          strongboxBalance={state.strongboxBalance ?? 142}
          supplyLevels={
            state.supplyLevels ?? {
              food: 68,
              ammo: 54,
              medicine: 45,
              horseCare: 72,
            }
          }
          scoutedLocationIds={state.scoutedLocationIds ?? ['loc-camp-ridge']}
          assignments={state.assignments}
          scenes={allScenes}
          choicesByScene={state.choicesByScene}
          customResponsesByScene={state.customResponsesByScene}
          onBuySupply={handleBuySupply}
          onDonateStrongbox={handleDonateStrongbox}
          onToggleScouted={handleToggleScouted}
          thoughtProfiles={thoughtProfiles}
        />

        <BlackwaterSection
          selectedApproachId={state.selectedApproachId}
          onSelectApproach={handleSelectApproach}
          assignments={state.assignments}
          onAddJournalNote={handleAddJournalNote}
        />
      </main>

      <footer className="border-t border-[var(--t-border)] bg-[var(--t-bg)] py-8">
        <div className="mx-auto max-w-6xl px-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[var(--t-muted)]">
          <p className="font-mono">
            Van der Linde Çetesi, 1882 · Arthur Morgan’ın Kurgu Kamp Günlüğü
          </p>
          <button
            type="button"
            onClick={() => setJournalOpen(true)}
            className="text-[var(--t-text-soft)] hover:text-[var(--t-text)] underline underline-offset-4 cursor-pointer whitespace-nowrap shrink-0"
          >
            Tüm Günlüğü İncele ve İndir
          </button>
        </div>
      </footer>

      <JournalModal
        open={journalOpen}
        onClose={() => setJournalOpen(false)}
        assignments={state.assignments}
        journalEntries={state.journalEntries}
        selectedApproachId={state.selectedApproachId}
        onResetAll={handleResetAll}
      />

      <GangThoughtsDrawer
        open={thoughtsOpen}
        onClose={() => setThoughtsOpen(false)}
        profiles={thoughtProfiles}
      />
    </div>
  );
}
