/* anime.radio Web Edition - Curated Original ACG Catalog & Musical Scores */
window.MOE_FM_DATA = (function () {
  const albums = [
    {
      id: "alb-pastoral",
      code: "[MFM-0001]",
      title: "Kaze no Oka ~Pastoral Days~",
      titleZh: "风之丘 ～田园物语～",
      artist: "Haruka Sound Lab",
      artistZh: "遥音工坊",
      releaseDate: "2012-08-14",
      genre: "Slice of Life / Acoustic",
      genreZh: "日常 / 原声",
      cover: "assets/cover-pastoral.jpg",
      accent: "#4da3ff",
      description:
        "Sun-drenched melodies written for quiet seaside afternoons, drifting dandelions, and cycling home before dusk.",
      descriptionZh:
        "献给安静的午后海风、飘落的蒲公英与黄昏归途的温暖原声合集。",
    },
    {
      id: "alb-jpop",
      code: "[MFM-0002]",
      title: "MOE'S J-POP!! Prism Frequency",
      titleZh: "萌え J-POP 棱镜电波",
      artist: "Sorano Trancer feat. Yuzu",
      artistZh: "空乃电音 feat. 柚子",
      releaseDate: "2013-02-20",
      genre: "Moe J-Pop / Synthpop",
      genreZh: "萌系 J-POP / 电子",
      cover: "assets/cover-jpop.jpg",
      accent: "#ff66aa",
      description:
        "High-energy sparkling anime pop anthems bursting with prism arpeggios, shimmering leads, and late-night radio charm.",
      descriptionZh:
        "充满棱镜琶音与闪耀合成器主旋律的高能萌系动漫流行电音精选。",
    },
    {
      id: "alb-alchemy",
      code: "[MFM-0003]",
      title: "ALCHEMY & DAWN — Final Chronicle",
      titleZh: "炼金与黎明 最终编年史",
      artist: "Kurohane Orchestra",
      artistZh: "黑羽管弦乐团",
      releaseDate: "2010-07-28",
      genre: "Action OST / Orchestral",
      genreZh: "热血 OST / 管弦",
      cover: "assets/cover-alchemy.svg",
      accent: "#3d82f6",
      description:
        "Sweeping steel-and-sky action themes celebrating courage, promise, and the first light breaking across stone rooftops.",
      descriptionZh:
        "磅礴昂扬的热血番原声，颂唱誓言、勇气与破晓天台上的第一缕晨光。",
    },
    {
      id: "alb-fantasy",
      code: "[MFM-0004]",
      title: "Shrine of Echoes (Acoustic Guitar)",
      titleZh: "回响之森 吉他独奏精选",
      artist: "Ren Takahashi",
      artistZh: "高桥 莲",
      releaseDate: "2011-05-11",
      genre: "Game OST / Solo Guitar",
      genreZh: "游戏原声 / 吉他独奏",
      cover: "assets/cover-fantasy.svg",
      accent: "#2eb872",
      description:
        "Intimate fingerpicked themes inspired by mossy woodland shrines, crystal streams, and timeless JRPG town squares.",
      descriptionZh:
        "源自苔藓神殿、清澈溪流与经典 RPG 城镇的温柔指弹吉他精选集。",
    },
    {
      id: "alb-starlight",
      code: "[MFM-0005]",
      title: "Midnight Conservatory",
      titleZh: "午夜温室与星光钢琴",
      artist: "Aoi Minami",
      artistZh: "南 葵",
      releaseDate: "2012-11-30",
      genre: "Piano Ballad / Ambient",
      genreZh: "钢琴抒情 / 治愈",
      cover: "assets/cover-starlight.svg",
      accent: "#6e7bff",
      description:
        "Delicate midnight piano nocturnes recorded beneath Tokyo starlight as drifting sakura petals settle on the glass roof.",
      descriptionZh:
        "星光与夜樱映照下的东京天台钢琴夜曲，温柔细腻的深夜治愈旋律。",
    },
    {
      id: "alb-autumn",
      code: "[MFM-0006]",
      title: "Last Train to Kamakura",
      titleZh: "开往镰仓的末班电车",
      artist: "Kinema Nostalgia",
      artistZh: "映绘怀旧社",
      releaseDate: "2009-10-08",
      genre: "Cinema OST / Lo-Fi Jazz",
      genreZh: "剧场版 OST / 怀旧爵士",
      cover: "assets/cover-autumn.svg",
      accent: "#e87846",
      description:
        "Amber-tinted film cues following a lone commuter train curving over maple rivers at sunset.",
      descriptionZh:
        "追随夕阳下驶过红叶河桥的复古电车，带有胶片颗粒感的剧场版配乐。",
    },
  ];

  // Musical composition helper notation:
  // Notes are MIDI numbers (null = rest). Each step in melody is an 8th note (or per stepBeats).
  // Chords are arrays of MIDI numbers played per bar (4 beats).
  const tracks = [
    // --- ALBUM 1: Pastoral ---
    {
      id: "trk-01",
      albumId: "alb-pastoral",
      title: "Komorebi Bicycle",
      titleZh: "木漏日单车",
      artist: "Haruka Sound Lab",
      artistZh: "遥音工坊",
      duration: 132,
      defaultFav: true,
      stations: ["pastoral", "all", "chill"],
      score: {
        bpm: 96,
        instrument: "epiano",
        bassInstrument: "warm",
        drums: "soft",
        reverb: 0.42,
        swing: 0.04,
        chords: [
          [53, 57, 60, 64], // Fmaj7
          [55, 59, 62, 65], // G7
          [52, 55, 59, 62], // Em7
          [57, 60, 64, 67], // Am7
        ],
        melody: [
          72, null, 74, 76, 79, null, 76, 74,
          72, null, 71, 69, 67, null, null, null,
          69, null, 71, 72, 76, null, 74, 72,
          71, null, 72, 74, 72, null, null, null,
        ],
        arp: [0, 2, 1, 3, 2, 1, 3, 2],
      },
    },
    {
      id: "trk-02",
      albumId: "alb-pastoral",
      title: "Sea Breeze & Wind Chimes",
      titleZh: "海风与玻璃风铃",
      artist: "Haruka Sound Lab",
      artistZh: "遥音工坊",
      duration: 148,
      defaultFav: true,
      stations: ["pastoral", "all", "chill"],
      score: {
        bpm: 84,
        instrument: "musicbox",
        bassInstrument: "soft",
        drums: "none",
        reverb: 0.56,
        swing: 0.0,
        chords: [
          [60, 64, 67, 71], // Cmaj7
          [57, 60, 64, 69], // Am9
          [53, 57, 60, 64], // Fmaj7
          [55, 60, 62, 67], // Gsus4
        ],
        melody: [
          79, null, 76, null, 74, 76, 72, null,
          76, null, 72, null, 69, null, null, null,
          74, null, 72, 69, 72, null, 76, null,
          74, null, null, 71, 72, null, null, null,
        ],
        arp: [0, 1, 2, 3, 2, 1, 3, 2],
      },
    },
    {
      id: "trk-03",
      albumId: "alb-pastoral",
      title: "Dandelion Postscript",
      titleZh: "蒲公英的回信",
      artist: "Haruka Sound Lab",
      artistZh: "遥音工坊",
      duration: 126,
      defaultFav: false,
      stations: ["pastoral", "all", "chill"],
      score: {
        bpm: 102,
        instrument: "guitar",
        bassInstrument: "warm",
        drums: "light",
        reverb: 0.35,
        swing: 0.02,
        chords: [
          [55, 59, 62, 66], // Gmaj7
          [52, 55, 59, 62], // Em7
          [48, 52, 55, 59], // Cmaj7
          [50, 54, 57, 60], // D7
        ],
        melody: [
          74, 74, null, 71, 74, null, 76, null,
          78, null, 76, 74, 71, null, null, null,
          72, null, 71, 69, 67, null, 71, null,
          69, null, 71, 74, 67, null, null, null,
        ],
        arp: [0, 1, 2, 1, 3, 2, 1, 2],
      },
    },

    // --- ALBUM 2: Moe J-Pop ---
    {
      id: "trk-04",
      albumId: "alb-jpop",
      title: "Prism Radio Signal!",
      titleZh: "棱镜电波发射中！",
      artist: "Sorano Trancer feat. Yuzu",
      artistZh: "空乃电音 feat. 柚子",
      duration: 140,
      defaultFav: true,
      stations: ["jpop", "all"],
      score: {
        bpm: 134,
        instrument: "jpopSynth",
        bassInstrument: "punch",
        drums: "pop",
        reverb: 0.32,
        swing: 0.0,
        chords: [
          [54, 58, 61, 65], // F#maj7
          [56, 59, 63, 66], // G#m7 -> brighter
          [51, 54, 58, 61], // D#m7
          [49, 53, 56, 61], // C#
        ],
        melody: [
          73, 73, 75, null, 78, 75, 73, null,
          70, 73, 75, 78, 80, null, 78, 75,
          73, null, 75, 78, 73, 70, 68, null,
          70, 73, 75, null, 73, null, null, null,
        ],
        arp: [0, 2, 1, 3, 0, 2, 3, 1],
      },
    },
    {
      id: "trk-05",
      albumId: "alb-jpop",
      title: "Christmas Starlight (Extended)",
      titleZh: "冬日星愿 (加长电台版)",
      artist: "Sorano Trancer feat. Yuzu",
      artistZh: "空乃电音 feat. 柚子",
      duration: 162,
      defaultFav: false,
      stations: ["jpop", "all", "pastoral"],
      score: {
        bpm: 128,
        instrument: "jpopSynth",
        bassInstrument: "punch",
        drums: "pop",
        reverb: 0.38,
        swing: 0.0,
        chords: [
          [57, 61, 64, 69], // A
          [52, 56, 59, 64], // E
          [54, 57, 61, 64], // F#m
          [50, 54, 57, 62], // D
        ],
        melody: [
          76, null, 76, 78, 81, 78, 76, 73,
          71, null, 73, 76, 76, null, null, null,
          73, 76, 78, 81, 80, null, 76, 73,
          74, 73, 71, 69, 69, null, null, null,
        ],
        arp: [0, 1, 2, 3, 2, 3, 1, 0],
      },
    },
    {
      id: "trk-06",
      albumId: "alb-jpop",
      title: "Soda Pop Skyway",
      titleZh: "汽水云端航线",
      artist: "Sorano Trancer feat. Yuzu",
      artistZh: "空乃电音 feat. 柚子",
      duration: 128,
      defaultFav: false,
      stations: ["jpop", "all"],
      score: {
        bpm: 140,
        instrument: "jpopSynth",
        bassInstrument: "punch",
        drums: "pop",
        reverb: 0.28,
        swing: 0.0,
        chords: [
          [53, 57, 60, 64], // Fmaj7
          [55, 59, 62, 67], // G
          [52, 55, 59, 62], // Em7
          [57, 60, 64, 69], // Am
        ],
        melody: [
          76, 79, 81, null, 79, 76, 74, 72,
          74, 76, 79, null, 81, null, 79, null,
          84, 81, 79, 76, 74, 76, 79, null,
          76, null, 74, 72, 72, null, null, null,
        ],
        arp: [0, 3, 2, 1, 3, 2, 0, 2],
      },
    },

    // --- ALBUM 3: Alchemy & Dawn ---
    {
      id: "trk-07",
      albumId: "alb-alchemy",
      title: "Dawn Again",
      titleZh: "再次破晓",
      artist: "Kurohane Orchestra",
      artistZh: "黑羽管弦乐团",
      duration: 156,
      defaultFav: true,
      stations: ["action", "all", "pastoral"],
      score: {
        bpm: 120,
        instrument: "orchestral",
        bassInstrument: "punch",
        drums: "drive",
        reverb: 0.45,
        swing: 0.0,
        chords: [
          [50, 53, 57, 60], // Dm7
          [46, 50, 53, 57], // Bbmaj7
          [48, 52, 55, 59], // C
          [57, 61, 64, 67], // A7
        ],
        melody: [
          69, null, 74, 76, 77, null, 76, 74,
          74, null, 70, 69, 65, null, null, null,
          67, null, 72, 74, 76, null, 74, 72,
          73, null, 76, 79, 74, null, null, null,
        ],
        arp: [0, 2, 1, 3, 0, 1, 2, 3],
      },
    },
    {
      id: "trk-08",
      albumId: "alb-alchemy",
      title: "Silver Hologram",
      titleZh: "银色全息",
      artist: "Kurohane Orchestra",
      artistZh: "黑羽管弦乐团",
      duration: 142,
      defaultFav: false,
      stations: ["action", "all"],
      score: {
        bpm: 132,
        instrument: "orchestral",
        bassInstrument: "punch",
        drums: "drive",
        reverb: 0.4,
        swing: 0.0,
        chords: [
          [52, 55, 59, 62], // Em
          [48, 52, 55, 59], // C
          [50, 54, 57, 62], // D
          [47, 51, 54, 59], // B
        ],
        melody: [
          71, 74, 76, null, 79, 78, 76, 74,
          72, null, 76, 79, 81, null, 79, 76,
          78, 76, 74, 71, 74, null, 76, null,
          75, null, 78, 83, 76, null, null, null,
        ],
        arp: [0, 1, 2, 3, 1, 2, 3, 1],
      },
    },
    {
      id: "trk-09",
      albumId: "alb-alchemy",
      title: "Golden Time Promise",
      titleZh: "黄金时代之约",
      artist: "Kurohane Orchestra",
      artistZh: "黑羽管弦乐团",
      duration: 168,
      defaultFav: false,
      stations: ["action", "all", "chill"],
      score: {
        bpm: 108,
        instrument: "piano",
        bassInstrument: "warm",
        drums: "light",
        reverb: 0.48,
        swing: 0.0,
        chords: [
          [55, 59, 62, 66], // Gmaj7
          [50, 54, 57, 62], // D
          [52, 55, 59, 62], // Em7
          [48, 52, 55, 59], // Cmaj7
        ],
        melody: [
          74, null, 71, 74, 79, null, 78, 74,
          74, null, 71, 69, 69, null, null, null,
          71, null, 74, 76, 74, null, 71, 67,
          69, null, 71, 72, 74, null, null, null,
        ],
        arp: [0, 1, 2, 3, 2, 1, 2, 3],
      },
    },

    // --- ALBUM 4: Shrine of Echoes ---
    {
      id: "trk-10",
      albumId: "alb-fantasy",
      title: "Mossy Archway Cavern",
      titleZh: "苔痕石门洞窟",
      artist: "Ren Takahashi",
      artistZh: "高桥 莲",
      duration: 138,
      defaultFav: true,
      stations: ["fantasy", "pastoral", "all", "chill"],
      score: {
        bpm: 92,
        instrument: "guitar",
        bassInstrument: "soft",
        drums: "none",
        reverb: 0.52,
        swing: 0.03,
        chords: [
          [57, 60, 64, 67], // Am7
          [55, 59, 62, 67], // G
          [53, 57, 60, 64], // Fmaj7
          [52, 56, 59, 64], // E
        ],
        melody: [
          72, 76, 74, 72, 71, 69, 67, null,
          71, 74, 76, 74, 72, null, null, null,
          69, 72, 74, 72, 69, 67, 64, null,
          68, 71, 74, 72, 69, null, null, null,
        ],
        arp: [0, 2, 3, 1, 2, 0, 3, 1],
      },
    },
    {
      id: "trk-11",
      albumId: "alb-fantasy",
      title: "Spirit Wisp Stream",
      titleZh: "微光溪流",
      artist: "Ren Takahashi",
      artistZh: "高桥 莲",
      duration: 146,
      defaultFav: false,
      stations: ["fantasy", "pastoral", "all"],
      score: {
        bpm: 88,
        instrument: "guitar",
        bassInstrument: "soft",
        drums: "none",
        reverb: 0.55,
        swing: 0.0,
        chords: [
          [50, 54, 57, 62], // D
          [57, 61, 64, 69], // A
          [59, 62, 66, 69], // Bm7
          [55, 59, 62, 66], // Gmaj7
        ],
        melody: [
          74, null, 78, 76, 74, null, 69, null,
          73, null, 76, 74, 73, null, null, null,
          71, 74, 78, 81, 78, 76, 74, null,
          74, null, 71, 69, 74, null, null, null,
        ],
        arp: [0, 1, 2, 3, 1, 3, 2, 0],
      },
    },
    {
      id: "trk-12",
      albumId: "alb-fantasy",
      title: "Innkeeper's Lullaby",
      titleZh: "旅店炉火摇篮曲",
      artist: "Ren Takahashi",
      artistZh: "高桥 莲",
      duration: 124,
      defaultFav: false,
      stations: ["fantasy", "chill", "all"],
      score: {
        bpm: 78,
        instrument: "musicbox",
        bassInstrument: "soft",
        drums: "none",
        reverb: 0.62,
        swing: 0.0,
        chords: [
          [53, 57, 60, 64], // Fmaj7
          [50, 53, 57, 60], // Dm7
          [46, 50, 53, 57], // Bbmaj7
          [48, 52, 55, 58], // C7
        ],
        melody: [
          72, null, 69, null, 65, null, 69, 72,
          74, null, 72, null, 69, null, null, null,
          70, null, 69, 67, 65, null, 67, null,
          64, null, 67, 70, 69, null, null, null,
        ],
        arp: [0, 1, 2, 3, 2, 1, 0, 2],
      },
    },

    // --- ALBUM 5: Midnight Conservatory ---
    {
      id: "trk-13",
      albumId: "alb-starlight",
      title: "Sakura Nocturne in E♭",
      titleZh: "降E大调夜樱协奏",
      artist: "Aoi Minami",
      artistZh: "南 葵",
      duration: 170,
      defaultFav: true,
      stations: ["chill", "pastoral", "all"],
      score: {
        bpm: 72,
        instrument: "piano",
        bassInstrument: "soft",
        drums: "none",
        reverb: 0.64,
        swing: 0.0,
        chords: [
          [51, 55, 58, 62], // Ebmaj7
          [48, 51, 55, 58], // Cm7
          [56, 60, 63, 67], // Abmaj7
          [58, 62, 65, 68], // Bb7
        ],
        melody: [
          75, null, 74, null, 70, null, 67, 70,
          72, null, 75, 74, 70, null, null, null,
          72, null, 75, 77, 79, null, 77, 75,
          74, null, 72, 70, 75, null, null, null,
        ],
        arp: [0, 1, 2, 3, 2, 1, 3, 2],
      },
    },
    {
      id: "trk-14",
      albumId: "alb-starlight",
      title: "Glass Roof Reflections",
      titleZh: "玻璃穹顶星影",
      artist: "Aoi Minami",
      artistZh: "南 葵",
      duration: 150,
      defaultFav: false,
      stations: ["chill", "all"],
      score: {
        bpm: 80,
        instrument: "piano",
        bassInstrument: "soft",
        drums: "none",
        reverb: 0.6,
        swing: 0.0,
        chords: [
          [54, 57, 61, 64], // F#m7
          [50, 54, 57, 61], // Dmaj7
          [57, 61, 64, 68], // Amaj7
          [52, 56, 59, 64], // E
        ],
        melody: [
          73, null, 76, null, 78, null, 76, 73,
          71, null, 73, null, 74, null, null, null,
          76, null, 80, 78, 76, null, 73, null,
          71, null, 69, 71, 73, null, null, null,
        ],
        arp: [0, 2, 1, 3, 1, 2, 3, 0],
      },
    },
    {
      id: "trk-15",
      albumId: "alb-starlight",
      title: "2:00 AM Music Box",
      titleZh: "凌晨两点的八音盒",
      artist: "Aoi Minami",
      artistZh: "南 葵",
      duration: 118,
      defaultFav: false,
      stations: ["chill", "pastoral", "all"],
      score: {
        bpm: 68,
        instrument: "musicbox",
        bassInstrument: "soft",
        drums: "none",
        reverb: 0.7,
        swing: 0.0,
        chords: [
          [60, 64, 67, 71], // Cmaj7
          [57, 60, 64, 67], // Am7
          [50, 53, 57, 60], // Dm7
          [55, 59, 62, 65], // G7
        ],
        melody: [
          76, null, 79, null, 83, null, 79, null,
          76, null, 72, null, 74, null, null, null,
          77, null, 76, 74, 72, null, 69, null,
          71, null, 74, 72, 72, null, null, null,
        ],
        arp: [0, 2, 3, 1, 2, 3, 1, 0],
      },
    },

    // --- ALBUM 6: Last Train to Kamakura ---
    {
      id: "trk-16",
      albumId: "alb-autumn",
      title: "Chiyoko's Theme (Sunset)",
      titleZh: "千代子主题曲（黄昏版）",
      artist: "Kinema Nostalgia",
      artistZh: "映绘怀旧社",
      duration: 144,
      defaultFav: true,
      stations: ["autumn", "pastoral", "all", "chill"],
      score: {
        bpm: 86,
        instrument: "epiano",
        bassInstrument: "warm",
        drums: "soft",
        reverb: 0.5,
        swing: 0.08,
        chords: [
          [53, 57, 60, 64], // Fmaj7
          [52, 55, 58, 62], // Em7b5 -> bittersweet
          [50, 53, 57, 60], // Dm7
          [48, 52, 55, 59], // Cmaj7
        ],
        melody: [
          72, null, 76, null, 74, 72, 69, null,
          70, null, 72, 74, 72, null, null, null,
          69, null, 72, 74, 77, null, 74, 72,
          71, null, 69, 67, 72, null, null, null,
        ],
        arp: [0, 1, 3, 2, 1, 2, 3, 0],
      },
    },
    {
      id: "trk-17",
      albumId: "alb-autumn",
      title: "50C Maple Bridge",
      titleZh: "50℃ 红叶铁桥",
      artist: "Kinema Nostalgia",
      artistZh: "映绘怀旧社",
      duration: 136,
      defaultFav: false,
      stations: ["autumn", "all"],
      score: {
        bpm: 98,
        instrument: "epiano",
        bassInstrument: "warm",
        drums: "soft",
        reverb: 0.44,
        swing: 0.1,
        chords: [
          [50, 53, 57, 60], // Dm7
          [55, 59, 62, 65], // G7
          [48, 52, 55, 59], // Cmaj7
          [57, 60, 64, 67], // Am7
        ],
        melody: [
          74, null, 72, 69, 72, null, 74, 76,
          77, null, 76, 74, 71, null, null, null,
          72, null, 71, 69, 67, null, 72, null,
          69, null, 67, 64, 69, null, null, null,
        ],
        arp: [0, 2, 1, 3, 2, 3, 1, 2],
      },
    },
    {
      id: "trk-18",
      albumId: "alb-autumn",
      title: "Film Grain Farewell",
      titleZh: "胶片尽头的告别",
      artist: "Kinema Nostalgia",
      artistZh: "映绘怀旧社",
      duration: 152,
      defaultFav: false,
      stations: ["autumn", "chill", "all"],
      score: {
        bpm: 76,
        instrument: "piano",
        bassInstrument: "soft",
        drums: "soft",
        reverb: 0.58,
        swing: 0.06,
        chords: [
          [55, 59, 62, 66], // Gmaj7
          [53, 57, 60, 64], // Fmaj7
          [52, 55, 59, 62], // Em7
          [50, 54, 57, 60], // D7
        ],
        melody: [
          74, null, 71, null, 67, 71, 74, null,
          72, null, 69, 67, 65, null, null, null,
          67, null, 71, 74, 76, null, 74, 71,
          69, null, 66, 69, 67, null, null, null,
        ],
        arp: [0, 1, 2, 3, 1, 2, 3, 2],
      },
    },
  ];

  const stations = [
    {
      id: "pastoral",
      name: "Pastoral",
      nameZh: "田园 Pastoral",
      subtitle: "Warm breezes, acoustic guitars & nostalgic slice-of-life cues",
      subtitleZh: "温暖微风、木吉他与治愈系日常配乐",
      cover: "assets/cover-pastoral.jpg",
      badge: "FM 88.2",
    },
    {
      id: "all",
      name: "All ACG Mix",
      nameZh: "综合 ACG 电台",
      subtitle: "Every station curated into one endless radio stream",
      subtitleZh: "汇集全部曲目的无尽ACG音乐电台",
      cover: "assets/icon.jpg",
      badge: "FM 90.0",
    },
    {
      id: "jpop",
      name: "Moe J-Pop",
      nameZh: "萌系 J-POP",
      subtitle: "Sparkling idol pop, anime OPs & prism synth energy",
      subtitleZh: "闪耀电音、偶像流行与高能动漫主题曲",
      cover: "assets/cover-jpop.jpg",
      badge: "FM 92.4",
    },
    {
      id: "action",
      name: "Alchemy & Dawn",
      nameZh: "热血燃系 OST",
      subtitle: "Dramatic orchestral themes and heroic adventure anthems",
      subtitleZh: "磅礴管弦与燃向冒险原声",
      cover: "assets/cover-alchemy.svg",
      badge: "FM 94.8",
    },
    {
      id: "fantasy",
      name: "Acoustic Fantasy",
      nameZh: "幻想游戏原声",
      subtitle: "Fingerpicked JRPG shrines, towns & forest lullabies",
      subtitleZh: "经典 RPG 神殿、城镇与指弹吉他",
      cover: "assets/cover-fantasy.svg",
      badge: "FM 96.5",
    },
    {
      id: "chill",
      name: "Starlight Piano",
      nameZh: "深夜星光钢琴",
      subtitle: "Late-night piano nocturnes & sparkling music boxes",
      subtitleZh: "午夜钢琴夜曲与八音盒催眠电台",
      cover: "assets/cover-starlight.svg",
      badge: "FM 98.1",
    },
    {
      id: "autumn",
      name: "Autumn Cinema",
      nameZh: "剧场怀旧电车",
      subtitle: "Bittersweet sunset jazz, electric piano & film scores",
      subtitleZh: "黄昏爵士电钢与怀旧剧场版配乐",
      cover: "assets/cover-autumn.svg",
      badge: "FM 101.7",
    },
    {
      id: "favorites",
      name: "My Favorites Radio",
      nameZh: "红心喜爱电台",
      subtitle: "Non-stop rotation of the songs you tapped ♥ on",
      subtitleZh: "循环播放你红心收藏的所有曲目",
      cover: "assets/cover-jpop.jpg",
      badge: "♥ MIX",
    },
    {
      id: "local",
      name: "Uploaded MP3s",
      nameZh: "本地上传音乐",
      subtitle: "Your own imported MP3, WAV, OGG, and M4A tracks",
      subtitleZh: "你导入分享的本地 MP3 / WAV / OGG / M4A 资源",
      cover: "assets/icon.jpg",
      badge: "LOCAL",
    },
  ];

  const i18n = {
    en: {
      appName: "anime.radio",
      tagline: "萌音绕梁，三日不绝。",
      stations: "Stations",
      favorites: "Favorite Songs",
      albums: "Albums",
      albumDetails: "Album Details",
      queue: "Queue",
      upload: "Upload",
      account: "Account",
      all: "All",
      edit: "Edit",
      done: "Done",
      playAll: "Play All",
      player: "Player",
      nowPlaying: "Now Playing",
      swipeHint: "Swipe either side for controls",
      tapToShow: "Controls",
      tapToHide: "Hide",
      favAdded: "Saved to Favorites ♥",
      favRemoved: "Removed from Favorites",
      trashed: "Skipped & removed from radio rotation",
      undo: "Undo",
      restore: "Restore",
      next: "Next",
      prev: "Prev",
      searchPlaceholder: "Filter songs or albums...",
      noFavorites: "No favorite songs yet — tap ♥ while listening!",
      noUploads: "No local tracks yet. Drop MP3, WAV, OGG, or M4A files above to play them in full-screen anime.radio mode!",
      noHistory: "No listening history yet. Press Play to start scrobbling.",
      dropTitle: "Share or Import Local Audio",
      dropSub: "Drag & drop MP3 / WAV / OGG / M4A files here, or click to choose",
      chooseFiles: "Choose Audio Files",
      uploadTitleLabel: "Song Title",
      uploadArtistLabel: "Artist",
      uploadAlbumLabel: "Album",
      uploadCoverLabel: "Custom Cover (optional)",
      uploadAddBtn: "Add to Library & Play",
      upcoming: "Up Next in Rotation",
      history: "Listening History",
      trashedTitle: "Trashed Tracks",
      accountTitle: "anime.radio Account",
      bindHint: "Legacy moe.fm API servers are offline, so your account binds locally in this browser to persist favorites, uploaded track metadata, radio preferences, and listening history.",
      bindBtn: "Bind Local Account",
      unbindBtn: "Sign Out",
      displayName: "Display Name",
      emailOrHandle: "anime.radio Handle",
      whatsNew: "What's New · v2.0.1 Web",
      whatsNewNote: "Rebuilt as an interactive web app with full-screen artwork, swipe-from-either-side hidden controls, Web Audio ACG synth radio, local MP3 imports, and bilingual UI.",
      themeLabel: "Appearance",
      themeClassic: "Classic Blue",
      themeDark: "Midnight",
      artworkMode: "Artwork Fit",
      fitContain: "Full Cover",
      fitCover: "Edge Fill",
      visualizerLabel: "Audio Spectrum Glow",
      exportLog: "Export History JSON",
      shortcutsTitle: "Keyboard Shortcuts",
      songsCount: (n) => `${n} track${n === 1 ? "" : "s"}`,
      radioOn: "On Air",
      synthBadge: "Web Audio Synth",
      localBadge: "Local Audio",
      fullscreen: "Immersive",
      splitView: "Split View",
      seqMode: "Sequential",
      oneMode: "Repeat One",
      shuffleMode: "Shuffle",
      clearTrash: "Restore All",
    },
    zh: {
      appName: "anime.radio",
      tagline: "萌音绕梁，三日不绝。",
      stations: "电台",
      favorites: "喜爱的歌曲",
      albums: "专辑",
      albumDetails: "专辑详情",
      queue: "队列",
      upload: "上传",
      account: "帐号",
      all: "全部",
      edit: "编辑",
      done: "完成",
      playAll: "播放全部",
      player: "播放器",
      nowPlaying: "正在播放",
      swipeHint: "左右任意一边滑动唤出控制栏",
      tapToShow: "控制栏",
      tapToHide: "隐藏",
      favAdded: "已一键收藏喜爱的歌曲 ♥",
      favRemoved: "已取消收藏",
      trashed: "已移出本次电台轮播",
      undo: "撤销",
      restore: "恢复",
      next: "下一首",
      prev: "上一首",
      searchPlaceholder: "搜索歌曲或专辑…",
      noFavorites: "还没有喜爱的歌曲，播放时点击 ♥ 即可收藏！",
      noUploads: "暂无本地音频。拖拽或选择 MP3 / WAV / OGG / M4A 文件即可用全屏封面模式播放！",
      noHistory: "暂无收听记录，点击播放开始记录。",
      dropTitle: "上传分享本地音乐资源",
      dropSub: "拖拽 MP3 / WAV / OGG / M4A 文件到这里，或点击选择文件",
      chooseFiles: "选择音频文件",
      uploadTitleLabel: "歌曲标题",
      uploadArtistLabel: "艺术家",
      uploadAlbumLabel: "专辑名称",
      uploadCoverLabel: "自定义封面（可选）",
      uploadAddBtn: "加入曲库并播放",
      upcoming: "即将播放",
      history: "收听记录",
      trashedTitle: "已屏蔽歌曲",
      accountTitle: "绑定 anime.radio 帐号",
      bindHint: "因原 moe.fm 官方 API 已停服，帐号将在当前浏览器本地绑定，用于保存收藏、专辑偏好、上传曲目信息与收听记录。",
      bindBtn: "绑定本地帐号",
      unbindBtn: "退出绑定",
      displayName: "昵称",
      emailOrHandle: "anime.radio 帐号名",
      whatsNew: "版本更新 · v2.0.1 网页版",
      whatsNewNote: "网页版完整复刻：全屏养眼封面、左右双侧滑动隐藏控制栏、Web Audio 原创 ACG 合成电台、本地 MP3 导入与中英双语切换。",
      themeLabel: "界面主题",
      themeClassic: "经典蔚蓝",
      themeDark: "午夜暗色",
      artworkMode: "封面显示",
      fitContain: "完整封面",
      fitCover: "铺满裁切",
      visualizerLabel: "频谱微光",
      exportLog: "导出收听记录",
      shortcutsTitle: "快捷键",
      songsCount: (n) => `${n} 首曲目`,
      radioOn: "正在直播",
      synthBadge: "Web Audio 合成",
      localBadge: "本地音频",
      fullscreen: "全屏",
      splitView: "分栏",
      seqMode: "顺序播放",
      oneMode: "单曲循环",
      shuffleMode: "随机播放",
      clearTrash: "全部恢复",
    },
  };

  return { albums, tracks, stations, i18n };
})();
