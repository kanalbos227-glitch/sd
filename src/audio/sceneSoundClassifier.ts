import { AmbientId } from '../data/musicTracks';
import { StoryScene } from '../types/story';

export type SceneAudioMood =
  | 'gunfight'
  | 'chase'
  | 'storm'
  | 'tense'
  | 'river'
  | 'camp';

export interface SceneSoundProfile {
  mood: SceneAudioMood;
  label: string;
  shortDesc: string;
  ambient: Partial<Record<AmbientId, number>>;
  suggestedTrackId: string;
}

function collectSceneText(scene: StoryScene, extraOutcomeText?: string): string {
  const parts: string[] = [
    scene.title,
    scene.location,
    scene.timeOfDay,
    scene.pacingLabel ?? '',
    ...scene.openingParagraphs,
    ...scene.dialogue.map((d) => `${d.speaker}: ${d.line}`),
  ];

  if (scene.storyBeats && scene.storyBeats.length > 0) {
    for (const beat of scene.storyBeats) {
      parts.push(beat.type === 'narration' ? beat.text : `${beat.speaker}: ${beat.line}`);
    }
  }

  if (extraOutcomeText) {
    parts.push(extraOutcomeText);
  }

  return parts.join('\n').toLocaleLowerCase('tr-TR');
}

function stripNegatedCombatPhrases(text: string): string {
  return text
    .replace(
      /(silah çekmeden|silahsız|ateş edilmeyecek|ateş etmeden|tek el ateş|silah temizle|silahlarını temizle)/gi,
      ' '
    );
}

export function classifySceneAudio(
  scene: StoryScene,
  extraOutcomeText?: string
): SceneSoundProfile {
  const rawText = collectSceneText(scene, extraOutcomeText);
  const combatText = stripNegatedCombatPhrases(rawText);
  const headerText = `${scene.title} ${scene.location} ${scene.pacingLabel ?? ''} ${
    extraOutcomeText ?? ''
  }`.toLocaleLowerCase('tr-TR');

  const isNightLike =
    /(gece|alacakaranlık|gece yarısı|karanlık|akşam)/i.test(scene.timeOfDay) ||
    /(gece|karanlık)/i.test(headerText);

  const hasGunfightTerms =
    /(çatışma|ateş aç|karşılıklı ateş|kurşun|mermi|altıpatlar.{0,18}(pat|çek|sık)|silah ses|tüfek ses|tabanca ses|silahlar çek|namlu|pusu|baskın|kuşat|sıkışt|siper|barut kok|şerif.{0,32}(ateş|kovala|bas|çatış|kurşun)|kanun adam.{0,32}(sık|bas|çatış|kurşun|ateş|kuşat)|pinkerton|yaralan|vurul|düello|patlama)/i.test(
      combatText
    );

  const hasChaseTerms =
    /(dörtnala|kovalamaca|at sırtında|peşimizdeler|peşlerinden|iz sürme|kaçış|süvari|araba.{0,18}kaç)/i.test(
      combatText
    );

  const hasStormTerms =
    /(sağanak|yağmur|fırtına|gök gürültü|şimşek|tipi|kar fırtına|buz gibi rüzgar)/i.test(
      rawText
    );

  const hasTenseTerms =
    scene.pacing === 'tense' ||
    /(gerilim|devriye|nöbet|tuzak|gölge|tehlike|ihanet|tetikte|fısılda|buz kesti|meydan okuma)/i.test(
      headerText
    );

  const hasCampPriority =
    /(kamp ateşi|közlerin başında|erzak arabası|çadır)/i.test(headerText) &&
    !hasGunfightTerms;

  const hasRiverTerms =
    !hasCampPriority &&
    /(nehir kıyısı|iskele|vapur|feribot|liman|blackwater iskele)/i.test(headerText);

  if (hasGunfightTerms || (scene.pacing === 'action' && /(silah|tabanca|tüfek|şerif|kanun|ateş)/i.test(combatText))) {
    const ambient: Partial<Record<AmbientId, number>> = {
      gunfight: 0.34,
      tense_pulse: 0.28,
      wind_plains: 0.24,
    };
    if (hasChaseTerms || /(at|nal|eyer|koş)/i.test(combatText)) {
      ambient.hooves = 0.26;
    }
    return {
      mood: 'gunfight',
      label: 'Çatışma Paketi',
      shortDesc: ambient.hooves
        ? 'Ağır barut atışları, vadi yankısı ve dörtnala atlar'
        : 'Ağır barut atışları, vadi yankısı ve gerilim atmosferi',
      ambient,
      suggestedTrackId: 'blackwater-catismasi',
    };
  }

  if (hasChaseTerms || scene.pacing === 'action') {
    return {
      mood: 'chase',
      label: 'Dörtnala Takip',
      shortDesc: 'Toprakta nal sesleri, ova rüzgarı ve gergin atmosfer',
      ambient: {
        hooves: 0.3,
        tense_pulse: 0.26,
        wind_plains: 0.28,
      },
      suggestedTrackId: 'eyer-ve-toz',
    };
  }

  if (hasStormTerms) {
    return {
      mood: 'storm',
      label: 'Fırtına ve Yağmur',
      shortDesc: 'Sağanak yağmur, uzak gök gürültüsü ve sert rüzgar',
      ambient: {
        rain: 0.44,
        thunder: 0.38,
        wind_blizzard: 0.3,
      },
      suggestedTrackId: 'sonbahar-sisi',
    };
  }

  if (hasTenseTerms) {
    const ambient: Partial<Record<AmbientId, number>> = {
      tense_pulse: 0.38,
      wind_plains: 0.32,
    };
    if (isNightLike) {
      ambient.crickets = 0.22;
    }
    return {
      mood: 'tense',
      label: 'Pusu Gerilimi',
      shortDesc: 'Alçak bas gerilimi, gece rüzgarı ve tetik bekleyişi',
      ambient,
      suggestedTrackId: 'pusu-gecesi',
    };
  }

  if (hasRiverTerms) {
    return {
      mood: 'river',
      label: 'Nehir Kıyısı',
      shortDesc: 'Blackwater akıntısı ve ova akşam rüzgarı',
      ambient: {
        river: 0.38,
        wind_plains: 0.32,
      },
      suggestedTrackId: 'nehir-kiyisi',
    };
  }

  const campAmbient: Partial<Record<AmbientId, number>> = {
    campfire: 0.44,
    wind_plains: 0.34,
  };
  if (isNightLike) {
    campAmbient.crickets = 0.24;
  }
  return {
    mood: 'camp',
    label: 'Kamp Ateşi',
    shortDesc: isNightLike
      ? 'Çıtırdayan kamp ateşi, ova rüzgarı ve gece cırcırları'
      : 'Sakin kamp ateşi ve ova rüzgarı',
    ambient: campAmbient,
    suggestedTrackId: 'red-river-valley',
  };
}
