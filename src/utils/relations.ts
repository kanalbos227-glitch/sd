import { getMemberById } from '../data/campData';
import { CUSTOM_CHOICE_ID } from '../data/storyScenes';
import {
  CustomChoiceResponse,
  GangMember,
  MemberId,
  RoleAssignment,
  StoryScene,
} from '../types/story';

export interface RelationPair {
  id: string;
  fromId: MemberId;
  toId: MemberId;
  score: number;
  statusLabel: string;
  dynamicNote: string;
  trendHint: string;
}

export interface IndividualRelationCard {
  member: GangMember;
  score: number;
  statusLabel: string;
}

function applyRelationDifficulty(rawScore: number): number {
  if (rawScore <= 100) {
    return Math.max(5, Math.round(rawScore));
  }
  const excess = rawScore - 100;
  // 100 -> 115 requires +45 raw (1/3 rate)
  // 115 -> 135 requires +80 raw (1/4 rate)
  // 135 -> 150 requires +75 raw (1/5 rate)
  let overHundredBonus = 0;
  if (excess <= 45) {
    overHundredBonus = excess / 3;
  } else if (excess <= 125) {
    overHundredBonus = 15 + (excess - 45) / 4;
  } else {
    overHundredBonus = 35 + (excess - 125) / 5;
  }
  return Math.max(5, Math.min(150, Math.round(100 + overHundredBonus)));
}

export function getRelationStatus(score: number): string {
  if (score >= 135) return 'Ölümüne Yoldaşlık';
  if (score >= 115) return 'Kardeşten Öte';
  if (score >= 101) return 'Olağanüstü Bağ';
  if (score >= 80) return 'Sarsılmaz Güven';
  if (score >= 62) return 'Sıcak ve Sağlam';
  if (score >= 45) return 'Dengeli';
  if (score >= 28) return 'Mesafeli';
  return 'Açık Çatışma';
}

export function computeCampRelations(
  assignments: Record<MemberId, RoleAssignment>,
  scenes: StoryScene[],
  choicesByScene: Record<string, string>,
  customResponsesByScene: Record<string, CustomChoiceResponse>
): { pairs: RelationPair[]; individualCards: IndividualRelationCard[] } {
  const arthurDutch = { score: 78 };
  const arthurHosea = { score: 76 };
  const arthurMicah = { score: 34 };
  const dutchHosea = { score: 82 };
  const dutchMicah = { score: 48 };
  const hoseaMicah = { score: 26 };

  const roleHosea = assignments.hosea.roleId;
  const roleDutch = assignments.dutch.roleId;
  const roleMicah = assignments.micah.roleId;
  const roleArthur = assignments.arthur.roleId;

  if (roleDutch === 'leader') arthurDutch.score += 4;
  if (roleHosea === 'strategist') {
    arthurHosea.score += 4;
    dutchHosea.score += 4;
  }
  if (roleMicah === 'leader' || roleMicah === 'diplomat') {
    arthurMicah.score -= 10;
    hoseaMicah.score -= 12;
    dutchHosea.score -= 6;
  }
  if (roleArthur === 'enforcer' || roleArthur === 'scout') {
    arthurDutch.score += 3;
    arthurHosea.score += 3;
  }
  if (
    (roleMicah === 'gunslinger' || roleMicah === 'scout') &&
    (roleArthur === 'enforcer' || roleArthur === 'gunslinger' || roleArthur === 'scout')
  ) {
    arthurMicah.score += 4;
  }

  let hoseaChoices = 0;
  let dutchChoices = 0;
  let micahChoices = 0;
  let instinctChoices = 0;

  for (const scene of scenes) {
    const pickedId = choicesByScene[scene.id];
    if (!pickedId) continue;

    if (pickedId === CUSTOM_CHOICE_ID) {
      const resp = customResponsesByScene[scene.id];
      if (resp) {
        const sp = resp.speaker.toLowerCase();
        if (sp.includes('hosea')) {
          arthurHosea.score += Math.round(resp.stealthDelta * 0.6 + resp.moraleDelta * 0.4);
        }
        if (sp.includes('dutch')) {
          arthurDutch.score += Math.round(resp.moraleDelta * 0.7 + resp.readinessDelta * 0.3);
        }
        if (sp.includes('micah')) {
          arthurMicah.score += Math.round(resp.readinessDelta * 0.6 - resp.stealthDelta * 0.4);
        }
      }
      continue;
    }

    const choice = scene.choices.find((c) => c.id === pickedId);
    if (!choice) continue;

    if (choice.pathLabel === "Hosea'nın Yolu") {
      hoseaChoices += 1;
      arthurHosea.score += 7;
      dutchHosea.score += 3;
      arthurMicah.score -= 4;
      hoseaMicah.score -= 3;
    } else if (choice.pathLabel === "Dutch'ın Yolu") {
      dutchChoices += 1;
      arthurDutch.score += 7;
      dutchHosea.score -= 2;
      dutchMicah.score += 3;
    } else if (choice.pathLabel === "Micah'ın Yolu") {
      micahChoices += 1;
      arthurMicah.score += 10;
      dutchMicah.score += 6;
      arthurHosea.score -= 7;
      hoseaMicah.score -= 6;
    } else if (choice.pathLabel === 'Kendi İçgüdün') {
      instinctChoices += 1;
      arthurHosea.score += 4;
      arthurDutch.score += 3;
      arthurMicah.score -= 2;
    }
  }

  const arthurDutchScore = applyRelationDifficulty(arthurDutch.score);
  const arthurHoseaScore = applyRelationDifficulty(arthurHosea.score);
  const arthurMicahScore = applyRelationDifficulty(arthurMicah.score);
  const dutchHoseaScore = applyRelationDifficulty(dutchHosea.score);
  const dutchMicahScore = applyRelationDifficulty(dutchMicah.score);
  const hoseaMicahScore = applyRelationDifficulty(hoseaMicah.score);

  const pairs: RelationPair[] = [
    {
      id: 'arthur-dutch',
      fromId: 'arthur',
      toId: 'dutch',
      score: arthurDutchScore,
      statusLabel: getRelationStatus(arthurDutchScore),
      dynamicNote:
        arthurDutchScore >= 120
          ? 'Yılların emeği sarsılmaz bir sadakat ve ortak vizyona dönüştü; Dutch en kritik anda gözünü kırpmadan sırtını sana yaslıyor.'
          : arthurDutchScore > 100
            ? 'Baba-oğul bağının da ötesinde gerçek bir eşit ortaklık; Dutch kalabalığın önünde senin sözünü kendi sözü gibi savunuyor.'
            : 'Dutch seni bir evlat ve geleceğin sağ kolu olarak görüyor. Ona açıkça destek verdiğinde çete içi birlik hızla güçleniyor.',
      trendHint: `${dutchChoices} bölümde Dutch’ın yolu seçildi`,
    },
    {
      id: 'arthur-hosea',
      fromId: 'arthur',
      toId: 'hosea',
      score: arthurHoseaScore,
      statusLabel: getRelationStatus(arthurHoseaScore),
      dynamicNote:
        arthurHoseaScore >= 120
          ? 'Tek bir bakışla planı okuyan kusursuz bir akıl ortaklığı; Hosea çetenin bütün geleceğini en çok senin ellerine emanet ediyor.'
          : arthurHoseaScore > 100
            ? 'Sadece akıl hocası ve öğrencisi değil, birbirinin açığını sessizce kapatan iki yakın dost gibisiniz.'
            : 'Hosea sana silah çekmeden önce düşünmeyi öğretiyor. Tedbirli ve planlı adımlar aranızdaki bağı sağlamlaştırıyor.',
      trendHint: `${hoseaChoices} bölümde Hosea’nın yolu seçildi`,
    },
    {
      id: 'arthur-micah',
      fromId: 'arthur',
      toId: 'micah',
      score: arthurMicahScore,
      statusLabel: getRelationStatus(arthurMicahScore),
      dynamicNote:
        arthurMicahScore >= 120
          ? 'Eşine az rastlanır ölümüne bir yoldaşlık; biri namluyu doğrulttuğunda diğeri çoktan yanını kapatmış oluyor, tek kelime kibir ya da şüphe kalmadı.'
          : arthurMicahScore >= 100
            ? 'Aralarındaki üç yaşlık fark ve eski sürtüşmeler tamamen eridi; denk iki silah arkadaşı olarak omuz omuza çatışıyor, birbirine tam saygı duyuyorlar.'
            : micahChoices > 0
              ? 'Sert hamlelerine katıldığın için Micah seni kendi dengi bir ortak gibi görmeye başladı; ama bu yakınlık Hosea’yı rahatsız ediyor.'
              : 'Arthur içgüdüsel olarak Micah’a mesafe koyuyor. Üç yaşlık farka rağmen aralarındaki üslup rekabeti her gece hissediliyor.',
      trendHint: `${micahChoices} bölümde Micah’ın yolu seçildi`,
    },
    {
      id: 'dutch-hosea',
      fromId: 'dutch',
      toId: 'hosea',
      score: dutchHoseaScore,
      statusLabel: getRelationStatus(dutchHoseaScore),
      dynamicNote:
        dutchHoseaScore > 100
          ? 'Kurucu iki ortak hiç olmadığı kadar aynı çizgide; Dutch’ın ateşi Hosea’nın aklıyla kusursuz bir uyuma ulaştı.'
          : 'Çetenin gerçek dengesi: Dutch ateşi büyütür, Hosea ise rüzgarı ölçüp kampın yanmasını önler.',
      trendHint: 'Kurucu ortaklık · 1882',
    },
    {
      id: 'dutch-micah',
      fromId: 'dutch',
      toId: 'micah',
      score: dutchMicahScore,
      statusLabel: getRelationStatus(dutchMicahScore),
      dynamicNote:
        dutchMicahScore > 100
          ? 'Dutch artık Micah’ın hızına ve gözü karalığına sorgusuz güveniyor; ikili büyük hamlelerde tek ses gibi hareket ediyor.'
          : 'Dutch yeni gelen bu gözü kara tetikçinin hızından etkileniyor; fakat henüz ona tam güvenip planın merkezini bırakmıyor.',
      trendHint: `${instinctChoices} bölümde kendi içgüdünle denge kurdun`,
    },
    {
      id: 'hosea-micah',
      fromId: 'hosea',
      toId: 'micah',
      score: hoseaMicahScore,
      statusLabel: getRelationStatus(hoseaMicahScore),
      dynamicNote:
        hoseaMicahScore > 100
          ? 'İmkansız görünen barış sağlandı: Hosea’nın sabrı ile Micah’ın ateşi ortak hedef için uyum içinde çalışıyor.'
          : 'Kampın en gergin hattı. Hosea sessizlik ve sabır isterken Micah hızlı para ve barut kokusu arıyor.',
      trendHint: 'En yüksek riskli ilişki',
    },
  ];

  const individualCards: IndividualRelationCard[] = (['dutch', 'hosea', 'micah'] as MemberId[]).map(
    (id) => {
      const m = getMemberById(id);
      const pair = pairs.find((p) => p.fromId === 'arthur' && p.toId === id)!;
      return {
        member: m,
        score: pair.score,
        statusLabel: pair.statusLabel,
      };
    }
  );

  return { pairs, individualCards };
}

function getRelationToneGuidance(score: number): string {
  if (score >= 135) {
    return '100 üstü ÖLÜMÜNE YOLDAŞLIK — birbirinin cümlesini tamamlayan, bakışla anlaşan, ateşte ilk birbirini kollayan, ince mizahlı ve eşit kardeşlik';
  }
  if (score >= 115) {
    return '100 üstü KARDEŞTEN ÖTE — çok derin güven, gözü kapalı sırt kollama, samimi takılma, tam saygı ve sıfır kibir';
  }
  if (score >= 101) {
    return '100 üstü OLAĞANÜSTÜ BAĞ — standart sınırların ötesinde yakınlık, hızlı uyum, sıcak destek ve denk ortaklık';
  }
  if (score >= 80) return 'çok samimi, sırt sırta, denk ve yüksek saygılı';
  if (score >= 62) return 'sıcak, anlaşmaya yatkın';
  if (score >= 45) return 'ölçülü, iş odaklı';
  if (score >= 28) return 'soğuk, mesafeli, şüpheci';
  return 'sert, söz kesen, açık çatışma';
}

export function buildRelationsPromptSummary(pairs: RelationPair[]): string {
  const nameMap: Record<MemberId, string> = {
    arthur: 'Arthur',
    dutch: 'Dutch',
    hosea: 'Hosea',
    micah: 'Micah',
  };
  return pairs
    .map(
      (p) =>
        `${nameMap[p.fromId]}↔${nameMap[p.toId]}: ${p.score}/150 (${getRelationToneGuidance(p.score)})`
    )
    .join(' | ');
}

export interface MemberThought {
  speakerId: MemberId;
  targetId: MemberId;
  targetIsPlayer: boolean;
  score: number;
  statusLabel: string;
  thought: string;
  roleNote?: string;
}

export interface MemberThoughtsProfile {
  member: GangMember;
  roleId: string;
  thoughts: MemberThought[];
}

function getDirectedThoughtText(
  speakerId: MemberId,
  targetId: MemberId,
  score: number,
  micahChoicesCount: number,
  hoseaChoicesCount: number,
  dutchChoicesCount: number
): string {
  if (speakerId === 'arthur') {
    if (targetId === 'dutch') {
      if (score >= 125) {
        return 'Dutch konuştuğunda tek kelime şüphe duymuyorum. Sadece bizi büyüten lider değil; ateşin ortasında sırtımı yasladığım gerçek ortağım.';
      }
      if (score >= 101) {
        return 'Bana artık sadece yetiştirdiği genç gibi değil, masadaki eşit ortağı gibi bakıyor. Blackwater günü geldiğinde gözümüz kapalı birbirimizi koruyacağız.';
      }
      if (score >= 80) {
        return 'Sesindeki inanç koca kampı ayakta tutuyor. Zaman zaman hayalleri fazla büyüse de sözünün arkasında duracağını biliyorum.';
      }
      if (score >= 55) {
        return 'Büyük planlar kurmayı seviyor ama son kararlarda biraz fazla gaza basıyor gibi. Yine de gözüm onun işaretinde.';
      }
      return 'Son günlerde söyledikleriyle sahadaki gerçekler pek örtüşmüyor. Onu dinliyorum ama artık her sözünü iki kere tartıyorum.';
    }
    if (targetId === 'hosea') {
      if (score >= 125) {
        return 'Tek bir bakışımız haritadaki bütün açıkları çözmeye yetiyor. Bu çetede aklıma ve canıma en çok güvendiğim insan o.';
      }
      if (score >= 101) {
        return 'Bana sabrı ve sessizliği öğretmekle kalmadı; artık bir adım atmadan önce ilk onun yüzüne bakmam gerekmiyor, aynı anda aynı şeyi düşünüyoruz.';
      }
      if (score >= 80) {
        return 'Sesini hiç yükseltmeden kampın yangınını söndüren tek kişi. Silah çekmeden çözülen her işte onun aklı var.';
      }
      if (score >= 55) {
        return 'Bazen fazla temkinli davranıp bizi yavaşlattığını düşünsem de yaşının ve tecrübesinin hakkını veriyorum.';
      }
      return `Aldığım sert kararlar aramızı soğuttu${micahChoicesCount > 0 ? '; Micah’a yakın durmam onu iyice huzursuz ediyor' : ''}. Bakışlarında hayal kırıklığı var.`;
    }
    if (targetId === 'micah') {
      if (score >= 125) {
        return 'Başta barut fıçısı sandığım adam, şimdi en dar sokakta gözümü kırpmadan yanımda duran yoldaşım oldu. Birbirimizin hamlesini tek söz etmeden okuyoruz.';
      }
      if (score >= 101) {
        return 'Aramızdaki üç yaşlık gerginlik tamamen eridi. Aynı safta omuz omuza çatışırken birbirimize tam saygı duyan iki denk silah arkadaşıyız.';
      }
      if (score >= 80) {
        return 'Sivri ve sabırsız ama iş ciddiye bindiğinde eli titremiyor. Aynı tarafta durduğumuz sürece ondan daha hızlı destek bulmak zor.';
      }
      if (score >= 48) {
        return 'Hızlı ateş ediyor ve cesur, bunu inkar edemem. Yine de aceleciliği yüzünden başımızı gereksiz belaya sokmasından çekiniyorum.';
      }
      return 'Gülüşü de sabırsızlığı da tekin değil. Aramızda üç yaş bile yok ama sürekli üst perdeden hamle yapmaya çalışması sinirimi bozuyor.';
    }
  }

  if (speakerId === 'dutch') {
    if (targetId === 'arthur') {
      if (score >= 125) {
        return 'Arthur benim sadece sağ kolum değil, bu çetenin omurgası. Onun durduğu yerde kurşun yağsa bile planım sarsılmaz.';
      }
      if (score >= 101) {
        return 'On dokuz yaşında olduğuna inanmak güç; olgunluğu ve sadakatiyle artık yanımda yürüyen tam denk bir lider ortağı.';
      }
      if (score >= 80) {
        return 'Büyüttüğüm en sağlam adam. Sözümü ikiletmeden durumu tartıyor; gelecekte bu kampı gözüm kapalı ona bırakabilirim.';
      }
      if (score >= 55) {
        return 'İyi bir nişancı ve sadık bir genç ama zaman zaman kendi başına buyruk kararlar verip çizgimden uzaklaşıyor.';
      }
      return 'Arthur son adımlarımda bana karşı fazla mesafeli duruyor. İçindeki inancı yeniden ateşlemem gerekecek.';
    }
    if (targetId === 'hosea') {
      if (score >= 101) {
        return 'Hosea ile yıllardır hiç olmadığımız kadar aynı frekanstayız; benim ateşim onun soğukkanlılığıyla kusursuz çalışıyor.';
      }
      if (score >= 70) {
        return 'Bazen fazla yavaş kalsa da eski dostumun uyardığı yerde mutlaka bir tuzak vardır. Onun aklı olmadan yola çıkmam.';
      }
      return 'Her adımı gereğinden fazla hesaplayıp ekibin hızını kesiyor; yine de eski hatırı için sesimi yükseltmiyorum.';
    }
    if (targetId === 'micah') {
      if (score >= 101) {
        return 'Micah’ın hızına ve gözü karalığına artık tam güveniyorum; büyük hamlelerde geri çekilmeyen nadir adamlardan.';
      }
      if (score >= 62) {
        return 'Yeni ama tehlikeli derecede istekli bir silah. Doğru yere yönlendirdiğim sürece Blackwater yolunda çok işimize yarayacak.';
      }
      return 'Ateşi yüksek ama dizginlenmeye muhtaç; Hosea’nın şüphelerini tamamen göz ardı edemiyorum.';
    }
  }

  if (speakerId === 'hosea') {
    if (targetId === 'arthur') {
      if (score >= 125) {
        return 'Arthur öğrettiğim her şeyi benden bile berrak görmeye başladı. Bu çete bir gün dağılmayacaksa bunu en çok onun aklına ve vicdanına borçlu olacak.';
      }
      if (score >= 101) {
        return 'Artık öğrencim değil, en güvendiğim akıl ortağım. Çetenin en zor gecelerinde bile tek bakışta ne yapacağımızı biliyoruz.';
      }
      if (score >= 80) {
        return 'Genç yaşına rağmen Dutch’ın ateşine kapılmadan etrafı okuyabiliyor. Sabrını koruduğu sürece sırtı yere gelmez.';
      }
      if (score >= 55) {
        return 'İyi niyetli ama zaman zaman aceleye veya sertliğe kapılıyor. Ona hala nefes alıp düşünmeyi hatırlatmam gerekiyor.';
      }
      return `Arthur benim yolumdan uzaklaşıp tehlikeli bir sertliğe kayıyor${micahChoicesCount > 0 ? '; Micah’la fazla yan yana yürümesi beni endişelendiriyor' : ''}.`;
    }
    if (targetId === 'dutch') {
      if (score >= 101) {
        return 'Dutch sonunda büyük hayalleriyle gerçekçi hesapları aynı masaya koymayı başardı. Eski günlerimizdeki gibi tek bir akıl gibiyiz.';
      }
      if (score >= 70) {
        return 'Büyük konuşmayı seviyor ama hala kulağını sözüme açık tutuyor. Kampı ayakta tutan denge de tam olarak bu.';
      }
      return 'Hırsı gözünü örtmeye başladı; freni bırakırsak hepimizi Blackwater kayalıklarına sürükleyecek.';
    }
    if (targetId === 'micah') {
      if (score >= 101) {
        return 'Yanılmışım demek zor ama Micah nihayet barutunu başıboş savurmak yerine ekibin planına uydurmayı öğrendi.';
      }
      if (score >= 55) {
        return 'Elini çabuk tuttuğu zaman işe yarıyor fakat kampın huzuru için onu hep göz önünde tutmak şart.';
      }
      return 'Kibrit gibi adam; barut fıçısının yanında gülümseyerek bekliyor. İlk fırsatta hepimizi ateşe atabilir.';
    }
  }

  // Micah's perspective — strictly peer-level toward Arthur (only 3 years older), NEVER patronizing!
  if (speakerId === 'micah') {
    if (targetId === 'arthur') {
      if (score >= 125) {
        return 'Arthur’la aramızda ne kibir kaldı ne kuşku. Kurşun yağarken ilk onun kanadını kapatırım, bilirim ki o da hiç düşünmeden benimkini kapatır. Öyle yoldaş zor bulunur.';
      }
      if (score >= 101) {
        return 'Aramızda zaten üç yaş var, baştaki saçma rekabeti gömdük. Arthur hem aklı çalışan hem eli hiç titremeyen denk bir ortak; onunla her baskına gözüm kapalı girerim.';
      }
      if (score >= 80) {
        return 'Arthur sandığımdan çok daha sağlam çıktı. Boş laf etmiyor, sert kararlarda geri adım atmıyor; tam aradığım türden bir silah arkadaşı.';
      }
      if (score >= 55) {
        return `Fena nişancı değil ama bazen fazla temkinli oynuyor${dutchChoicesCount + hoseaChoicesCount > micahChoicesCount ? ' ve yaşlıların sözüne gereğinden çok kulak asıyor' : ''}. Yine de sırtını dönmeyecek biri.`;
      }
      return 'Aynı yaş kuşağındayız ama fazla ağır kanlı ve şüpheci davranıyor. Her işin altına kural koyup durmasa sahada çok daha hızlı ilerleriz.';
    }
    if (targetId === 'dutch') {
      if (score >= 101) {
        return 'Dutch bu işin kitabını yazmış; onun büyük hedefleriyle benim hızım birleşince önümüzde duracak şerif tanımam.';
      }
      if (score >= 62) {
        return 'Liderliği güçlü ve büyük düşünüyor, tam benim kalemim. Yeter ki Hosea’nın korkaklığına takılıp kalmasın.';
      }
      return 'Güzel konuşuyor ama hala beni tam merkeze almıyor; kendimi kurşunla kanıtlamam gerekecek.';
    }
    if (targetId === 'hosea') {
      if (score >= 101) {
        return 'Yaşlı kurt plan kurarken boşuna nefes tüketmiyormuş; soğukkanlılığı bizim hızımıza beklenmedik bir zırh ekledi.';
      }
      if (score >= 55) {
        return 'Fazla kağıt kalem meraklısı ama tuzakları önceden sezdiğini kabul etmek lazım.';
      }
      return 'Her planı korkuyla törpülüyor; onun hızıyla beklersek Blackwater kasasını torunlarımız soyar.';
    }
  }

  return 'Kamp ateşinin etrafında birbirimizi tartmaya devam ediyoruz.';
}

export function computeGangThoughts(
  assignments: Record<MemberId, RoleAssignment>,
  scenes: StoryScene[],
  choicesByScene: Record<string, string>,
  customResponsesByScene: Record<string, CustomChoiceResponse>
): MemberThoughtsProfile[] {
  const { pairs } = computeCampRelations(
    assignments,
    scenes,
    choicesByScene,
    customResponsesByScene
  );

  let micahChoicesCount = 0;
  let hoseaChoicesCount = 0;
  let dutchChoicesCount = 0;

  for (const scene of scenes) {
    const pickedId = choicesByScene[scene.id];
    const choice = scene.choices.find((c) => c.id === pickedId);
    if (!choice) continue;
    if (choice.pathLabel === "Micah'ın Yolu") micahChoicesCount += 1;
    if (choice.pathLabel === "Hosea'nın Yolu") hoseaChoicesCount += 1;
    if (choice.pathLabel === "Dutch'ın Yolu") dutchChoicesCount += 1;
  }

  function findPair(a: MemberId, b: MemberId): RelationPair {
    return (
      pairs.find(
        (p) => (p.fromId === a && p.toId === b) || (p.fromId === b && p.toId === a)
      ) ?? pairs[0]
    );
  }

  const orderedIds: MemberId[] = ['arthur', 'dutch', 'hosea', 'micah'];

  return orderedIds.map((speakerId) => {
    const member = getMemberById(speakerId);
    const otherIds = orderedIds.filter((id) => id !== speakerId);

    const thoughts: MemberThought[] = otherIds.map((targetId) => {
      const pair = findPair(speakerId, targetId);
      const targetMember = getMemberById(targetId);
      const targetRoleId = assignments[targetId].roleId;

      let roleNote: string | undefined;
      if (targetMember.cautionRoleIds.includes(targetRoleId)) {
        roleNote = `${targetMember.name.split(' ')[0]} şu an riskli bir rolde olduğu için (${targetId === 'micah' ? 'lider/diplomatlık' : 'uygunsuz görev'}) kamp içi gerginlik artıyor.`;
      } else if (targetMember.recommendedRoleIds.includes(targetRoleId) && pair.score >= 80) {
        roleNote = `Kamptaki görevi karakteriyle tam uyuştuğu için aradaki güveni güçlendiriyor.`;
      }

      return {
        speakerId,
        targetId,
        targetIsPlayer: targetId === 'arthur',
        score: pair.score,
        statusLabel: pair.statusLabel,
        thought: getDirectedThoughtText(
          speakerId,
          targetId,
          pair.score,
          micahChoicesCount,
          hoseaChoicesCount,
          dutchChoicesCount
        ),
        roleNote,
      };
    });

    return {
      member,
      roleId: assignments[speakerId].roleId,
      thoughts,
    };
  });
}

