import { StoryScene } from '../types/story';

export const CUSTOM_CHOICE_ID = '__custom__';

export const STORY_SCENES: StoryScene[] = [
  {
    id: 'scene-dutch-fire',
    chapterNumber: 'Bölüm I',
    dateLabel: '14 Ekim 1882 · 1. Gün',
    title: 'Közlerin Başında: Dutch’ın Hayali',
    timeOfDay: 'Alacakaranlık',
    location: 'Blackwater Sırtındaki Kamp Ateşi',
    featuredMemberId: 'dutch',
    openingParagraphs: [
      'Rüzgar ovadan yükselip çadır bezlerini yokluyordu. Ateşin çıtırtısı içinde Dutch, siyah ceketinin yakasını kaldırıp elindeki sıcak teneke kupayı aşağıya, uzaktaki Blackwater ışıklarına doğru uzattı. Henüz yirmi yedi yaşındaydı; sesinde insanı bir anlığına yoksulluktan ve korkudan koparan bir sıcaklık vardı.',
      'Yanımda oturan on dokuz yaşındaki halimle çizmelerimin bağcığını sıkarken Dutch’ın neden herkesin gözünü bu kadar kolay yakaladığını düşündüm. Ama bu kez sözleri sadece bir macera değildi. Çete olarak ilk büyük sınavımız aşağıda, nehrin kıyısında uyuyordu.',
    ],
    dialogue: [
      {
        speaker: 'Dutch (27)',
        line: '“Dinle Arthur. Şimdilik ateşi küçük tutuyoruz, uyuyup güç topluyoruz. Ama o gün geldiğinde bir daha kimsenin kapısında dilenmeyeceğiz.”',
      },
      {
        speaker: 'Arthur (19)',
        line: '“Güzel söylüyorsun Dutch. Sadece o ışıklara inmeden önce herkesin kendi işini tam bilmesi gerekmez mi?”',
      },
    ],
    promptQuestion: 'Arthur olarak Dutch’a bu ilk akşam hangi yoldan karşılık verirsin?',
    choices: [
      {
        id: 'dutch-hosea',
        pathLabel: "Hosea'nın Yolu",
        label: '“Önce sessizce rollerimizi kesinleştirelim ve riskleri tartalım.”',
        sublabel: 'Tedbirli ve planlı · Gizlilik +9, Hazırlık +6',
        outcomeProse:
          'Dutch bir an durup gülümsedi ve omzuma hafifçe vurdu. “Hosea seni fazla erken eğitmiş evlat,” dedi ama itiraz etmedi. “Defteri çıkarın; bu gece kimin ne yapacağını konuşacağız.”',
        journalLine:
          'Hosea’nın öğrettiği gibi temkinli konuştum; Dutch’a önce herkesin kamptaki rolünü netleştirmemizi önerdim. Beklediğimden daha sakin dinledi.',
        moraleDelta: 5,
        stealthDelta: 9,
        readinessDelta: 6,
        trustTarget: 'hosea',
        trustDelta: 1,
      },
      {
        id: 'dutch-dutch',
        pathLabel: "Dutch'ın Yolu",
        label: '“Nereye gidersen gelirim Dutch, yeter ki bu hayal gerçek olsun.”',
        sublabel: 'İnanç ve cesaret · Moral +11, Hazırlık +5',
        outcomeProse:
          'Dutch’ın gözleri parladı. Kupanın içindeki kahveyi ateşe doğru kaldırıp “Bir aile gibi!” diye fısıldadı. Karşıdaki kayalıkta oturan Hosea ise sadece başını hafifçe sallayıp sessizce defterine bir çizgi çekti.',
        journalLine:
          'Dutch’ın hayaline omuz verdim. Kampın morali bir anda yükseldi ama Hosea’nın bakışlarından içimizde temkinli kalması gereken bir ses olduğunu hissettim.',
        moraleDelta: 11,
        stealthDelta: 1,
        readinessDelta: 5,
        trustTarget: 'dutch',
        trustDelta: 2,
      },
      {
        id: 'dutch-instinct',
        pathLabel: 'Kendi İçgüdün',
        label: '“Ben sözlere değil, atların ve silahların hazır olmasına bakarım.”',
        sublabel: 'Arthur’un kendi duruşu · Hazırlık +8, Gizlilik +4',
        outcomeProse:
          'Sözlerim ateşin üstünde kısa bir sessizlik yarattı. Dutch şaşkın ama saygılı bir bakış attı; Hosea ise bıyık altından güldü. “İşte benim tanıdığım Arthur,” dedi kısaca. “Fazla süs yok, sadece gerçek.”',
        journalLine:
          'İçgüdümün söylediğini dile getirdim: güzel sözler karın doyurmaz. Önce kendi gözümle görmeden hiçbir plana gönül vermeyeceğim.',
        moraleDelta: 4,
        stealthDelta: 4,
        readinessDelta: 8,
        trustTarget: 'arthur',
        trustDelta: 1,
      },
    ],
  },
  {
    id: 'scene-hosea-ledger',
    chapterNumber: 'Bölüm II',
    dateLabel: '14 Ekim 1882 · 1. Gün',
    title: 'Hosea’nın Defteri ve Uyarıları',
    timeOfDay: 'Gece Yarısı',
    location: 'Erzak Arabasının Arkası',
    featuredMemberId: 'hosea',
    openingParagraphs: [
      'Ateş közleşip herkes kendi battaniyesine çekilirken Hosea hâlâ gaz lambasının soluk ışığında küçük deri defterini dolduruyordu. Otuz sekiz yaşında olmasına rağmen yüzündeki ince çizgiler ona olduğundan daha olgun bir sükûnet veriyordu.',
      'Beni görünce kalemini yavaşça bıraktı. Aşağıdaki nehir kıvrımından bir vapurun uzaktan boğuk düdüğü duyuldu; Blackwater gece bile tamamen uyumuyordu.',
    ],
    dialogue: [
      {
        speaker: 'Hosea (38)',
        line: '“Dutch büyük resmi sever Arthur. Ama şerifin devriye saatini, çamurlu patikayı ve yorulan atın nalını bizim hesaplamamız gerekir.”',
      },
      {
        speaker: 'Hosea (38)',
        line: '“Söyle bakalım genç adam, bu dinlenme haftalarında neye öncelik vermeliyiz?”',
      },
    ],
    promptQuestion: 'Hosea’nın sorusuna hangi yoldan cevap verirsin?',
    choices: [
      {
        id: 'hosea-hosea',
        pathLabel: "Hosea'nın Yolu",
        label: '“İki hafta daha sessiz kalıp çıkış yollarını haritada ezberleyelim.”',
        sublabel: 'Sabır ve strateji · Gizlilik +10, Hazırlık +7',
        outcomeProse:
          'Hosea rahat bir nefes alıp haritada iki kuru dere yatağını işaretledi. “İyi soygun gürültüyle değil, sessiz dönüşle biter,” diye fısıldadı. “Umarım Dutch da senin kadar sabırlı kalır.”',
        journalLine:
          'Hosea ile tam mutabık kaldık: dinlenme aşamasını uzatıp Blackwater’ın arka dere yataklarını haritada işaretledik.',
        moraleDelta: 5,
        stealthDelta: 10,
        readinessDelta: 7,
        trustTarget: 'hosea',
        trustDelta: 2,
      },
      {
        id: 'hosea-dutch',
        pathLabel: "Dutch'ın Yolu",
        label: '“Fazla beklemek ruhumuzu söndürür; Dutch gibi büyük düşünelim.”',
        sublabel: 'Cesur hamle · Moral +9, Hazırlık +7',
        outcomeProse:
          'Hosea gözlüğünü çıkarıp uzun uzun bana baktı. “Dutch’ın sesi sende de yankılanıyor evlat,” dedi yorgun bir tebessümle. “Peki, ama büyük oynarken arkandaki kapıyı açık bırakmayı unutma.”',
        journalLine:
          'Hosea’ya karşı Dutch’ın heyecanını savundum. Hosea beni azarlamadı ama temkinli bakışlarını kolay kolay unutamayacağım.',
        moraleDelta: 9,
        stealthDelta: -2,
        readinessDelta: 7,
        trustTarget: 'dutch',
        trustDelta: 2,
      },
      {
        id: 'hosea-instinct',
        pathLabel: 'Kendi İçgüdün',
        label: '“Önce Micah’ın gözünü neyin bu kadar döndürdüğünü anlayalım.”',
        sublabel: 'Arthur’un kendi şüphesi · Gizlilik +7, Moral +4',
        outcomeProse:
          'Hosea kaşlarını hafifçe kaldırıp elindeki kalemi defterin kenarına tıklattı. “Aynı şeyi ben de düşünüyordum,” dedi kısık sesle. “O çocuk ateşle oynuyor. Gözün üzerinden ayrılmasın.”',
        journalLine:
          'Planı bir kenara bırakıp Micah konusunu açtım. Hosea’nın da benimle aynı huzursuzluğu taşıdığını görmek içimi biraz rahatlattı.',
        moraleDelta: 4,
        stealthDelta: 7,
        readinessDelta: 5,
        trustTarget: 'arthur',
        trustDelta: 1,
      },
    ],
  },
  {
    id: 'scene-micah-rumor',
    chapterNumber: 'Bölüm III',
    dateLabel: '15 Ekim 1882 · 2. Gün',
    title: 'Gölgedeki Yabancı: Micah’ın Teklifi',
    timeOfDay: 'Öğleden Sonra',
    location: 'Sırtın Doğu Yamacı',
    featuredMemberId: 'micah',
    openingParagraphs: [
      'Öğle sıcağında kampın biraz uzağında silah temizleyen Micah bana doğru baktı. Yirmi iki yaşında, hızlı ellere ve huzursuz gözlere sahip bir adamdı. Dinlenme aşaması başladığından beri en çok o homurdanıyordu.',
      'Elindeki yağlı bezi bırakmadan gülümsedi; bu gülümsemenin altında sabırsızlıktan çok bir meydan okuma vardı.',
    ],
    dialogue: [
      {
        speaker: 'Micah (22)',
        line: '“İskelede haftada bir para dolu posta arabası duruyor Morgan. Dutch’a söyleyelim de iki gün içinde işimizi bitirelim. Bu otları izleyerek zengin olunmaz.”',
      },
    ],
    promptQuestion: 'Micah’ın aceleci teklifine hangi yoldan karşılık verirsin?',
    choices: [
      {
        id: 'micah-hosea',
        pathLabel: "Hosea'nın Yolu",
        label: '“Konuşmadan önce o söylentiyi Hosea ile sessizce doğrulayacağız.”',
        sublabel: 'Soğukkanlı kontrol · Gizlilik +8, Hazırlık +6',
        outcomeProse:
          'Micah burnundan soluyup bezini dizine çarptı. “İhtiyar ne isterse öyle olsun,” diye mırıldandı. Gerilimi tırmandırmadan dizginleri elime almış oldum; nehirdeki arabayı kendimiz teyit edecektik.',
        journalLine:
          'Micah’ın lafına kapılmadım; Hosea’nın yöntemiyle hareket edip posta arabası söylentisini önce sessizce araştırma kararı aldım.',
        moraleDelta: 3,
        stealthDelta: 8,
        readinessDelta: 6,
        trustTarget: 'hosea',
        trustDelta: 1,
      },
      {
        id: 'micah-dutch',
        pathLabel: "Dutch'ın Yolu",
        label: '“Bunu akşam ateşinde Dutch’a aç; karar hepimizin ortak kararı olur.”',
        sublabel: 'Liderlik ve meclis · Moral +8, Hazırlık +5',
        outcomeProse:
          'Micah’ın gözlerinde kısa bir kıvılcım çaktı. “Güzel. Dutch işten anlayan adam,” deyip ayağa kalktı. Bu konunun akşam meclisine taşınması gerilimi bir anlığına erteledi ama Dutch’ın kulağına da erken bir ateş düşürdü.',
        journalLine:
          'Micah’ın teklifini kesip atmadım, Dutch’ın önüne getirmesini söyledim. Birlik korundu ama acelecilik tohumu çoktan atıldı.',
        moraleDelta: 8,
        stealthDelta: 0,
        readinessDelta: 5,
        trustTarget: 'dutch',
        trustDelta: 1,
      },
      {
        id: 'micah-instinct',
        pathLabel: 'Kendi İçgüdün',
        label: '“Bu kampta benden ve Hosea’dan habersiz tek el ateş edilmeyecek.”',
        sublabel: 'Arthur’un kesin sınırı · Gizlilik +9, Moral +2',
        outcomeProse:
          'Bir adım öne çıktım; aramızda birkaç karış mesafe kaldı. Micah’ın sırıtışı bir anda söndü. “Sakin ol kovboy,” deyip başını çevirdi. O an aramızda kolay kolay yıkılmayacak bir duvar örüldü.',
        journalLine:
          'İçgüdüm bana Micah’a erken sınır çekmemi söyledi. Aramız buz kesti ama kampın huzuru için bu tavrı koymak zorundaydım.',
        moraleDelta: 2,
        stealthDelta: 9,
        readinessDelta: 4,
        trustTarget: 'micah',
        trustDelta: -1,
      },
    ],
  },
  {
    id: 'scene-blackwater-lights',
    chapterNumber: 'Bölüm IV',
    dateLabel: '15 Ekim 1882 · 2. Gün',
    title: 'Akşam Keşfi: Blackwater Işıkları',
    timeOfDay: 'Gün Batımı',
    location: 'Büyük Ova Uçurumu',
    featuredMemberId: 'arthur',
    openingParagraphs: [
      'Günün sonunda dördümüz de uçurumun kenarına yaklaştık. Altımızda uzanan nehir gün batımının bakır rengini yansıtıyor, Blackwater’daki dükkan ve iskele lambaları birer birer yanıyordu.',
      'Henüz ortada ne kesin bir soygun tarihi ne de çekilmiş bir silah vardı. Ama 1882 yılının bu sakin akşamında, dört kişinin vereceği kararların gelecek yılları çizeceğini ilk kez bu kadar açık hissettim.',
    ],
    dialogue: [
      {
        speaker: 'Dutch (27)',
        line: '“Evet Arthur... Dinlenmek için son günlerimiz. Defterine ne yazacaksın?”',
      },
    ],
    promptQuestion: 'Dinlenme aşamasını hangi kararla kapatırsın?',
    choices: [
      {
        id: 'bw-hosea',
        pathLabel: "Hosea'nın Yolu",
        label: '“Blackwater bekleyebilir; önce silahsız ve sessiz keşfimizi yapalım.”',
        sublabel: 'Düşük riskli hazırlık · Gizlilik +10, Hazırlık +8',
        outcomeProse:
          'Hosea hemen kabul etti, Dutch ise gözlerini kısarak onayladı. “Yavaş ve temiz,” dedi. Aşağıdaki ışıklar artık aceleci bir hayal değil, sabırla okunacak bir harita gibi duruyordu.',
        journalLine:
          'Hosea’nın yolunu seçtik: silah çekmeden, sessiz ve dikkatli bir ön keşif yapana kadar kampta beklemeye devam edeceğiz.',
        moraleDelta: 6,
        stealthDelta: 10,
        readinessDelta: 8,
        trustTarget: 'hosea',
        trustDelta: 2,
      },
      {
        id: 'bw-dutch',
        pathLabel: "Dutch'ın Yolu",
        label: '“Bu gece dördümüz de söz verelim: büyük gün geldiğinde geri adım yok.”',
        sublabel: 'Yüksek moral ve hırs · Moral +13, Hazırlık +6',
        outcomeProse:
          'Dutch gülümseyip şapkasını göğsüne koydu. “İşte benim ailem!” diye yükseltti sesini. Rüzgar eserken Micah bile sırıtarak başını salladı. Hosea sadece omuz silkip aşağıya, karanlığa bakan nehre gözlerini dikti.',
        journalLine:
          'Dutch’ın yoluyla moralimizi zirveye taşıdık. Dördümüz de Blackwater için sözleştik; ama içimde hâlâ sessiz bir ihtiyat duruyor.',
        moraleDelta: 13,
        stealthDelta: -2,
        readinessDelta: 6,
        trustTarget: 'dutch',
        trustDelta: 2,
      },
      {
        id: 'bw-instinct',
        pathLabel: 'Kendi İçgüdün',
        label: '“Kimse kimseye körü körüne uymasın; herkes kendi gözünü açık tutsun.”',
        sublabel: 'Bağımsız sağduyu · Hazırlık +9, Gizlilik +6',
        outcomeProse:
          'Ateşin ışığında tek tek yüzlerine baktım. “Ne hayal peşinde koşalım ne de korkup saklanalım,” dedim. “Hazır olduğumuzu hissettiğim gün ineriz.” Ne Dutch itiraz etti ne Hosea; Micah ise bir şey söylemeden karanlığa karıştı.',
        journalLine:
          'Kendi içgüdümle konuştum: bu çetenin hayatta kalması tek bir sese değil, hepimizin aklını başında tutmasına bağlı.',
        moraleDelta: 7,
        stealthDelta: 6,
        readinessDelta: 9,
        trustTarget: 'arthur',
        trustDelta: 2,
      },
    ],
  },
];
