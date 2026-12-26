import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;
const MODEL_CANDIDATES = [
  'gemini-3.5-flash-lite',
  'gemini-4-hydrogen',
  'gemini-helium',
] as const;

const modelCooldownUntil = new Map<string, number>();

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

const audioAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

const TTS_MODEL_CANDIDATES = [
  'gemini-3.8-flash-tts',
  'gemini-3.8-flash-lite-tts',
] as const;

type VoiceRoleKey = 'arthur_narrator' | 'dutch' | 'hosea' | 'micah' | 'outsider';

interface AcousticVoiceProfile {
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

interface CharacterVoiceProfile {
  voice: 'Puck' | 'Charon' | 'Fenrir';
  style: string;
  playbackRate: number;
  acousticProfile: AcousticVoiceProfile;
}

const CHARACTER_VOICE_PROFILES: Record<VoiceRoleKey, CharacterVoiceProfile> = {
  arthur_narrator: {
    voice: 'Puck',
    style:
      '19 yaşında genç ama olgun, kararlı, içten ve tok göğüs rezonanslı erkek kovboy sesi (genç Arthur Morgan); Türkçe Vahşi Batı günlüğü ve diyalogları gibi samimi, ölçülü, hafif yorgun ama güven veren doğal tonlama.',
    playbackRate: 0.98,
    acousticProfile: {
      detuneCents: -65,
      lowCutHz: 55,
      chestFreqHz: 125,
      chestGainDb: 4.2,
      midFreqHz: 1450,
      midGainDb: 1.4,
      presenceFreqHz: 2400,
      presenceGainDb: 0.6,
      highShelfFreqHz: 4800,
      highShelfGainDb: -2.0,
      gravelDrive: 0.06,
      roomMix: 0.14,
      outputGain: 1.08,
    },
  },
  dutch: {
    voice: 'Charon',
    style:
      '27 yaşında gür, karizmatik, teatral ve kendinden emin erkek çete lideri sesi (Dutch van der Linde); kamp ateşinin başında nutuk atar gibi etkileyici, sıcak, vurgulu ve güçlü Türkçe hitabet.',
    playbackRate: 1.0,
    acousticProfile: {
      detuneCents: -30,
      lowCutHz: 50,
      chestFreqHz: 155,
      chestGainDb: 3.8,
      midFreqHz: 920,
      midGainDb: 1.8,
      presenceFreqHz: 2350,
      presenceGainDb: 2.8,
      highShelfFreqHz: 5200,
      highShelfGainDb: -0.5,
      gravelDrive: 0.03,
      roomMix: 0.22,
      outputGain: 1.12,
    },
  },
  hosea: {
    voice: 'Charon',
    style:
      '40-50 yaşlarında yaş almış, bilge, sabırlı ve hafif pürüzlü deneyimli erkek akıl hocası sesi (Hosea Matthews); yumuşak ama derin düşünceli, ölçülü, acele etmeyen bilge Türkçe tonlama.',
    playbackRate: 0.95,
    acousticProfile: {
      detuneCents: -110,
      lowCutHz: 75,
      chestFreqHz: 210,
      chestGainDb: 2.5,
      midFreqHz: 1150,
      midGainDb: 2.0,
      presenceFreqHz: 2100,
      presenceGainDb: -1.6,
      highShelfFreqHz: 3200,
      highShelfGainDb: -5.2,
      gravelDrive: 0.12,
      roomMix: 0.1,
      outputGain: 1.1,
    },
  },
  micah: {
    voice: 'Fenrir',
    style:
      '22 yaşında hızlı, alaycı, hafif hırıltılı, kuru ve keskin erkek Vahşi Batı tetikçisi sesi (Micah Bell); cümlelerde küstah bir alaycılık, sabırsız ritim, boğazdan gelen keskin ve ısırgan Türkçe vurgular.',
    playbackRate: 1.04,
    acousticProfile: {
      detuneCents: 70,
      lowCutHz: 145,
      chestFreqHz: 260,
      chestGainDb: -2.8,
      midFreqHz: 1650,
      midGainDb: 3.6,
      presenceFreqHz: 2900,
      presenceGainDb: 4.2,
      highShelfFreqHz: 5800,
      highShelfGainDb: 1.5,
      gravelDrive: 0.26,
      roomMix: 0.08,
      outputGain: 1.04,
    },
  },
  outsider: {
    voice: 'Fenrir',
    style:
      'Vahşi Batı kasabasında görevli sert, otoriter ve gergin bir erkek şerif veya haydut sesi; tok, mesafeli ve net Türkçe konuşma.',
    playbackRate: 0.99,
    acousticProfile: {
      detuneCents: -15,
      lowCutHz: 95,
      chestFreqHz: 175,
      chestGainDb: 1.5,
      midFreqHz: 1400,
      midGainDb: 1.5,
      presenceFreqHz: 2400,
      presenceGainDb: 1.5,
      highShelfFreqHz: 4600,
      highShelfGainDb: -1.0,
      gravelDrive: 0.05,
      roomMix: 0.18,
      outputGain: 1.06,
    },
  },
};

function resolveVoiceRole(speakerRaw: string): VoiceRoleKey {
  const s = speakerRaw.toLowerCase();
  if (!s || s.includes('anlat') || s.includes('arthur')) {
    return 'arthur_narrator';
  }
  if (s.includes('dutch')) return 'dutch';
  if (s.includes('hosea')) return 'hosea';
  if (s.includes('micah')) return 'micah';
  return 'outsider';
}

const ttsCache = new Map<
  string,
  {
    audioBase64: string;
    mimeType: string;
    playbackRate: number;
    roleKey: VoiceRoleKey;
    acousticProfile: AcousticVoiceProfile;
  }
>();

const WORLD_SYSTEM_PROMPT = `1882 yılı (RDR2'den 17 yıl önce), Blackwater yakınındaki tepede geçen interaktif Türkçe Vahşi Batı hikayesi yazıyorsun.
Anlatıcı: genç Arthur Morgan (19). Çete TAM 4 kişi (John Marston KESİNLİKLE YOK):
- Arthur (19): gözlemci, sadık, kendi içgüdüsü olan anlatıcı.
- Dutch (27): karizmatik, büyük hayaller kuran lider.
- Hosea (38): soğukkanlı, kurnaz, temkinli stratejist.
- Micah (22): atılgan, hızlı, ateş gücü yüksek tetikçi. Arthur (19) ile aralarında SADECE 3 yaş vardır; Micah ASLA Arthur'a büyüklük taslamasın, tepeden konuşmasın, emir vermesin veya "çocuk", "evlat", "çaylak", "ufaklık" gibi yaş küçümseyen hitaplar kullanmasın; iki denk silah arkadaşı gibi konuşsunlar.
Kurallar:
- Çete dışındaki herkesi de (düşmanlar, şerif/kanun adamları, muhafızlar, iskele bekçileri, tanıklar) kendi ağzından doğrudan konuştur ("Şerif Yardımcısı", "Haydut Lideri" vb.).
- İlişki puanları 0-150 ölçeğindedir (100 üstü zor kazanılır). İlişki yüksekse (özellikle 80-100 veya 100 üstü ise) o kişi Arthur'a tam denk bir ortak gibi derin saygı, sıcaklık, omuz omuza uyum, ince mizah ve sorgusuz destekle konuşsun; asla ukalalık yapmasın. 101-150 arası bağlarda birbirinin cümlesini tamamlayan, gözü kapalı güvenen olağanüstü bir yoldaşlık göster.
- Döneme uygun doğal, akıcı Türkçe kullan; modern ifade veya yapay zeka dili kullanma.
- moraleDelta, stealthDelta, readinessDelta değerleri -10 ile +15 arası tam sayı olsun.`;

function clampDelta(value: unknown, fallback: number): number {
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(-10, Math.min(15, Math.round(num)));
}

function safeStr(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function parseJsonResponse(raw: string | undefined): Record<string, unknown> {
  const text = (raw ?? '').trim();
  if (!text) {
    throw new Error('Model boş yanıt döndürdü.');
  }
  const cleaned = text
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/, '')
    .trim();
  return JSON.parse(cleaned) as Record<string, unknown>;
}

function extractErrorText(err: unknown): string {
  if (!err) return '';
  if (err instanceof Error) {
    const causeText =
      err.cause instanceof Error
        ? err.cause.message
        : err.cause
          ? String(err.cause)
          : '';
    return `${err.name} ${err.message} ${causeText}`;
  }
  return String(err);
}

function isRateLimitError(err: unknown): boolean {
  const status = (err as { status?: number; statusCode?: number } | null)?.status
    ?? (err as { status?: number; statusCode?: number } | null)?.statusCode;
  if (status === 429) return true;
  return /RESOURCE_EXHAUSTED|too_many_requests|rate limit|quota|\b429\b/i.test(
    extractErrorText(err),
  );
}

function isAuthError(err: unknown): boolean {
  const status = (err as { status?: number; statusCode?: number } | null)?.status
    ?? (err as { status?: number; statusCode?: number } | null)?.statusCode;
  if (status === 401 || status === 403) return true;
  return /API_KEY_INVALID|PERMISSION_DENIED|\b403\b|\b401\b/i.test(extractErrorText(err));
}

function isModelUnavailableError(err: unknown): boolean {
  const status = (err as { status?: number; statusCode?: number } | null)?.status
    ?? (err as { status?: number; statusCode?: number } | null)?.statusCode;
  if (status === 404 || status === 503 || status === 504 || status === 500) return true;
  return /NOT_FOUND|overloaded|UNAVAILABLE|DEADLINE_EXCEEDED|\b404\b|\b503\b/i.test(
    extractErrorText(err),
  );
}

function getCooldownDurationMs(err: unknown): number {
  const text = extractErrorText(err);
  const retryMatch = text.match(
    /retry in\s+(?:(\d+)h)?(?:(\d+)m)?(?:(\d+(?:\.\d+)?)s)?/i,
  );
  if (retryMatch && (retryMatch[1] || retryMatch[2] || retryMatch[3])) {
    const hours = Number(retryMatch[1] ?? 0);
    const mins = Number(retryMatch[2] ?? 0);
    const secs = Number(retryMatch[3] ?? 0);
    const totalMs = (hours * 3600 + mins * 60 + secs) * 1000;
    if (totalMs > 0) {
      return Math.min(totalMs, 24 * 60 * 60 * 1000);
    }
  }
  if (/per day|daily/i.test(text)) {
    return 60 * 60 * 1000;
  }
  return 2 * 60 * 1000;
}

const inflightRequests = new Map<string, Promise<unknown>>();
const respondCache = new Map<string, { payload: Record<string, unknown>; expiresAt: number }>();

async function withInflightDedup<T>(key: string, fn: () => Promise<T>): Promise<T> {
  const existing = inflightRequests.get(key) as Promise<T> | undefined;
  if (existing) {
    return existing;
  }
  const promise = fn().finally(() => {
    inflightRequests.delete(key);
  });
  inflightRequests.set(key, promise);
  return promise;
}

interface StoryInteractionParams {
  system_instruction: string;
  input: string;
  store: false;
  response_format: {
    type: 'text';
    mime_type: 'application/json';
    schema: Record<string, unknown>;
  };
}

async function createStoryInteraction(params: StoryInteractionParams) {
  const now = Date.now();
  const activeModels = MODEL_CANDIDATES.filter(
    (model) => (modelCooldownUntil.get(model) ?? 0) <= now,
  );
  if (activeModels.length === 0) {
    const earliestExpiry = Math.min(
      ...MODEL_CANDIDATES.map((model) => modelCooldownUntil.get(model) ?? now),
    );
    const waitMinutes = Math.max(1, Math.ceil((earliestExpiry - now) / 60000));
    throw new Error(
      `RESOURCE_EXHAUSTED (429): All models are on cooldown. Retry in ${waitMinutes}m.`,
    );
  }

  let lastError: unknown;
  for (const model of activeModels) {
    try {
      const thinkingLevel = model === 'gemini-3.5-flash-lite' ? 'minimal' : 'low';
      const result = await ai.interactions.create({
        model,
        system_instruction: params.system_instruction,
        input: params.input,
        store: params.store,
        generation_config: {
          thinking_level: thinkingLevel,
        },
        response_format: params.response_format,
      });
      if (modelCooldownUntil.has(model)) {
        modelCooldownUntil.delete(model);
      }
      return result;
    } catch (err) {
      lastError = err;
      if (isAuthError(err)) {
        throw err;
      }
      if (isRateLimitError(err)) {
        const cooldownMs = getCooldownDurationMs(err);
        modelCooldownUntil.set(model, Date.now() + cooldownMs);
        console.warn(
          `[gemini] ${model} quota/rate limit reached (429); skipping for ~${Math.ceil(cooldownMs / 60000)}m.`,
        );
        continue;
      }
      if (isModelUnavailableError(err)) {
        console.warn(`[gemini] ${model} temporarily unavailable; trying next candidate.`);
        continue;
      }
      throw err;
    }
  }

  throw lastError ?? new Error('Tüm ücretsiz modellerde istek limiti doldu.');
}

function getApiErrorMessage(err: unknown): { status: number; message: string } {
  if (!process.env.GEMINI_API_KEY) {
    return {
      status: 503,
      message:
        'API anahtarı bulunamadı. Lütfen Ayarlar > Secrets panelinden GEMINI_API_KEY değerini kontrol et.',
    };
  }
  if (isAuthError(err)) {
    return {
      status: 403,
      message:
        'API anahtarı doğrulanamadı. Lütfen Ayarlar > Secrets panelindeki anahtarı kontrol et.',
    };
  }
  if (isRateLimitError(err)) {
    return {
      status: 429,
      message:
        'Ücretsiz planın istek kotası doldu. Bir süre bekleyip tekrar dene veya daha yüksek limit için Settings > Secrets panelinden faturalandırması açık bir API anahtarı seç.',
    };
  }
  return {
    status: 500,
    message: 'Hikaye yanıtı şu anda oluşturulamadı. Lütfen tekrar dene.',
  };
}

type StoryPacing = 'brief' | 'balanced' | 'tense' | 'action';
type RequestedPacing = 'auto' | StoryPacing;

const PACING_LABELS: Record<StoryPacing, string> = {
  brief: 'Kısa Geçiş',
  balanced: 'Dengeli',
  tense: 'Gerilimli',
  action: 'Uzun Aksiyon',
};

const PACING_LIMITS: Record<
  StoryPacing,
  { maxNarrations: number; maxDialogues: number; maxParagraphChars: number; maxOutcomeChars: number }
> = {
  brief: { maxNarrations: 2, maxDialogues: 3, maxParagraphChars: 950, maxOutcomeChars: 950 },
  balanced: { maxNarrations: 4, maxDialogues: 6, maxParagraphChars: 1200, maxOutcomeChars: 1300 },
  tense: { maxNarrations: 7, maxDialogues: 10, maxParagraphChars: 1400, maxOutcomeChars: 1800 },
  action: { maxNarrations: 14, maxDialogues: 24, maxParagraphChars: 1600, maxOutcomeChars: 2800 },
};

function isValidPacing(value: unknown): value is StoryPacing {
  return value === 'brief' || value === 'balanced' || value === 'tense' || value === 'action';
}

function parseRequestedPacing(value: unknown): RequestedPacing {
  return isValidPacing(value) ? value : 'auto';
}

function getPacingInstruction(requested: RequestedPacing): string {
  if (requested === 'brief') {
    return [
      'Tempo zorunluluğu: "brief" (Kısa Geçiş).',
      '- Sahneyi kısa, öz ve vurucu tut; gereksiz uzatma.',
      '- storyBeats dizisinde 1 veya 2 anlatım paragrafı ("type": "narration") ve en fazla 1-2 keskin diyalog ("type": "dialogue") kullan.',
      '- Her seçimin outcomeProse alanı tek kısa ama etkileyici paragraf olsun.',
    ].join('\n');
  }
  if (requested === 'balanced') {
    return [
      'Tempo zorunluluğu: "balanced" (Dengeli).',
      '- Klasik kamp ateşi / planlama / keşif ritmi kullan.',
      '- storyBeats dizisinde 3 veya 4 anlatım paragrafı ("type": "narration") ve 3-6 canlı diyalog ("type": "dialogue") akışa doğal sırayla yerleştir (sahnede yan karakter veya yabancı varsa o da konuşsun).',
      '- Her seçimin outcomeProse alanı 1 doyurucu paragraf olsun.',
    ].join('\n');
  }
  if (requested === 'tense') {
    return [
      'Tempo zorunluluğu: "tense" (Gerilimli).',
      '- Takip edilme, pusu şüphesi, sesler, gölgeler ve gergin yüzleşme hissini adım adım tırmandır.',
      '- storyBeats dizisinde 5 ila 7 anlatım paragrafı ("type": "narration") ile 6 ila 10 kısa, gergin diyalogu ("type": "dialogue") dönüşümlü diz.',
      '- Karşı taraftaki tüm kişilerin (şerif, muhafız, gözcü, şüpheli yabancı vb.) sözlerini ve çetenin fısıldaşmalarını mutlaka karşılıklı yaz.',
      '- Her seçimin outcomeProse alanı 1-2 gergin paragraf olsun.',
    ].join('\n');
  }
  if (requested === 'action') {
    return [
      'Tempo zorunluluğu: "action" (Uzun Aksiyon — ÇOK UZUN VE ÇOK KATMANLI SİNEMATİK SAHNE).',
      '- Gerçekten ÇOK UZUN, nefes kesen, çok aşamalı bir aksiyon bölümü yaz (çatışma, pusu, baskın, kovalamaca, barikat kırma, at üstünde kaçış vb.).',
      '- storyBeats dizisinde KESİNLİKLE 10 ila 14 zengin, detaylı anlatım paragrafı ("type": "narration") ve araya serpiştirilmiş 12 ila 20 canlı, hızlı, sert diyalog/bağırış ("type": "dialogue") yer alsın.',
      '- Anlatıyı asla kısa kesme veya özetleme! Sahneyi birkaç perde halinde ilerlet: (1) ilk temas/tuzak, (2) silahların patlaması ve bağırışlar, (3) siper değiştirme / düşmanların hamlesi ve konuşmaları, (4) çete içi tartışma/emirler, (5) kovalamaca veya çevrilme anı, (6) doruk noktası ve karar anı.',
      '- ÇETE DIŞINDAKİ HERKES KONUŞSUN: Çatıştığımız düşman haydutlar, şerif/kanun adamları, muhafızlar, arabacı, iskele görevlisi veya çevredekiler kendi ses tonuyla (küfürsüz veya döneme uygun sertlikle) karşılıklı bağırsın, emir versin, tehdit savursun, şaşırsın. Örn: "Şerif Yardımcısı", "Haydut Lideri", "Bıyıklı Muhafız", "İskele Bekçisi".',
      '- Her seçimin outcomeProse alanı aksiyonun ağırlığını taşıyan 2-3 sürükleyici paragraf olsun.',
    ].join('\n');
  }
  return [
    'Tempo seçimi: OTOMATİK. Her bölümü aynı uzunlukta YAPMA; hikayenin o anki ihtiyacına göre pacing değerini kendin seç:',
    '- "brief" (Kısa Geçiş): Sakin geçiş, kısa haber veya gece nöbeti ise -> 1-2 anlatım paragrafı, 1-2 keskin diyalog.',
    '- "balanced" (Dengeli): Planlama, karakter çatışması veya normal keşif ise -> 3-4 anlatım paragrafı, 3-6 diyalog.',
    '- "tense" (Gerilimli): Takip, gözetleme, pusu ihtimali veya tehlikeli pazarlık ise -> 5-7 anlatım paragrafı, 6-10 gergin diyalog.',
    '- "action" (Uzun Aksiyon): Eğer kararlar ve önceki sahne çatışmaya, kovalamacaya, baskına veya kaçışa bağlanıyorsa sahneyi ÇOK UZUN ve ÇOK KATMANLI yaz -> 10-14 anlatım paragrafı, 12-20 hızlı diyalog/bağırış (çatışılan düşmanlar, kanun adamları ve yan karakterler dahil herkes doğrudan konuşsun).',
  ].join('\n');
}

function toRoman(num: number): string {
  const map: Array<[number, string]> = [
    [50, 'L'],
    [40, 'XL'],
    [10, 'X'],
    [9, 'IX'],
    [5, 'V'],
    [4, 'IV'],
    [1, 'I'],
  ];
  let n = Math.max(1, num);
  let out = '';
  for (const [val, sym] of map) {
    while (n >= val) {
      out += sym;
      n -= val;
    }
  }
  return out;
}

function formatStoryDate(chapterNumber: number): string {
  const chapter = Math.max(1, Math.round(chapterNumber));
  // Hikaye 14 Ekim 1882'de başlar; her bölüm 1 gün atlamaz, sahneler ortalama 3-4 sahne/gün olarak ilerler
  const dayOffset = Math.floor((chapter - 1) / 3.5);
  const startDay = 14;
  const currentDay = dayOffset + 1;
  const octDay = startDay + dayOffset;

  if (octDay <= 31) {
    return `${octDay} Ekim 1882 · ${currentDay}. Gün`;
  }
  const novDay = octDay - 31;
  return `${novDay} Kasım 1882 · ${currentDay}. Gün`;
}

const app = express();
app.use(express.json({ limit: '1mb' }));

app.post('/api/story/respond', async (req: Request, res: Response) => {
  let featuredSpeaker = '';
  let userText = '';
  try {
    const body = req.body as Record<string, unknown>;
    userText = safeStr(body.userText, 600);
    const sceneTitle = safeStr(body.sceneTitle, 160);
    const sceneContext = safeStr(body.sceneContext, 1100);
    featuredSpeaker = safeStr(body.featuredSpeaker, 80);
    const roleSummary = safeStr(body.roleSummary, 350);
    const recentHistory = safeStr(body.recentHistory, 700);
    const relationsSummary = safeStr(body.relationsSummary, 1000);
    const scenePacing: StoryPacing = isValidPacing(body.scenePacing)
      ? body.scenePacing
      : 'balanced';

    if (!userText || !sceneTitle) {
      res.status(400).json({ error: 'Lütfen bir cevap veya hamle yaz.' });
      return;
    }

    const cacheKey = `${sceneTitle}::${userText.toLowerCase()}::${scenePacing}::${relationsSummary.slice(0, 60)}`;
    const cached = respondCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      res.json(cached.payload);
      return;
    }

    const replyOutcomeGuidance =
      scenePacing === 'action'
        ? '- outcomeProse: Aksiyonu sürdürerek 2-3 paragraf yaz (Arthur ağızından; düşman/kanun adamı/çete tepkisi canlı olsun).'
        : scenePacing === 'tense'
          ? '- outcomeProse: Gerilimi koruyarak 1-2 paragraf yaz (Arthur ağzından).'
          : '- outcomeProse: Sahnenin devamını ve tepkileri anlatan 1 güçlü paragraf yaz (Arthur ağzından).';

    const prompt = [
      `Sahne: ${sceneTitle} (${PACING_LABELS[scenePacing]}) · Öne çıkan: ${featuredSpeaker || 'Hosea (38)'}`,
      `Özet:\n${sceneContext}`,
      relationsSummary ? `İlişkiler (0-150):\n${relationsSummary}` : '',
      roleSummary ? `Roller:\n${roleSummary}` : '',
      recentHistory ? `Son kararlar:\n${recentHistory}` : '',
      `Arthur (19) şunu yaptı/söyledi: "${userText}"`,
      'Karşıdaki karakter(ler) ilişki puanına göre konuşsun (Micah 22, Arthur 19 -> sadece 3 yaş fark var, asla büyüklük taslamasın; ilişki >=100 ise denk, sıcak ve tam destekleyici yoldaş gibi tepki versin).',
      '- speaker, replyLine (1-3 cümle), journalLine (1 cümle), moraleDelta/stealthDelta/readinessDelta (-10..15).',
      replyOutcomeGuidance,
    ]
      .filter(Boolean)
      .join('\n\n');

    const responsePayload = await withInflightDedup(`respond:${cacheKey}`, async () => {
      const interaction = await createStoryInteraction({
        system_instruction: WORLD_SYSTEM_PROMPT,
        input: prompt,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              speaker: { type: 'string' },
              replyLine: { type: 'string' },
              outcomeProse: { type: 'string' },
              journalLine: { type: 'string' },
              moraleDelta: { type: 'integer' },
              stealthDelta: { type: 'integer' },
              readinessDelta: { type: 'integer' },
            },
            required: [
              'speaker',
              'replyLine',
              'outcomeProse',
              'journalLine',
              'moraleDelta',
              'stealthDelta',
              'readinessDelta',
            ],
          },
        },
      });

      const parsed = parseJsonResponse(interaction.output_text);
      const payload = {
        speaker: safeStr(parsed.speaker, 80) || featuredSpeaker || 'Hosea (38)',
        replyLine: safeStr(parsed.replyLine, 700),
        outcomeProse: safeStr(parsed.outcomeProse, PACING_LIMITS[scenePacing].maxOutcomeChars),
        journalLine: safeStr(parsed.journalLine, 320),
        moraleDelta: clampDelta(parsed.moraleDelta, 3),
        stealthDelta: clampDelta(parsed.stealthDelta, 3),
        readinessDelta: clampDelta(parsed.readinessDelta, 3),
      };

      if (!payload.replyLine || !payload.outcomeProse) {
        throw new Error('Eksik model yanıtı.');
      }

      if (respondCache.size > 40) {
        const firstKey = respondCache.keys().next().value;
        if (firstKey) respondCache.delete(firstKey);
      }
      respondCache.set(cacheKey, { payload, expiresAt: Date.now() + 10 * 60 * 1000 });
      return payload;
    });

    res.json(responsePayload);
  } catch (err) {
    if (isRateLimitError(err) || !process.env.GEMINI_API_KEY) {
      console.warn('[/api/story/respond] rate limited (429) or missing key; using offline cinematic fallback.');
      const fallbackPayload = {
        speaker: featuredSpeaker || 'Dutch (27)',
        replyLine: "Bu dağ sırtında rüzgar sert esiyor yoldaş... Gözümüzü dört açıp kararla ilerleyeceğiz.",
        outcomeProse: `"${userText}" hamlemiz kampın sessizliğinde yankılandı. Dutch ve Hosea başlarıyla onay verirken, etraftaki atların kişnemesi gecenin karanlığına karıştı. Tehlike yaklaşırken çete birbirine her zamankinden daha sıkı tutunuyordu.`,
        journalLine: `"${userText}" diyerek kampın kaderini etkileyen kritik bir hamle yaptım.`,
        moraleDelta: 4,
        stealthDelta: 2,
        readinessDelta: 5,
      };
      res.json(fallbackPayload);
      return;
    }
    const { status, message } = getApiErrorMessage(err);
    if (status === 429) {
      console.warn('[/api/story/respond] rate limited (429): all candidate models exhausted.');
    } else {
      console.error('[/api/story/respond] error:', err);
    }
    res.status(status).json({ error: message });
  }
});

app.post('/api/story/continue', async (req: Request, res: Response) => {
  let body: Record<string, unknown> = {};
  try {
    body = req.body as Record<string, unknown>;
    const nextNumber = Math.max(5, Math.min(50, Math.round(Number(body.nextChapterNumber) || 5)));
    const roleSummary = safeStr(body.roleSummary, 400);
    const selectedApproach = safeStr(body.selectedApproach, 160);
    const journalSummary = safeStr(body.journalSummary, 1400);
    const lastSceneSummary = safeStr(body.lastSceneSummary, 1100);
    const statsSummary = safeStr(body.statsSummary, 140);
    const relationsSummary = safeStr(body.relationsSummary, 1050);
    const requestedPacing = parseRequestedPacing(body.requestedPacing);
    const rewriteContext = safeStr(body.rewriteContext, 1300);

    const chapterRoman = toRoman(nextNumber);
    const chapterLabel = `Bölüm ${chapterRoman}`;

    const includeMicahPath = nextNumber >= 7;
    const expectedPaths = includeMicahPath
      ? (["Hosea'nın Yolu", "Dutch'ın Yolu", "Micah'ın Yolu", 'Kendi İçgüdün'] as const)
      : (["Hosea'nın Yolu", "Dutch'ın Yolu", 'Kendi İçgüdün'] as const);

    const pacingEnumValues: StoryPacing[] =
      requestedPacing === 'auto'
        ? ['brief', 'balanced', 'tense', 'action']
        : [requestedPacing];

    const prompt = [
      rewriteContext
        ? `${nextNumber}. bölümü (${chapterLabel}) daha canlı ve çok taraflı diyaloglarla YENİDEN YAZ.\nMevcut olay:\n${rewriteContext}`
        : `${nextNumber}. bölümü (${chapterLabel}) yaz.`,
      `Önceki sahne:\n${lastSceneSummary || 'Blackwater sırtında kamp.'}`,
      relationsSummary ? `İlişkiler 0-150 (üslubu buna göre ayarla):\n${relationsSummary}` : '',
      journalSummary ? `Günlük özeti:\n${journalSummary}` : '',
      roleSummary ? `Roller:\n${roleSummary}` : '',
      selectedApproach ? `Taslak: ${selectedApproach}` : '',
      statsSummary ? `Denge: ${statsSummary}` : '',
      getPacingInstruction(requestedPacing),
      [
        'Kurallar:',
        '- John Marston yok; çete sadece Arthur (19), Dutch (27), Hosea (38), Micah (22).',
        '- Micah (22) ile Arthur (19) arası yalnızca 3 yaş: Micah asla büyüklük taslamasın, tepeden bakmasın; ilişkisi >=100 ise Arthur’a tam denk, sıcak, saygılı ve sırtını kollayan yoldaş gibi konuşsun.',
        '- Düşmanlar, kanun adamları, muhafızlar ve yan karakterler de doğrudan konuşsun.',
        '- storyBeats dizisinde anlatım (narration, Arthur ağzından) ve diyalog (dialogue) bloklarını sırala; pacing alanını yaz.',
        includeMicahPath
          ? '- choices TAM 4 seçenek: "Hosea\'nın Yolu", "Dutch\'ın Yolu", "Micah\'ın Yolu", "Kendi İçgüdün".'
          : '- choices TAM 3 seçenek: "Hosea\'nın Yolu", "Dutch\'ın Yolu", "Kendi İçgüdün".',
      ].join('\n'),
    ]
      .filter(Boolean)
      .join('\n\n');

    const dedupKey = `continue:${nextNumber}:${requestedPacing}:${Boolean(rewriteContext)}:${lastSceneSummary.slice(0, 80)}`;
    const interaction = await withInflightDedup(dedupKey, () =>
      createStoryInteraction({
        system_instruction: WORLD_SYSTEM_PROMPT,
        input: prompt,
        store: false,
        response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            title: { type: 'string' },
            timeOfDay: { type: 'string' },
            location: { type: 'string' },
            featuredMemberId: {
              type: 'string',
              enum: ['arthur', 'dutch', 'hosea', 'micah'],
            },
            pacing: {
              type: 'string',
              enum: pacingEnumValues,
            },
            storyBeats: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  type: {
                    type: 'string',
                    enum: ['narration', 'dialogue'],
                  },
                  text: { type: 'string' },
                  speaker: { type: 'string' },
                  line: { type: 'string' },
                },
                required: ['type'],
              },
            },
            promptQuestion: { type: 'string' },
            choices: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  pathLabel: {
                    type: 'string',
                    enum: [...expectedPaths],
                  },
                  label: { type: 'string' },
                  sublabel: { type: 'string' },
                  outcomeProse: { type: 'string' },
                  journalLine: { type: 'string' },
                  moraleDelta: { type: 'integer' },
                  stealthDelta: { type: 'integer' },
                  readinessDelta: { type: 'integer' },
                },
                required: [
                  'pathLabel',
                  'label',
                  'sublabel',
                  'outcomeProse',
                  'journalLine',
                  'moraleDelta',
                  'stealthDelta',
                  'readinessDelta',
                ],
              },
            },
          },
          required: [
            'title',
            'timeOfDay',
            'location',
            'featuredMemberId',
            'pacing',
            'storyBeats',
            'promptQuestion',
            'choices',
          ],
          },
        },
      })
    );

    const parsed = parseJsonResponse(interaction.output_text);
    const allowedMembers = new Set(['arthur', 'dutch', 'hosea', 'micah']);
    const rawMember = safeStr(parsed.featuredMemberId, 20);
    const featuredMemberId = allowedMembers.has(rawMember) ? rawMember : 'dutch';

    const resolvedPacing: StoryPacing =
      requestedPacing !== 'auto'
        ? requestedPacing
        : isValidPacing(parsed.pacing)
          ? parsed.pacing
          : 'balanced';
    const limits = PACING_LIMITS[resolvedPacing];

    const rawBeats = Array.isArray(parsed.storyBeats) ? parsed.storyBeats : [];
    const storyBeats: Array<
      { type: 'narration'; text: string } | { type: 'dialogue'; speaker: string; line: string }
    > = [];
    let narrationCount = 0;
    let dialogueCount = 0;

    for (const item of rawBeats) {
      const b = item as Record<string, unknown>;
      if (b.type === 'narration' && narrationCount < limits.maxNarrations) {
        const text = safeStr(b.text, limits.maxParagraphChars);
        if (text) {
          storyBeats.push({ type: 'narration', text });
          narrationCount += 1;
        }
      } else if (b.type === 'dialogue' && dialogueCount < limits.maxDialogues) {
        const speaker = safeStr(b.speaker, 60);
        const line = safeStr(b.line, 600);
        if (speaker && line) {
          storyBeats.push({ type: 'dialogue', speaker, line });
          dialogueCount += 1;
        }
      }
    }

    const openingParagraphs = storyBeats
      .filter((b): b is { type: 'narration'; text: string } => b.type === 'narration')
      .map((b) => b.text);
    const dialogue = storyBeats
      .filter(
        (b): b is { type: 'dialogue'; speaker: string; line: string } => b.type === 'dialogue',
      )
      .map(({ speaker, line }) => ({ speaker, line }));

    const rawChoices = Array.isArray(parsed.choices) ? parsed.choices : [];
    const sceneId = `scene-gen-${nextNumber}-${Date.now()}`;

    const choices = expectedPaths.map((pathLabel, idx) => {
      const match =
        (rawChoices.find((c) => {
          const obj = c as Record<string, unknown>;
          return obj.pathLabel === pathLabel;
        }) as Record<string, unknown> | undefined) ??
        (rawChoices[idx] as Record<string, unknown> | undefined) ??
        {};
      const isMicah = pathLabel === "Micah'ın Yolu";
      const isDutch = pathLabel === "Dutch'ın Yolu";
      const isHosea = pathLabel === "Hosea'nın Yolu";
      const moraleDelta = clampDelta(match.moraleDelta, isDutch ? 8 : isMicah ? -2 : 4);
      const stealthDelta = clampDelta(match.stealthDelta, isHosea ? 8 : isMicah ? -5 : 2);
      const readinessDelta = clampDelta(match.readinessDelta, isMicah ? 9 : 5);
      return {
        id: `${sceneId}-choice-${idx}`,
        pathLabel,
        label: safeStr(match.label, 260) || 'Sessizce etrafı kolaçan et.',
        sublabel:
          safeStr(match.sublabel, 140) ||
          `Moral ${moraleDelta >= 0 ? '+' : ''}${moraleDelta} · Gizlilik ${stealthDelta >= 0 ? '+' : ''}${stealthDelta} · Hazırlık ${readinessDelta >= 0 ? '+' : ''}${readinessDelta}`,
        outcomeProse:
          safeStr(match.outcomeProse, limits.maxOutcomeChars) ||
          'Kamp ateşinin ışığı yüzlerde kısa bir gölge bıraktı ve karar sessizce kabul edildi.',
        journalLine: safeStr(match.journalLine, 320) || 'Yeni bölümde kararımı verdim.',
        moraleDelta,
        stealthDelta,
        readinessDelta,
      };
    });

    if (openingParagraphs.length === 0) {
      throw new Error('Yeni bölüm metni üretilemedi.');
    }

    res.json({
      id: sceneId,
      chapterNumber: chapterLabel,
      dateLabel: formatStoryDate(nextNumber),
      title: safeStr(parsed.title, 120) || 'Blackwater Yolunda Yeni Gece',
      timeOfDay: safeStr(parsed.timeOfDay, 60) || 'Gece',
      location: safeStr(parsed.location, 100) || 'Büyük Ova Kampı',
      featuredMemberId,
      pacing: resolvedPacing,
      pacingLabel: PACING_LABELS[resolvedPacing],
      storyBeats,
      openingParagraphs,
      dialogue,
      promptQuestion:
        safeStr(parsed.promptQuestion, 200) || 'Arthur olarak bu anda hangi yolu seçersin?',
      choices,
    });
  } catch (err) {
    if (isRateLimitError(err) || !process.env.GEMINI_API_KEY) {
      console.warn('[/api/story/continue] rate limited (429) or missing key; using offline cinematic fallback.');
      const nextNum = Math.max(5, Math.min(50, Math.round(Number(body.nextChapterNumber) || 5)));
      const chapterRoman = toRoman(nextNum);
      const chapterLabel = `Bölüm ${chapterRoman}`;
      const sceneId = `scene-offline-${nextNum}-${Date.now()}`;
      const fallbackPayload = {
        id: sceneId,
        chapterNumber: chapterLabel,
        dateLabel: formatStoryDate(nextNum),
        title: `${chapterLabel}: Dağ Başında Fırtına Öncesi`,
        timeOfDay: 'Gece',
        location: 'Blackwater Yüksek Sırtları',
        featuredMemberId: 'dutch',
        pacing: 'balanced' as const,
        pacingLabel: 'Dengeli',
        storyBeats: [
          { type: 'narration', text: 'Blackwater yakınındaki yüksek kayalıkların ardında kamp kurmuştuk. Ateşin cılız alevi, çete üyelerinin yorgun yüzlerine sarımsı bir ışık düşürüyordu.' },
          { type: 'dialogue', speaker: 'Dutch', line: 'Kanun adamları aşağıda devriye geziyor olabilir, ama bu dağlar bizim evimiz.' },
          { type: 'dialogue', speaker: 'Hosea', line: 'Acele etmezsek evimiz mezarımız olur Dutch. Biraz daha dikkatli olmalıyız.' },
          { type: 'narration', text: 'Arthur (19) olarak tüfeğimin namlusunu yağlarken, geleceğin ne getireceğini kestirmeye çalışıyordum.' }
        ],
        openingParagraphs: [
          'Blackwater yakınındaki yüksek kayalıkların ardında kamp kurmuştuk. Ateşin cılız alevi, çete üyelerinin yorgun yüzlerine sarımsı bir ışık düşürüyordu. Ortalık toz duman içindeyken, kanun adamlarının bizi dağlarda aramaktan yorulacağını biliyorduk.',
          'Dutch, stratejik bir hamle yaparak acele etmek yerine durup soluklanmamız gerektiğini söyledi. Herkes sessizce birbirinin gözünün içine bakıyordu.'
        ],
        dialogue: [
          { speaker: 'Dutch', line: 'Atlarımız yoruldu, mermilerimiz azaldı yoldaşlar. Bu dağın sırtında iki hafta sessizce bekleyeceğiz.' },
          { speaker: 'Hosea', line: 'Şerif buraya patika yoldan gelecektir, yukarıdan gelen keçi yolunu tutmalıyız.' }
        ],
        promptQuestion: 'Arthur olarak bu anda hangi yolu seçersin?',
        choices: [
          {
            id: `${sceneId}-choice-0`,
            pathLabel: "Hosea'nın Yolu" as const,
            label: 'Keçi yoluna gizli bir gözcü yerleştirip bekleyelim.',
            sublabel: 'Moral +4 · Gizlilik +9 · Hazırlık +5',
            outcomeProse: 'Hosea’nın planına uyarak yüksek sırtlara sessiz bir gözcü diktik. Aşağıdan gelen en ufak tıkırtıyı bile önceden duyabilecek konuma geldik.',
            journalLine: 'Hosea’nın tedbirli yolunu seçip keçi yolunu tuttuk.',
            moraleDelta: 4,
            stealthDelta: 9,
            readinessDelta: 5,
          },
          {
            id: `${sceneId}-choice-1`,
            pathLabel: "Dutch'ın Yolu" as const,
            label: 'Ateşi söndürüp ana kampta strateji toplantısı yapalım.',
            sublabel: 'Moral +8 · Gizlilik +2 · Hazırlık +5',
            outcomeProse: 'Dutch kamp ateşini söndürttü ve hepimizi etrafına topladı. Büyük planın detaylarını sakin bir kafayla gözden geçirdik.',
            journalLine: 'Dutch ile kamp ateşini söndürüp stratejimizi tazeledik.',
            moraleDelta: 8,
            stealthDelta: 2,
            readinessDelta: 5,
          },
          {
            id: `${sceneId}-choice-2`,
            pathLabel: "Micah'ın Yolu" as const,
            label: 'Aşağı inip kasaba çıkışındaki devriyeyi pusuya düşürelim.',
            sublabel: 'Moral -2 · Gizlilik -5 · Hazırlık +10',
            outcomeProse: 'Micah sırıttı ve altıpatlarını kontrol etti. “İşte şimdi erkek gibi konuştun Arthur,” diyerek karanlığa doğru yürümeye başladı.',
            journalLine: 'Micah’ın önerisiyle kasaba çıkışında pusu kurmaya karar verdik.',
            moraleDelta: -2,
            stealthDelta: -5,
            readinessDelta: 10,
          },
          {
            id: `${sceneId}-choice-3`,
            pathLabel: 'Kendi İçgüdün' as const,
            label: 'Atları hazırlayıp orman yamacına doğru keşfe çıkalım.',
            sublabel: 'Moral +5 · Gizlilik +6 · Hazırlık +6',
            outcomeProse: 'Kendi içgüdüme güvenerek atıma atladım ve orman yamacındaki patikayı tek başıma kolaçan etmeye başladım.',
            journalLine: 'Kendi içgüdümle orman yamacında keşfe çıktım.',
            moraleDelta: 5,
            stealthDelta: 6,
            readinessDelta: 6,
          },
        ],
      };
      res.json(fallbackPayload);
      return;
    }
    const { status, message } = getApiErrorMessage(err);
    if (status === 429) {
      console.warn('[/api/story/continue] rate limited (429): all candidate models exhausted.');
    } else {
      console.error('[/api/story/continue] error:', err);
    }
    res.status(status).json({ error: message });
  }
});

app.post('/api/story/tts', async (req: Request, res: Response) => {
  try {
    const body = req.body as Record<string, unknown>;
    const rawText = safeStr(body.text, 1800);
    const speaker = safeStr(body.speaker, 80);

    if (!rawText) {
      res.status(400).json({ error: 'Seslendirilecek metin boş.' });
      return;
    }

    const cleanText = rawText.replace(/[“”]/g, '').trim();
    const roleKey = resolveVoiceRole(speaker);
    const profile = CHARACTER_VOICE_PROFILES[roleKey];
    const cacheKey = `${roleKey}::v2::${cleanText}`;

    const cached = ttsCache.get(cacheKey);
    if (cached) {
      res.json(cached);
      return;
    }

    const resultPayload = await withInflightDedup(`tts:${cacheKey}`, async () => {
      const now = Date.now();
      const activeModels = TTS_MODEL_CANDIDATES.filter(
        (m) => (modelCooldownUntil.get(m) ?? 0) <= now,
      );
      if (activeModels.length === 0) {
        const earliestExpiry = Math.min(
          ...TTS_MODEL_CANDIDATES.map((m) => modelCooldownUntil.get(m) ?? now),
        );
        const waitMinutes = Math.max(1, Math.ceil((earliestExpiry - now) / 60000));
        throw new Error(
          `RESOURCE_EXHAUSTED (429): TTS models on cooldown. Retry in ${waitMinutes}m.`,
        );
      }

      let lastErr: unknown;
      for (const model of activeModels) {
        try {
          const isMultiSpeakerModel = model === 'gemini-3.8-flash-tts';
          const speakerName =
            roleKey === 'arthur_narrator'
              ? 'Arthur'
              : roleKey === 'dutch'
                ? 'Dutch'
                : roleKey === 'hosea'
                  ? 'Hosea'
                  : roleKey === 'micah'
                    ? 'Micah'
                    : 'Outsider';

          const inputPayload = isMultiSpeakerModel
            ? [
                {
                  type: 'text' as const,
                  text: `${speakerName}: ${cleanText}`,
                  annotations: [
                    {
                      type: 'speech_metadata',
                      speaker: speakerName,
                      style: profile.style,
                    },
                  ],
                },
              ]
            : [
                {
                  type: 'text' as const,
                  text: cleanText,
                  annotations: [
                    {
                      type: 'speech_metadata',
                      style: profile.style,
                    },
                  ],
                },
              ];

          const speechConfig = isMultiSpeakerModel
            ? {
                speakers: [
                  { speaker: 'Arthur', voice: 'Puck' as const },
                  { speaker: 'Dutch', voice: 'Charon' as const },
                  { speaker: 'Hosea', voice: 'Charon' as const },
                  { speaker: 'Micah', voice: 'Fenrir' as const },
                  { speaker: 'Outsider', voice: 'Fenrir' as const },
                ],
              }
            : [
                {
                  language: 'tr-TR',
                  voice: profile.voice,
                },
              ];

          const interaction = await audioAi.interactions.create({
            model,
            input: inputPayload as any,
            response_format: { type: 'audio' },
            generation_config: {
              speech_config: speechConfig as any,
            },
            store: false,
          });

          const audio = interaction.output_audio;
          if (!audio?.data) {
            throw new Error('Ses verisi üretilemedi.');
          }

          if (modelCooldownUntil.has(model)) {
            modelCooldownUntil.delete(model);
          }

          const payload = {
            audioBase64: audio.data,
            mimeType: audio.mime_type || 'audio/wav',
            playbackRate: profile.playbackRate,
            roleKey,
            acousticProfile: profile.acousticProfile,
          };

          if (ttsCache.size >= 80) {
            const firstKey = ttsCache.keys().next().value;
            if (firstKey) ttsCache.delete(firstKey);
          }
          ttsCache.set(cacheKey, payload);
          return payload;
        } catch (err) {
          lastErr = err;
          if (isAuthError(err)) throw err;
          if (isRateLimitError(err)) {
            const cooldownMs = getCooldownDurationMs(err);
            modelCooldownUntil.set(model, Date.now() + cooldownMs);
            console.warn(`[gemini-tts] ${model} rate limited (429); trying next.`);
            continue;
          }
          if (isModelUnavailableError(err)) {
            console.warn(`[gemini-tts] ${model} unavailable; trying next.`);
            continue;
          }
          throw err;
        }
      }

      throw lastErr ?? new Error('Seslendirme şu anda oluşturulamadı.');
    });

    res.json(resultPayload);
  } catch (err) {
    const { status, message } = getApiErrorMessage(err);
    if (status === 429) {
      console.warn('[/api/story/tts] rate limited (429): TTS quota reached.');
    } else {
      console.error('[/api/story/tts] error:', err);
    }
    res.status(status).json({ error: message });
  }
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distPath, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build bulunamadı.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Van der Linde 1882 server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
