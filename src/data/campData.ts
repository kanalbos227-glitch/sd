import {
  BlackwaterApproach,
  CampRole,
  GangMember,
  MemberId,
  PersistedCampState,
} from '../types/story';

export const HERO_CAMP_IMAGE = '/src/assets/images/hero_camp_1882_1798249527433.jpg';

export const GANG_MEMBERS: GangMember[] = [
  {
    id: 'arthur',
    name: 'Arthur Morgan',
    nickname: 'Genç Kan',
    birthYear: 1863,
    age1899: 36,
    age1882: 19,
    joinDateLabel: 'Eylül 1877',
    joinAgeLabel: '14 yaşında · İlk yetiştirilen üye',
    joinSummary:
      'Sokaklarda tek başına kaldığı günlerde Dutch ve Hosea tarafından bulundu; okumayı da nişancılığı da burada öğrendi.',
    joinStory:
      'Annesini küçük yaşta kaybettikten ve suçlu babası Lyle Morgan’la zorlu geçen çocukluğunun ardından 1877 Eylülünde henüz on dört yaşındayken sokaklarda tek başına hayatta kalmaya çalışıyordu. Bir akşam ahır arkasında ateş yakmaya uğraşırken Dutch ve Hosea onu fark etti. Dutch ona kalacak bir çadır ve bir aile fikri verdi, Hosea ise eline ilk defterini tutuşturup okuma yazmayı ve etrafı sessizce ölçmeyi öğretti.',
    pastEvents: [
      {
        dateLabel: 'Eylül 1877',
        title: 'İlk Defter ve İlk Altıpatlar',
        detail:
          'Kampa kabul edildiği ilk hafta Hosea’dan okuma yazma ve not tutmayı, Dutch’tan at terbiyesi ve nişan almayı öğrenmeye başladı.',
      },
      {
        dateLabel: '1879 Sonbaharı',
        title: 'Kettering Köprüsü Koruma Ateşi',
        detail:
          'On altı yaşındayken Kettering çıkışında takipçilerin atlarını oyalayıp Dutch ile Hosea’nın ganimetle köprüyü geçmesini tek başına sağladı.',
      },
      {
        dateLabel: '1881 Kışı',
        title: 'Kar Fırtınasında Kayıp Erzak Arabası',
        detail:
          'Tipi altında izi silinen erzak vagonunu üç gün tek başına takip edip kampı kış ortasında açlıktan kurtardı.',
      },
    ],
    portraitUrl: '/assets/aistudio/image_c1f1d68e.png',
    archetype: 'Baş Anlatıcı ve Güvenilir Sağ Kol',
    summary:
      'Henüz on dokuz yaşında ama sırtında sokakların ve soğuk gecelerin ağırlığını taşıyor. Dutch onu bir baba gibi görüp yetiştiriyor, Hosea ise ona kalem tutmayı ve susup dinlemeyi öğretiyor.',
    arthurNote:
      'Ellerim hala biraz aceleci ama gözlerim artık eskisinden daha çabuk ölçüyor. Dutch büyük bir şeyden bahsediyor; Hosea ise önce ateşin sönmemesini söylüyor.',
    campfireQuote:
      '“Bu tepeden bakınca Blackwater ışıkları sadece para gibi parlıyor. Oysa yakına inince her ışığın arkasında bir şerif var.”',
    traits: ['Gözlemci', 'Sadık', 'Hızlı Öğrenen', 'İnatçı'],
    recommendedRoleIds: ['enforcer', 'scout', 'quartermaster'],
    cautionRoleIds: ['leader'],
    defaultRoleId: 'enforcer',
    defaultDutyNote: 'Kamp çevresinin emniyeti, gece nöbeti ve Blackwater yolunun sessiz takibi.',
    relationships: [
      { targetName: 'Dutch', dynamic: 'Usta-çırak ve derin bir aile bağı; Dutch’ın her cümlesini tartıyor.' },
      { targetName: 'Hosea', dynamic: 'Sesini yükseltmeden öğreten tek akıl hocası.' },
      { targetName: 'Micah', dynamic: 'İlk günden beri gözünün tutmadığı, sabırsız ve tehlikeli bir yabancı.' },
    ],
  },
  {
    id: 'dutch',
    name: 'Dutch van der Linde',
    nickname: 'Hatip',
    birthYear: 1855,
    age1899: 44,
    age1882: 27,
    joinDateLabel: 'İlkbahar 1876',
    joinAgeLabel: '21 yaşında · Kurucu',
    joinSummary:
      'Chicago yolundaki bir handa Hosea ile birbirini soymaya çalışırken çetenin temelini attı.',
    joinStory:
      '1876 ilkbaharında henüz yirmi bir yaşındayken Chicago’ya giden taşra yolunda Hosea Matthews ile karşılaştı. İkisi de aynı gece birbirinin cep saatini ve çantasını çalmaya çalışırken yakalandı; kavga etmek yerine kahkaha atıp ortak olmaya karar verdiler. Dutch’ın büyük idealleri ve ikna gücü, çeteyi sıradan bir haydut grubundan “özgür kanunsuzlar” kardeşliğine dönüştürdü.',
    pastEvents: [
      {
        dateLabel: 'İlkbahar 1876',
        title: 'Chicago Yolu Kavşağı Anlaşması',
        detail:
          'Birbirini soymaya çalışan iki açıkgöz, sabaha kadar kamp ateşinde konuşup Van der Linde ortaklığının ilk sözünü verdi.',
      },
      {
        dateLabel: '1879 Sonbaharı',
        title: 'Kettering Bankası Vurgunu',
        detail:
          'Ohio’da tek kurşun sıkmadan üç bin doların üzerinde altın ve tahville çıkarak çetenin adını ilk kez duyurdu.',
      },
      {
        dateLabel: '1882 Yaz Sonu',
        title: 'Blackwater Hedefinin Seçilmesi',
        detail:
          'Batı sınırına indiklerinde feribot iskelelerindeki yüksek nakit trafiğini görüp tüm ekibi sırt tepesine topladı.',
      },
    ],
    portraitUrl: '/assets/aistudio/image_b063c3ff.png',
    archetype: 'Kurucu Lider ve Fikir Babası',
    summary:
      'Yirmi yedi yaşında karizması ve keskin diliyle çevresindekileri bir arada tutuyor. Henüz acımasızlaşmamış; özgürlük, onur ve yeni bir düzen hayali kampın ateşini diri tutuyor.',
    arthurNote:
      'Dutch konuştuğunda dört kişilik bir kamp bile koca bir ordu gibi hissediliyor. Sorun şu ki bazen o hayalin bedelini hesaplarken gözleri parlıyor.',
    campfireQuote:
      '“Acelemiz yok, Arthur. Şimdilik dinleneceğiz. Ama Blackwater günü geldiğinde dünyaya kimin hür olduğunu göstereceğiz.”',
    traits: ['Karizmatik', 'İkna Edici', 'Hırslı', 'Korumacı'],
    recommendedRoleIds: ['leader', 'diplomat'],
    cautionRoleIds: ['gunslinger'],
    defaultRoleId: 'leader',
    defaultDutyNote: 'Çete içi disiplini sağlamak, büyük planın çerçevesini çizmek ve morali yüksek tutmak.',
    relationships: [
      { targetName: 'Arthur', dynamic: 'En güvendiği genç adam; onun omuzlarına gelecekteki liderliği bırakmaya hazır.' },
      { targetName: 'Hosea', dynamic: 'Eski dostu ve tek dengeleyici sesi; fikir ayrılıklarında bile ona saygı duyuyor.' },
      { targetName: 'Micah', dynamic: 'Gözü kara cesaretini ilginç buluyor ama Hosea’nın uyarılarını da duyuyor.' },
    ],
  },
  {
    id: 'hosea',
    name: 'Hosea Matthews',
    nickname: 'Tilki',
    birthYear: 1844,
    age1899: 55,
    age1882: 38,
    joinDateLabel: 'İlkbahar 1876',
    joinAgeLabel: '32 yaşında · Kurucu Ortak',
    joinSummary:
      'Chicago yolunda genç Dutch’la denk geldikten sonra kaba kuvveti akıl ve kılık değiştirmeyle dengeleyen kurucu ortak oldu.',
    joinStory:
      '1876 yılında otuz iki yaşındayken tiyatro dolandırıcılığı ve sahte tapu işleriyle tek başına dolaşıyordu. Chicago yakınlarındaki handa kendisinden on bir yaş küçük Dutch’ın kendi cebine uzandığını fark edince onu terslemek yerine masasına oturttu. O gece kurulan ortaklıkta işin hesap kitap, istihbarat ve silahsız kaçış tarafını üstlendi.',
    pastEvents: [
      {
        dateLabel: 'İlkbahar 1876',
        title: 'Kurucu Ortaklığın İlanı',
        detail:
          'Dutch’ın kontrolsüz öfkesini ve cüretini büyük soygun planlarına yönlendiren akıl hocası haline geldi.',
      },
      {
        dateLabel: '1878 Yazı',
        title: 'St. Louis Tiyatro ve Hisse Oyunu',
        detail:
          'Kendini demiryolu müfettişi diye tanıtıp zengin tüccarlara sahte arazi hisseleri satarak ekibin ilk atlarını aldı.',
      },
      {
        dateLabel: '1880 İlkbaharı',
        title: 'Deer Creek Kuşatmasından Tek Kurşunsuz Çıkış',
        detail:
          'Kampı basan iki eyalet şerifini gezgin vaiz rolüyle yanılıp tüm ekibi at sırtında sessizce öbür vadiye geçirdi.',
      },
    ],
    portraitUrl: '/assets/aistudio/image_17014acd.png',
    archetype: 'Baş Stratejist ve Usta Dolandırıcı',
    summary:
      'Otuz sekiz yaşında çetenin en tecrübeli ismi. Silah patlamadan çözülebilen her işi kaba kuvvete tercih eder. Blackwater planının en kritik açıklarını herkesten önce o görüyor.',
    arthurNote:
      'Hosea eline kalemi alıp haritaya baktığında koca bir kasaba bir anda satranç tahtasına dönüyor. Dutch’ı yavaşlatabilen tek kişi o.',
    campfireQuote:
      '“İyi soygun gürültüyle değil, kimse cüzdanının eksildiğini anlamadan atlara binildiğinde biter.”',
    traits: ['Soğukkanlı', 'Zeki', 'Sabırlı', 'Tedbirli'],
    recommendedRoleIds: ['strategist', 'diplomat', 'quartermaster'],
    cautionRoleIds: ['gunslinger'],
    defaultRoleId: 'strategist',
    defaultDutyNote: 'Defter tutmak, kasaba dedikodularını toplamak ve çıkış rotalarını hesaplamak.',
    relationships: [
      { targetName: 'Dutch', dynamic: 'Ateşi harlayan ortakla onu kontrol altında tutan aklın dengesi.' },
      { targetName: 'Arthur', dynamic: 'Genç Arthur’da kendi gençliğinden daha dürüst bir irade görüyor.' },
      { targetName: 'Micah', dynamic: 'Gereksiz risk alan her adam gibi Micah’ı kamptan uzak tutmak istiyor.' },
    ],
  },
  {
    id: 'micah',
    name: 'Micah Bell',
    nickname: 'Kızıl Yılan',
    birthYear: 1860,
    age1899: 39,
    age1882: 22,
    joinDateLabel: 'Ağustos 1882',
    joinAgeLabel: '22 yaşında · En yeni üye (2 ay önce)',
    joinSummary:
      'Calloway Hanı baskınında Dutch’ın yanını kollayarak iki ay önce kampa girdi; hızlı tetiğiyle kendine yer açtı.',
    joinStory:
      'Kampın en yeni yüzü olarak 1882 Ağustosunda ekibe dahil oldu. Babasından kalan kanunsuz şöhretle tek başına gezerken kuzey sınırındaki Calloway Hanı’nda beş ödül avcısının ortasında kalan Dutch’ın yanına sırtını dayayıp iki altıpatlarla yolu açtı. Hosea’nın bütün temkinli uyarılarına rağmen Dutch bu gözü kara hızı ödüllendirip onu Blackwater sırtındaki kampa getirdi.',
    pastEvents: [
      {
        dateLabel: 'Ağustos 1882',
        title: 'Calloway Hanı Çatışması',
        detail:
          'Pusu altındaki Dutch’a sırtını verip beş ödül avcısını saniyeler içinde dağıtarak çeteye giriş biletini aldı.',
      },
      {
        dateLabel: 'Eylül 1882',
        title: 'Nehir Kıyısı Posta Arabası Baskını',
        detail:
          'Katılışının üçüncü haftasında tek başına yüklü bir posta arabasını soydu; iyi para getirdi ama kasaba devriyesini alarma geçirdi.',
      },
      {
        dateLabel: 'Ekim 1882',
        title: 'Blackwater Tepesinde İlk Büyük Sabırsızlık',
        detail:
          'İki aydır beklediği büyük soygun için kamp ateşinde fırsat kolluyor; üç yaş küçük Arthur’u dengi bir rakip veya ortak olarak ölçüyor.',
      },
    ],
    portraitUrl: '/assets/aistudio/image_e9348dee.png',
    archetype: 'Yeni Katılan Tetikçi ve Sabırsız Öncü',
    summary:
      'Yirmi iki yaşında bile gözü dönmüş bir nişancı. Çeteye yeni katıldığı için kendini kanıtlama derdinde. Dinlenme aşaması onu sıkıyor; bir an önce barut kokusu ve hızlı para istiyor.',
    arthurNote:
      'Micah’ın gülüşü kamp ateşinden değil, soğuk namlunun ucundan geliyor. Gözüm hep onun eyer çantasında ve elinin gittiği yerde.',
    campfireQuote:
      '“Ne zamana kadar bu kayalıkta fasulye yiyip vapuru izleyeceğiz? Blackwater uyurken girip almak bir saat sürer.”',
    traits: ['Hızlı Silah', 'Acımasız', 'Sabırsız', 'Kışkırtıcı'],
    recommendedRoleIds: ['gunslinger', 'scout'],
    cautionRoleIds: ['leader', 'diplomat', 'quartermaster'],
    defaultRoleId: 'gunslinger',
    defaultDutyNote: 'Silah bakımı, dış çevre devriyesi ve sadece acil durumda devreye girecek ateş desteği.',
    relationships: [
      { targetName: 'Dutch', dynamic: 'Liderin kulağına büyük ama tehlikeli fikirler fısıldayarak yer edinmeye çalışıyor.' },
      { targetName: 'Arthur', dynamic: 'Arthur’la aralarında yalnızca üç yaş var; denk iki silah arkadaşı olarak yöntemleri çatışsa da küçümsemeden sert bir rekabet yürütüyor.' },
      { targetName: 'Hosea', dynamic: 'Yaşlı tilkinin planlarını “fazla yumuşak” buluyor.' },
    ],
  },
];

export interface GangChronologyEvent {
  id: string;
  dateLabel: string;
  location: string;
  title: string;
  involvedNames: string;
  summary: string;
}

export const GANG_CHRONOLOGY: GangChronologyEvent[] = [
  {
    id: 'chron-1876-chicago',
    dateLabel: 'İlkbahar 1876',
    location: 'Chicago Yolu',
    title: 'İki Kurucunun Birbirini Soymaya Çalıştığı Gece',
    involvedNames: 'Dutch (21) · Hosea (32)',
    summary:
      'Dutch van der Linde ile Hosea Matthews aynı handa birbirinin cep saatini çalmaya çalışırken yakalandı. Kavga yerine kahkahayla biten o akşam, çetenin kuruluş sözü verildi.',
  },
  {
    id: 'chron-1877-arthur',
    dateLabel: 'Eylül 1877',
    location: 'Batı Sınırı Ahırları',
    title: 'On Dört Yaşındaki Arthur Morgan’ın Bulunması',
    involvedNames: 'Arthur (14) · Dutch (22) · Hosea (33)',
    summary:
      'Sokaklarda tek başına hayatta kalmaya çalışan Arthur kampa kabul edildi. Dutch ona sığınak ve silah eğitimi, Hosea ise ilk çizim defteri ile okuma yazma verdi.',
  },
  {
    id: 'chron-1878-stlouis',
    dateLabel: '1878 – 1879',
    location: 'St. Louis & Kettering, Ohio',
    title: 'Sahte Arazi Senetleri ve İlk Büyük Banka İşi',
    involvedNames: 'Hosea · Dutch · Arthur',
    summary:
      'St. Louis’de sahte demiryolu hisseleriyle kazanılan parayla ilk sağlam atlar alındı; ardından Kettering’den tek kurşun atmadan çıkılarak adları ilk kez eyalet gazetelerine düştü.',
  },
  {
    id: 'chron-1880-deercreek',
    dateLabel: 'İlkbahar 1880',
    location: 'Deer Creek Vadisi',
    title: 'Şerif Kuşatmasından Tek Kurşunsuz Kaçış',
    involvedNames: 'Hosea · Dutch · Arthur',
    summary:
      'Kamp şafak vakti sarıldığında Hosea gezgin vaiz kılığıyla şerifleri yanlış vadiye yönlendirdi; üçlü tek fişek harcamadan eyalet sınırını aştı.',
  },
  {
    id: 'chron-1882-calloway',
    dateLabel: 'Ağustos 1882',
    location: 'Calloway Hanı',
    title: 'Micah Bell’in Pusu Altındaki Çeteye Katılışı',
    involvedNames: 'Micah (22) · Dutch (27)',
    summary:
      'Beş ödül avcısının ortasında kalan Dutch’a sırtını verip yolu açan Micah, Hosea’nın tüm kuşkularına rağmen kampa dördüncü üye olarak dahil edildi.',
  },
  {
    id: 'chron-1882-october',
    dateLabel: '14 Ekim 1882',
    location: 'Blackwater Üst Sırtları',
    title: 'Büyük Soygun Öncesi Dinlenme ve Hesaplaşma',
    involvedNames: 'Tüm Dörtlü (Arthur, Dutch, Hosea, Micah)',
    summary:
      'Eylül ayındaki gürültülü posta arabası soygunundan sonra kasaba devriyesi sıkılaştı. Dört kişi şimdi tepe kampında görev paylaşımı yapıp doğru anı kolluyor.',
  },
];

export const CAMP_ROLES: CampRole[] = [
  {
    id: 'leader',
    title: 'Çete Lideri',
    shortDesc: 'Son sözü söyler, morali ve yönü belirler.',
    campDuty: 'Akşam meclisini yönetir, anlaşmazlıkları yatıştırır ve büyük kararların sorumluluğunu taşır.',
    blackwaterImpact: 'Soygunun zamanlamasını ve kimin ne zaman geri çekileceğini tayin eder.',
    moraleDelta: 14,
    stealthDelta: 4,
    readinessDelta: 10,
    riskLevel: 'Orta',
  },
  {
    id: 'strategist',
    title: 'Planlayıcı ve Defterdar',
    shortDesc: 'Haritaları, zaman çizelgesini ve çıkış yollarını kurar.',
    campDuty: 'Kamp defterini tutar, erzak giderlerini hesaplar ve kasabadan gelen haberleri tartar.',
    blackwaterImpact: 'Blackwater liman ve banka çıkışlarını hatasızlaştırır, gereksiz çatışmayı azaltır.',
    moraleDelta: 6,
    stealthDelta: 16,
    readinessDelta: 15,
    riskLevel: 'Düşük',
  },
  {
    id: 'enforcer',
    title: 'Kamp Muhafızı ve Sağ Kol',
    shortDesc: 'Ağır işleri ve güvenlik düzenini üstlenir.',
    campDuty: 'Gece nöbeti tutar, kampın düzenli kalmasını sağlar ve gerginliği bastırır.',
    blackwaterImpact: 'İşler ters giderse çeteyi tek parça halinde atlara taşıyacak güvencedir.',
    moraleDelta: 10,
    stealthDelta: 6,
    readinessDelta: 12,
    riskLevel: 'Orta',
  },
  {
    id: 'scout',
    title: 'Öncü Gözcü',
    shortDesc: 'Kasaba yollarını, devriyeleri ve nehir kıyısını izler.',
    campDuty: 'Uzak sırtları tarar, şerif devriyelerinin saatlerini not eder ve kampı saklı tutar.',
    blackwaterImpact: 'Blackwater’daki nöbet değişimlerini ve gizli patikaları önceden ortaya çıkarır.',
    moraleDelta: 4,
    stealthDelta: 14,
    readinessDelta: 14,
    riskLevel: 'Orta',
  },
  {
    id: 'quartermaster',
    title: 'İkmal ve At Sorumlusu',
    shortDesc: 'Erzak, mühimmat, eyer ve atların bakımını yürütür.',
    campDuty: 'Atların nallarını, kuru gıdayı ve çadırların sağlamlığını kontrol altında tutar.',
    blackwaterImpact: 'Kaçış günü yorgun düşmeyecek atlar ve eksiksiz erzak sağlar.',
    moraleDelta: 12,
    stealthDelta: 8,
    readinessDelta: 11,
    riskLevel: 'Düşük',
  },
  {
    id: 'diplomat',
    title: 'İstihbarat ve Diplomasi',
    shortDesc: 'Kasabada dikkat çekmeden konuşup bilgi sızdırır.',
    campDuty: 'Han ve rıhtımda sıradan bir yolcu gibi dolaşıp değerli söylentileri toplar.',
    blackwaterImpact: 'Kasa taşıma gününü ve güvenlik açığını silah çekmeden öğrenir.',
    moraleDelta: 5,
    stealthDelta: 15,
    readinessDelta: 13,
    riskLevel: 'Orta',
  },
  {
    id: 'gunslinger',
    title: 'Tetikçi ve Ateş Desteği',
    shortDesc: 'Zor anlarda namluya sarılan sert güç.',
    campDuty: 'Silahların yağlanmasını sağlar ve tehlike anında dış hattı tutar.',
    blackwaterImpact: 'Çatışma çıkarsa caydırıcıdır; ancak dikkatsiz davranırsa tüm kasabayı uyandırır.',
    moraleDelta: -2,
    stealthDelta: -8,
    readinessDelta: 16,
    riskLevel: 'Yüksek',
  },
];

export const BLACKWATER_APPROACHES: BlackwaterApproach[] = [
  {
    id: 'rest_observe',
    title: 'Şimdilik Dinlen ve İzle',
    phaseLabel: 'Mevcut Dinlenme Aşaması',
    description:
      'Hiçbir hamle yapmadan iki hafta daha sırtta kalınır. Atlar güçlenir, kamp düzeni sağlamlaşır ve Blackwater’daki devriye saatleri uzaktan ezberlenir.',
    riskLabel: 'Düşük Risk',
    estimatedWindow: 'Sonbahar Sonu, 1882',
    requiredRoles: ['strategist', 'enforcer'],
    stealthModifier: 18,
    readinessModifier: 8,
  },
  {
    id: 'ferry_recon',
    title: 'Nehir Vapuru Sessiz Keşif',
    phaseLabel: 'İleri Planlama',
    description:
      'Hosea ve genç Arthur sivil kıyafetlerle iskeleye inip yük vagonu hareketlerini izler. Silah kullanılmaz; tek amaç kasa saatini doğrulamaktır.',
    riskLabel: 'Orta Risk',
    estimatedWindow: 'Sisli Şafak Saatleri',
    requiredRoles: ['strategist', 'scout', 'diplomat'],
    stealthModifier: 10,
    readinessModifier: 18,
  },
  {
    id: 'merchant_ledger',
    title: 'Tüccar Kasası Ön İncelemesi',
    phaseLabel: 'Masaüstü Taslak',
    description:
      'Dutch kasabadaki büyük tüccarlarla sohbet kurarken arka sokaktaki kasa odasının kilit düzeni not edilir. Sabır isteyen ama temiz bir çıkış vadeden plan.',
    riskLabel: 'Orta Risk',
    estimatedWindow: 'Pazar Haftası',
    requiredRoles: ['leader', 'diplomat', 'strategist'],
    stealthModifier: 12,
    readinessModifier: 15,
  },
  {
    id: 'stagecoach_diversion',
    title: 'Posta Arabası Saptırması',
    phaseLabel: 'Yüksek Gerilim Taslağı',
    description:
      'Micah’ın önerdiği gürültülü plan. Kasaba dışındaki köprüde şaşırtmaca çıkarıp güvenlik gücünü dağıtmayı hedefler. Hızlı para, büyük risk taşır.',
    riskLabel: 'Yüksek Risk',
    estimatedWindow: 'Yağmurlu Gece',
    requiredRoles: ['gunslinger', 'enforcer', 'scout'],
    stealthModifier: -12,
    readinessModifier: 22,
  },
];

export const ROLE_EVALUATIONS: Record<string, string> = {
  'arthur:enforcer': 'Genç Arthur’un omuzları güçlü, soğukkanlılığı yerinde. Kampın gerçek omurgası olur.',
  'arthur:scout': '19 yaşında keskin gözlü ve çevik; Blackwater sırtlarında gölge gibi hareket eder.',
  'arthur:quartermaster': 'Atlarla arası çok iyi ama sıcak bir anda cephede ona ihtiyaç duyabilirsiniz.',
  'arthur:leader': 'Uyarı: Arthur henüz 19 yaşında; Dutch hayattayken liderliği üstlenmesi kampta gerginlik yaratır.',
  'dutch:leader': 'Doğal yerini alır. Ses tonu bu dört kişilik küçük grubu aileye çevirir.',
  'dutch:diplomat': 'Kelimeleri ustaca kullanır; fakat liderlik koltuğu boş kalırsa disiplin zayıflayabilir.',
  'hosea:strategist': 'En dengeli karar. Blackwater öncesi tüm kör noktaları önceden yakalar.',
  'hosea:diplomat': 'Şehirli kılığında kimse ondan şüphelenmez; temiz istihbarat getirir.',
  'micah:gunslinger': 'Ateş gücü yüksek ama sabırsızlığı yüzünden gizlilik düşer. Dizginlenmesi gerekir.',
  'micah:scout': 'Hızlı ve tehlikeli; fakat yalnız kaldığında gereksiz kavga çıkarma ihtimali yüksektir.',
  'micah:leader': 'Uyarı: Micah’ın komutası çeteyi erkenden kana bulayabilir. Arthur ve Hosea güvenmez.',
  'micah:diplomat': 'Uyarı: İnce diplomasi Micah’a göre değil; konuşmaya başladığı yer çatışmayla biter.',
  'micah:quartermaster': 'Uyarı: Kamp kasasını veya erzak düzenini ona bırakmak büyük huzursuzluk yaratır.',
};

export function createDefaultState(): PersistedCampState {
  const assignments = {} as PersistedCampState['assignments'];
  for (const member of GANG_MEMBERS) {
    assignments[member.id] = {
      roleId: member.defaultRoleId,
      customNote: member.defaultDutyNote,
    };
  }
  return {
    assignments,
    choicesByScene: {},
    customChoicesByScene: {},
    customResponsesByScene: {},
    generatedScenes: [],
    journalEntries: [
      {
        id: 'prologue-1882',
        dateLabel: '14 Ekim 1882',
        title: 'Sırttaki İlk Kamp',
        body: 'Blackwater’ın ışıkları aşağıda nehir kıvrımının ötesinde parlıyor. Dutch acele etmememizi söyledi; şimdilik dinlenme aşamasındayız. Ateşin başında dört kişiyiz: Dutch, Hosea, yeni gelen Micah ve ben. On dokuz yaşımda ilk kez koca bir planın kıyısında duruyorum.',
        source: 'scene',
      },
    ],
    selectedApproachId: 'rest_observe',
    charterLocked: false,
    strongboxBalance: 142,
    supplyLevels: {
      food: 68,
      ammo: 54,
      medicine: 45,
      horseCare: 72,
    },
    scoutedLocationIds: ['loc-camp-ridge'],
  };
}

export function getMemberById(id: MemberId): GangMember {
  return GANG_MEMBERS.find((m) => m.id === id) ?? GANG_MEMBERS[0];
}

export function getRoleById(id: string): CampRole {
  return CAMP_ROLES.find((r) => r.id === id) ?? CAMP_ROLES[0];
}

export function getApproachById(id: string): BlackwaterApproach {
  return BLACKWATER_APPROACHES.find((a) => a.id === id) ?? BLACKWATER_APPROACHES[0];
}
