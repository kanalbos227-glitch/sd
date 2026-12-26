import { StoryScene } from '../types/story';

interface ScenePhotoEntry {
  id: string;
  url: string;
  alt: string;
  keywords: RegExp[];
  pacingBonus?: StoryScene['pacing'][];
}

const SCENE_PHOTO_LIBRARY: ScenePhotoEntry[] = [
  {
    id: 'cornered-siege',
    url: '/src/assets/images/western_cornered_siege_1798302075514.jpg',
    alt: 'Gece kayalık çıkmazda taşların arkasında sıkışmış dört çete üyesi ve tepeleri saran fenerli kanun adamları',
    keywords: [
      /sıkış/g,
      /kıstır/g,
      /kuşat/g,
      /çevril/g,
      /sarıldı/g,
      /etrafımız/g,
      /çıkmaz/g,
      /tuzak/g,
      /kaçacak yer/g,
      /kurtuluş/g,
      /teslim/g,
      /fener/g,
      /kayalık/g,
      /çember/g,
    ],
    pacingBonus: ['action', 'tense'],
  },
  {
    id: 'dock',
    url: '/src/assets/images/western_dock_blackwater_1798301763456.jpg',
    alt: 'Sisli gece vakti nehir iskelesinde ışık saçan buharlı gemi ve nöbet tutan adamlar',
    keywords: [/iskele/g, /vapur/g, /liman/g, /nehir/g, /feribot/g, /rıhtım/g, /kıyı/g, /gemi/g, /sandık/g],
    pacingBonus: ['tense'],
  },
  {
    id: 'stagecoach',
    url: '/src/assets/images/western_stagecoach_ambush_1798301764510.jpg',
    alt: 'Tozlu kanyon yolunda posta arabası pususu, şahlanan atlar ve siper alan muhafızlar',
    keywords: [/posta/g, /araba/g, /kervan/g, /konvoy/g, /fayton/g, /sandığı/g, /yol /g, /pusu/g, /muhafız/g],
    pacingBonus: ['action'],
  },
  {
    id: 'canyon-chase',
    url: '/src/assets/images/western_canyon_chase_1798301764940.jpg',
    alt: 'Gün batımında kızıl kanyon boyunca dörtnala kaçan dört atlı ve peşlerindeki takipçiler',
    keywords: [/kovalama/g, /kaçış/g, /kaçıyoruz/g, /dörtnala/g, /at sür/g, /kanyon/g, /uçurum/g, /boğaz/g, /peşimiz/g, /takip/g],
    pacingBonus: ['action'],
  },
  {
    id: 'gunfight',
    url: '/src/assets/images/western_action_gunfight_1798301763711.jpg',
    alt: 'Gece karanlığında sandıkların arkasından ateş açılan yoğun silahlı çatışma',
    keywords: [/çatışma/g, /kurşun/g, /barut/g, /namlu/g, /ateş aç/g, /tüfek/g, /altıpatlar/g, /tabanca/g, /baskın/g, /vuruldu/g, /siper/g],
    pacingBonus: ['action'],
  },
  {
    id: 'town-standoff',
    url: '/src/assets/images/western_town_standoff_1798301765934.jpg',
    alt: 'Alacakaranlıkta çamurlu kasaba caddesinde gaz lambaları altında gergin yüzleşme',
    keywords: [/kasaba/g, /salon/g, /banka/g, /şerif/g, /dükkan/g, /dükkân/g, /sokak/g, /meydan/g, /han /g, /barmen/g, /telgraf/g, /yüzleş/g, /blackwater/g],
    pacingBonus: ['tense', 'balanced'],
  },
  {
    id: 'stormy-camp',
    url: '/src/assets/images/western_stormy_camp_1798301767343.jpg',
    alt: 'Yağmurlu gecede kamp ateşinin ve çadırın altında tüfeğiyle nöbet tutan haydut',
    keywords: [/kamp/g, /ateş/g, /köz/g, /çadır/g, /yağmur/g, /fırtına/g, /nöbet/g, /dinlen/g, /gece yarısı/g, /kahve/g, /sis/g],
    pacingBonus: ['brief', 'balanced'],
  },
];

function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

export function pickRealisticScenePhoto(
  scene: StoryScene,
  prevPhotoUrl?: string | null
): { url: string; alt: string } {
  const titleAndLoc = `${scene.title} ${scene.location} ${scene.timeOfDay}`.toLocaleLowerCase('tr-TR');
  const bodyText = [
    ...scene.openingParagraphs.slice(0, 6),
    ...scene.dialogue.slice(0, 6).map((d) => `${d.speaker} ${d.line}`),
  ]
    .join(' ')
    .toLocaleLowerCase('tr-TR');

  const ranked = SCENE_PHOTO_LIBRARY.map((entry) => {
    let score = 0;
    for (const kw of entry.keywords) {
      const titleMatches = titleAndLoc.match(kw)?.length ?? 0;
      const bodyMatches = bodyText.match(kw)?.length ?? 0;
      score += titleMatches * 4.5 + bodyMatches * 1.8;
    }
    if (scene.pacing && entry.pacingBonus?.includes(scene.pacing)) {
      score += 2.5;
    }
    if (prevPhotoUrl && entry.url === prevPhotoUrl) {
      score -= 1.8;
    }
    // Slight deterministic tie-breaker so consecutive chapters vary naturally
    score += (hashString(`${scene.id}-${entry.id}`) % 100) * 0.001;
    return { entry, score };
  }).sort((a, b) => b.score - a.score);

  const chosen = ranked[0].entry;
  return { url: chosen.url, alt: chosen.alt };
}
