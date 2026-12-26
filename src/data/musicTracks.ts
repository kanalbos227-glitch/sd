export type TrackStyle = 'western_guitar' | 'folk' | 'piano' | 'cinematic' | 'combat' | 'chill';

export interface MusicTrack {
  id: string;
  title: string;
  mood: string;
  durationLabel: string;
  style: TrackStyle;
  audioUrl: string;
}

export interface AmbientSoundDef {
  id:
    | 'wind_plains'
    | 'wind_blizzard'
    | 'campfire'
    | 'rain'
    | 'thunder'
    | 'crickets'
    | 'river'
    | 'gunfight'
    | 'hooves'
    | 'tense_pulse';
  label: string;
  desc: string;
  defaultVolume: number;
  audioUrl?: string;
}

export type AmbientId = AmbientSoundDef['id'];

export const AMBIENT_SOUNDS: AmbientSoundDef[] = [
  {
    id: 'wind_plains',
    label: 'Ova Rüzgarı',
    desc: 'Geniş düzlüklerde esen gerçek açık arazi rüzgar kaydı',
    defaultVolume: 0.44,
    audioUrl: '/audio/ambient/wind-plains.mp3',
  },
  {
    id: 'campfire',
    label: 'Kamp Ateşi',
    desc: 'Gerçek odun çıtırtısı ve harlı kamp koru kaydı',
    defaultVolume: 0.5,
    audioUrl: '/audio/ambient/campfire.mp3',
  },
  {
    id: 'wind_blizzard',
    label: 'Dağ Fırtınası',
    desc: 'Yüksek sırtlarda uğuldayan sert kuzey rüzgarı kaydı',
    defaultVolume: 0.38,
    audioUrl: '/audio/ambient/wind-blizzard.mp3',
  },
  {
    id: 'rain',
    label: 'Gece Yağmuru',
    desc: 'Çadır bezine ve toprağa düşen gerçek yağmur kaydı',
    defaultVolume: 0.44,
    audioUrl: '/audio/ambient/rain.mp3',
  },
  {
    id: 'thunder',
    label: 'Uzak Gök Gürültüsü',
    desc: 'Vadinin ötesinden yuvarlanan doğal gök gürültüsü kaydı',
    defaultVolume: 0.44,
    audioUrl: '/audio/ambient/thunder.mp3',
  },
  {
    id: 'crickets',
    label: 'Gece Cırcırları',
    desc: 'Sakin yaz gecesi çayır cırcırları doğa kaydı',
    defaultVolume: 0.34,
    audioUrl: '/audio/ambient/crickets.mp3',
  },
  {
    id: 'river',
    label: 'Nehir Akışı',
    desc: 'Blackwater kıyısında şırıldayan gerçek akarsu kaydı',
    defaultVolume: 0.4,
    audioUrl: '/audio/ambient/river.mp3',
  },
  {
    id: 'gunfight',
    label: 'Çatışma ve Silah Sesleri',
    desc: 'Gerçek .38 altıpatlar, tüfek, ağır fişek, kurma mekanizması ve kanyon yankısı',
    defaultVolume: 0.42,
  },
  {
    id: 'hooves',
    label: 'Dörtnala At ve Nallar',
    desc: 'Toprak yolda gerçek at nalları ve yürüyüş kaydı',
    defaultVolume: 0.42,
    audioUrl: '/audio/ambient/hooves.mp3',
  },
  {
    id: 'tense_pulse',
    label: 'Pusu Gerilimi',
    desc: 'Issız arazide karanlık gece atmosferi ve gerilim dokusu',
    defaultVolume: 0.4,
    audioUrl: '/audio/ambient/tense-bed.mp3',
  },
];

export const MUSIC_TRACKS: MusicTrack[] = [
  {
    id: 'red-river-valley',
    title: 'Red River Valley (1880s Kamp)',
    mood: 'Klasik Kovboy Akustik Gitar · Sıcak ve Otantik',
    durationLabel: '1:40',
    style: 'folk',
    audioUrl: '/audio/music/red-river-valley.mp3',
  },
  {
    id: 'cello-and-guitar',
    title: 'Köz Başında Akşam (Gitar & Çello)',
    mood: 'Akustik Gitar & Çello · Huzurlu Kamp',
    durationLabel: '1:30',
    style: 'western_guitar',
    audioUrl: '/audio/music/cello-and-guitar.mp3',
  },
  {
    id: 'blackwater-catismasi',
    title: 'Blackwater Çatışması',
    mood: 'Vahşi Batı Pusu · Gergin ve Ağır Aksiyon',
    durationLabel: '1:45',
    style: 'combat',
    audioUrl: '/audio/music/blackwater-catismasi.mp3',
  },
  {
    id: 'gunes-altinda-catisma',
    title: 'Gün Doğumunda Çatışma',
    mood: 'Spaghetti Western · Düello ve Takip',
    durationLabel: '1:27',
    style: 'combat',
    audioUrl: '/audio/music/gunes-altinda-catisma.mp3',
  },
  {
    id: 'western-duello',
    title: 'Kanyon Düellosu',
    mood: 'Klasik Western · Barut ve Hesaplaşma',
    durationLabel: '1:45',
    style: 'combat',
    audioUrl: '/audio/music/western-duello.mp3',
  },
  {
    id: 'col-catismasi',
    title: 'Kızıl Çöl Pususu',
    mood: 'Karanlık Aksiyon · Kaçış ve Takip',
    durationLabel: '1:45',
    style: 'combat',
    audioUrl: '/audio/music/col-catismasi.mp3',
  },
  {
    id: 'pusu-gecesi',
    title: 'Pusu Gecesi',
    mood: 'Sinematik Gerilim · Kısıtlı Nefes',
    durationLabel: '1:45',
    style: 'cinematic',
    audioUrl: '/audio/music/pusu-gecesi.mp3',
  },
  {
    id: 'eyer-ve-toz',
    title: 'Eyer ve Toz',
    mood: 'Yol Müziği · Uzun At Sırtında',
    durationLabel: '1:45',
    style: 'western_guitar',
    audioUrl: '/audio/music/eyer-ve-toz.mp3',
  },
  {
    id: 'kamp-atesi',
    title: 'Kamp Ateşi Baladı',
    mood: 'Sıcak Akustik · Gece Sohbeti',
    durationLabel: '1:39',
    style: 'folk',
    audioUrl: '/audio/music/kamp-atesi.mp3',
  },
  {
    id: 'nehir-kiyisi',
    title: 'Nehir Kıyısı (Peace Like a River)',
    mood: 'Sakin Folk · Su Kenarında Dinlenme',
    durationLabel: '1:45',
    style: 'folk',
    audioUrl: '/audio/music/nehir-kiyisi.mp3',
  },
  {
    id: 'sonbahar-sisi',
    title: 'Sonbahar Sisi ve Yağmur',
    mood: 'Rüzgarlı Melankoli · Yağmur Altında',
    durationLabel: '1:31',
    style: 'cinematic',
    audioUrl: '/audio/music/sonbahar-sisi.mp3',
  },
  {
    id: 'arthurun-gunlugu',
    title: "Arthur'un Günlüğü",
    mood: 'Nostaljik Piyano · Yalnız Gece',
    durationLabel: '1:45',
    style: 'piano',
    audioUrl: '/audio/music/arthurun-gunlugu.mp3',
  },
  {
    id: 'eski-mektup',
    title: 'Eski Mektup',
    mood: 'Duygusal Piyano · Sakin Hatıralar',
    durationLabel: '1:36',
    style: 'piano',
    audioUrl: '/audio/music/eski-mektup.mp3',
  },
  {
    id: 'gece-devriyesi',
    title: 'Gece Devriyesi',
    mood: 'Karanlık Ambient · Tehlike Yakın',
    durationLabel: '0:47',
    style: 'cinematic',
    audioUrl: '/audio/music/gece-devriyesi.mp3',
  },
  {
    id: 'kamp-lofi',
    title: 'Yıldızların Altında (Mellow Gitar)',
    mood: 'Sıcak Akustik Beat · Dinlendirici',
    durationLabel: '1:45',
    style: 'chill',
    audioUrl: '/audio/music/kamp-lofi.mp3',
  },
];
