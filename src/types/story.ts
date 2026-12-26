export type MemberId = 'arthur' | 'dutch' | 'hosea' | 'micah';

export type CampRoleId =
  | 'leader'
  | 'strategist'
  | 'enforcer'
  | 'scout'
  | 'quartermaster'
  | 'diplomat'
  | 'gunslinger';

export interface MemberPastEvent {
  dateLabel: string;
  title: string;
  detail: string;
}

export interface GangMember {
  id: MemberId;
  name: string;
  nickname: string;
  birthYear: number;
  age1899: number;
  age1882: number;
  joinDateLabel: string;
  joinAgeLabel: string;
  joinSummary: string;
  joinStory: string;
  pastEvents: MemberPastEvent[];
  portraitUrl: string;
  portraitCropClass?: string;
  archetype: string;
  summary: string;
  arthurNote: string;
  campfireQuote: string;
  traits: string[];
  recommendedRoleIds: CampRoleId[];
  cautionRoleIds: CampRoleId[];
  defaultRoleId: CampRoleId;
  defaultDutyNote: string;
  relationships: {
    targetName: string;
    dynamic: string;
  }[];
}

export interface CampRole {
  id: CampRoleId;
  title: string;
  shortDesc: string;
  campDuty: string;
  blackwaterImpact: string;
  moraleDelta: number;
  stealthDelta: number;
  readinessDelta: number;
  riskLevel: 'Düşük' | 'Orta' | 'Yüksek';
}

export interface RoleAssignment {
  roleId: CampRoleId;
  customNote: string;
}

export type StoryPathLabel =
  | "Hosea'nın Yolu"
  | "Dutch'ın Yolu"
  | "Micah'ın Yolu"
  | 'Kendi İçgüdün';

export interface StoryChoice {
  id: string;
  pathLabel: StoryPathLabel;
  label: string;
  sublabel: string;
  outcomeProse: string;
  journalLine: string;
  moraleDelta: number;
  stealthDelta: number;
  readinessDelta: number;
  trustTarget?: MemberId;
  trustDelta?: number;
}

export type StoryPacing = 'brief' | 'balanced' | 'tense' | 'action';

export type RequestedPacing = 'auto' | StoryPacing;

export type StoryBeat =
  | { type: 'narration'; text: string }
  | { type: 'dialogue'; speaker: string; line: string };

export interface StoryScene {
  id: string;
  chapterNumber: string;
  dateLabel?: string;
  title: string;
  timeOfDay: string;
  location: string;
  featuredMemberId: MemberId;
  pacing?: StoryPacing;
  pacingLabel?: string;
  imageUrl?: string;
  imageAlt?: string;
  storyBeats?: StoryBeat[];
  openingParagraphs: string[];
  dialogue: {
    speaker: string;
    line: string;
  }[];
  promptQuestion: string;
  choices: StoryChoice[];
}

export interface JournalEntry {
  id: string;
  dateLabel: string;
  title: string;
  body: string;
  source: 'scene' | 'custom';
  sceneId?: string;
}

export type BlackwaterApproachId = 'rest_observe' | 'ferry_recon' | 'merchant_ledger' | 'stagecoach_diversion';

export interface BlackwaterApproach {
  id: BlackwaterApproachId;
  title: string;
  phaseLabel: string;
  description: string;
  riskLabel: 'Düşük Risk' | 'Orta Risk' | 'Yüksek Risk';
  estimatedWindow: string;
  requiredRoles: CampRoleId[];
  stealthModifier: number;
  readinessModifier: number;
}

export interface CustomChoiceResponse {
  speaker: string;
  replyLine: string;
  outcomeProse: string;
  journalLine: string;
  moraleDelta: number;
  stealthDelta: number;
  readinessDelta: number;
}

export interface SupplyLevels {
  food: number;
  ammo: number;
  medicine: number;
  horseCare: number;
}

export interface PersistedCampState {
  assignments: Record<MemberId, RoleAssignment>;
  choicesByScene: Record<string, string>;
  customChoicesByScene: Record<string, string>;
  customResponsesByScene: Record<string, CustomChoiceResponse>;
  generatedScenes: StoryScene[];
  journalEntries: JournalEntry[];
  selectedApproachId: BlackwaterApproachId;
  charterLocked: boolean;
  strongboxBalance?: number;
  supplyLevels?: SupplyLevels;
  scoutedLocationIds?: string[];
}
