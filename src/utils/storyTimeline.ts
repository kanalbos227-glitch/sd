/**
 * Van der Linde 1882 - Hikaye Zaman Çizgisi Motoru
 * Başlangıç: 14 Ekim 1882 (Sırttaki İlk Kamp)
 *
 * Her bölüm 1 gün atlamaz! Bölümler olay ve sahne akışına (timeOfDay ve hikaye
 * örgüsüne) göre doğal bir şekilde ilerler. Aynı gece veya aynı günün farklı
 * saatlerinde (öğle, gün batımı, gece) geçen bölümler aynı gün içinde kalır;
 * zaman şafağa/sabaha döndüğünde veya anlatıda gün geçtiğinde gün ilerler.
 */

import { StoryScene } from '../types/story';

export function parseTimeOfDayPhase(timeStr: string): number {
  const s = (timeStr || '').toLowerCase().trim();
  if (s.includes('şafak') || s.includes('seher') || s.includes('tan')) return 1; // Şafak
  if (s.includes('sabah') || s.includes('kuşluk')) return 2; // Sabah
  if (s.includes('öğle') || s.includes('öğlen')) return 3; // Öğle
  if (s.includes('ikindi')) return 4; // İkindi
  if (s.includes('batım') || s.includes('alaca') || s.includes('günbatım')) return 5; // Gün Batımı / Alacakaranlık
  if (s.includes('akşam')) return 6; // Akşam
  if (s.includes('gece') || s.includes('yarı')) return 7; // Gece / Gece Yarısı
  return 3;
}

export function formatCalendarDate(dayOffset: number): string {
  const startDay = 14; // 14 Ekim 1882
  const octDay = startDay + dayOffset;
  const currentDayNumber = dayOffset + 1;

  if (octDay <= 31) {
    return `${octDay} Ekim 1882 · ${currentDayNumber}. Gün`;
  }
  const novDay = octDay - 31;
  if (novDay <= 30) {
    return `${novDay} Kasım 1882 · ${currentDayNumber}. Gün`;
  }
  const decDay = novDay - 30;
  return `${decDay} Aralık 1882 · ${currentDayNumber}. Gün`;
}

/**
 * Verilen sahne listesindeki her bölüm için hikayenin doğal akışına uygun
 * gerçekçi tarih etiketini hesaplar.
 */
export function computeStoryTimeline(scenes: StoryScene[]): string[] {
  let dayOffset = 0;
  let lastPhase = 5; // Bölüm 1 Alacakaranlık (phase 5) ile başlar

  return scenes.map((scene, idx) => {
    const phase = parseTimeOfDayPhase(scene.timeOfDay || '');

    if (idx === 0) {
      dayOffset = 0;
      lastPhase = phase;
    } else {
      // Hikaye metninde doğrudan gün geçişi var mı kontrol et
      const text = [
        scene.title || '',
        ...(scene.openingParagraphs || []),
        ...(scene.storyBeats?.map((b) => (b.type === 'narration' ? b.text : '')) || []),
      ]
        .join(' ')
        .toLowerCase();

      if (text.includes('üç gün sonra') || text.includes('3 gün sonra')) {
        dayOffset += 3;
      } else if (
        text.includes('iki gün sonra') ||
        text.includes('2 gün sonra') ||
        text.includes('iki gün boyunca')
      ) {
        dayOffset += 2;
      } else if (
        text.includes('ertesi gün') ||
        text.includes('ertesi sabah') ||
        text.includes('birkaç gün sonra')
      ) {
        dayOffset += 1;
      } else if (phase < lastPhase) {
        // Günün saati geriye döndü (örneğin Gece (7) -> Sabah (2) veya Gün Batımı (5) -> Öğle (3))
        // Bu durum yeni bir günün başladığını gösterir.
        dayOffset += 1;
      } else if (phase === 7 && lastPhase === 7 && idx > 1) {
        // İki ardışık farklı gece sahnesi ardışık geceleri temsil eder
        dayOffset += 1;
      }

      lastPhase = phase;
    }

    return formatCalendarDate(dayOffset);
  });
}

/**
 * Belirli bir sahne ve indeksi için geçerli hikaye tarihini döndürür.
 */
export function getSceneStoryDate(
  sceneIndex: number,
  allScenes: StoryScene[]
): string {
  if (sceneIndex < 0) return formatCalendarDate(0);
  const timeline = computeStoryTimeline(allScenes.slice(0, sceneIndex + 1));
  return timeline[sceneIndex] || formatCalendarDate(0);
}
