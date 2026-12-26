/* Moefou4J-inspired browser API client & data model (modeled after mariotaku/moe.fm) */
window.MoefouAPI = (function () {
  const DEFAULT_MOEFOU_BASE_URL = "http://api.moefou.org/";
  const DEFAULT_MOEFM_BASE_URL = "http://moe.fm/";
  const FAV_TYPE_LOVE = 1;
  const FAV_TYPE_IGNORE = 2; // "不再播放" (trash/ignore)

  function formatStreamTime(sec) {
    if (!Number.isFinite(sec) || sec <= 0) return "0:00";
    const s = Math.floor(sec);
    return `${Math.floor(s / 60)}:${(s % 60).toString().padStart(2, "0")}`;
  }

  function hashNumericId(str) {
    let h = 1000;
    for (let i = 0; i < str.length; i++) {
      h = (h * 31 + str.charCodeAt(i)) % 999999;
    }
    return Math.abs(h) + 1000;
  }

  function toPlaylistItem(track, album, favIds = [], trashedIds = [], lang = "en") {
    const coverSrc = track.customCover || (album ? album.cover : "assets/cover-jpop.jpg");
    const isFav = favIds.includes(track.id);
    const isIgnored = trashedIds.includes(track.id);
    const title = lang === "zh" && track.titleZh ? track.titleZh : track.title;
    const artist = lang === "zh" && track.artistZh ? track.artistZh : track.artist;
    const wikiTitle = track.customAlbum
      ? track.customAlbum
      : album
      ? lang === "zh"
        ? album.titleZh
        : album.title
      : "Local Upload";

    const subId = hashNumericId(track.id);
    const wikiId = album ? hashNumericId(album.id) : 0;

    return {
      up_id: subId * 10 + 1,
      sub_id: subId,
      sub_type: "song",
      sub_title: title,
      wiki_id: wikiId,
      wiki_type: "music",
      wiki_title: wikiTitle,
      title,
      artist,
      stream_length: track.duration || 0,
      stream_time: formatStreamTime(track.duration || 0),
      file_type: track.fileUrl ? "local-audio" : "web-audio-synth",
      url: track.fileUrl || `synth://${track.id}`,
      cover: {
        small: coverSrc,
        medium: coverSrc,
        square: coverSrc,
        large: coverSrc,
      },
      favorite_sub: isFav
        ? { obj_type: "song", obj_id: subId, fav_type: FAV_TYPE_LOVE }
        : isIgnored
        ? { obj_type: "song", obj_id: subId, fav_type: FAV_TYPE_IGNORE }
        : null,
      _trackId: track.id,
      _albumId: track.albumId || null,
    };
  }

  /* Mirrors fm.moe.android.util.NoDuplicatesArrayList for clean station rotation */
  class NoDuplicatesQueue {
    constructor(items = []) {
      this.items = [];
      this.addAll(items);
    }

    add(item) {
      if (!item || !item.id) return false;
      if (this.items.some((x) => x.id === item.id)) return false;
      this.items.push(item);
      return true;
    }

    addAll(list) {
      let added = 0;
      (list || []).forEach((it) => {
        if (this.add(it)) added++;
      });
      return added;
    }

    removeById(id) {
      this.items = this.items.filter((x) => x.id !== id);
    }

    getItems() {
      return this.items.slice();
    }
  }

  /* Browser client implementing Moefou4J MoeFMMethods / FavoriteMethods semantics */
  class MoefouClient {
    constructor(opts = {}) {
      this.mode = opts.mode || "offline"; // 'offline' | 'custom'
      this.baseUrl = opts.baseUrl || DEFAULT_MOEFM_BASE_URL;
      this.apiBaseUrl = opts.apiBaseUrl || DEFAULT_MOEFOU_BASE_URL;
      this.apiKey = opts.apiKey || "";
      this.listenLog = [];
    }

    configure({ mode, baseUrl, apiKey }) {
      if (mode) this.mode = mode;
      if (typeof baseUrl === "string") this.baseUrl = baseUrl.trim() || DEFAULT_MOEFM_BASE_URL;
      if (typeof apiKey === "string") this.apiKey = apiKey.trim();
    }

    /* Mirrors MoefouImpl.logListened(objId) */
    logListened(playlistItem) {
      if (!playlistItem) return;
      const entry = {
        log_obj_type: "sub",
        log_type: "listen",
        obj_type: playlistItem.sub_type || "song",
        obj_id: playlistItem.sub_id,
        title: playlistItem.title,
        artist: playlistItem.artist,
        at: Date.now(),
      };
      this.listenLog.unshift(entry);
      this.listenLog = this.listenLog.slice(0, 80);
      return entry;
    }

    /* Mirrors MoefouImpl.getRadioPlaylist(paging, radioId) for custom mirror testing */
    async fetchRemotePlaylist(radioId) {
      if (this.mode !== "custom" || !this.baseUrl) {
        throw new Error("Offline mode active");
      }
      const sep = this.baseUrl.endsWith("/") ? "" : "/";
      const params = new URLSearchParams({ api: "json" });
      if (radioId && radioId !== "all") params.set("radio", String(radioId));
      if (this.apiKey) params.set("api_key", this.apiKey);
      const url = `${this.baseUrl}${sep}listen/playlist?${params.toString()}`;
      const res = await fetch(url);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return res.json();
    }
  }

  /* Known public internet radio site directory (ordered highest quality -> fallback) */
  const KNOWN_RADIO_SITES = [
    {
      match: (u) => /(^|\.)listen\.moe$/i.test(u.hostname) && /^\/kpop/i.test(u.pathname),
      title: "LISTEN.moe (K-Pop)",
      artist: "Live Anime & K-Pop Radio",
      streamUrl: "https://listen.moe/kpop/opus",
      streamUrls: [
        "https://listen.moe/kpop/opus",
        "https://listen.moe/kpop/stream",
        "https://listen.moe/kpop/fallback",
      ],
      quality: "Opus HQ",
      cover: "assets/cover-jpop.jpg",
      siteUrl: "https://listen.moe/kpop",
    },
    {
      match: (u) => /(^|\.)listen\.moe$/i.test(u.hostname),
      title: "LISTEN.moe (J-Pop)",
      artist: "Live Japanese & Anime Radio",
      streamUrl: "https://listen.moe/opus",
      streamUrls: [
        "https://listen.moe/opus",
        "https://listen.moe/stream",
        "https://listen.moe/fallback",
      ],
      quality: "Opus HQ",
      cover: "assets/cover-jpop.jpg",
      siteUrl: "https://listen.moe/",
    },
    {
      match: (u) => /(^|\.)r-a-d\.io$/i.test(u.hostname),
      title: "R/a/dio",
      artist: "Live Anime & Game Music Stream",
      streamUrl: "https://stream.r-a-d.io/main.mp3",
      streamUrls: [
        "https://stream.r-a-d.io/main.mp3",
        "https://stream.r-a-d.io/fallback.mp3",
      ],
      quality: "MP3 Main",
      cover: "assets/cover-pastoral.jpg",
      siteUrl: "https://r-a-d.io/",
    },
    {
      match: (u) => /(^|\.)(plaza\.one|nightwaveplaza\.com)$/i.test(u.hostname),
      title: "Nightwave Plaza",
      artist: "24/7 Vaporwave Radio",
      streamUrl: "https://radio.plaza.one/opus",
      streamUrls: [
        "https://radio.plaza.one/opus",
        "https://radio.plaza.one/ogg",
        "https://radio.plaza.one/mp3",
      ],
      quality: "Opus HQ",
      cover: "assets/cover-starlight.svg",
      siteUrl: "https://plaza.one/",
    },
    {
      match: (u) => /(^|\.)gensokyoradio\.net$/i.test(u.hostname),
      title: "Gensokyo Radio",
      artist: "Touhou Doujin Music Radio",
      streamUrl: "https://stream.gensokyoradio.net/3",
      streamUrls: [
        "https://stream.gensokyoradio.net/3", // 256 kbps MP3 Enhanced
        "https://stream.gensokyoradio.net/1", // 128 kbps MP3
        "https://stream.gensokyoradio.net/2", // 64 kbps Opus
      ],
      quality: "256k MP3",
      cover: "assets/cover-fantasy.svg",
      siteUrl: "https://gensokyoradio.net/",
    },
    {
      match: (u) => /(^|\.)anison\.fm$/i.test(u.hostname),
      title: "ANISON.FM",
      artist: "Anime Song & J-Pop Radio",
      streamUrl: "https://pool.anison.fm/AniSonFM(320)",
      streamUrls: [
        "https://pool.anison.fm/AniSonFM(320)",
        "https://pool.anison.fm/AniSonFM(128)",
      ],
      quality: "320k MP3",
      cover: "assets/cover-alchemy.svg",
      siteUrl: "https://anison.fm/",
    },
    {
      match: (u) => /(^|\.)j1fm\.tokyo$/i.test(u.hostname),
      title: "J1 HITS",
      artist: "Tokyo J-Pop & Anime Hits",
      streamUrl: "https://jenny.torontocast.com:2000/stream/J1HITS",
      streamUrls: ["https://jenny.torontocast.com:2000/stream/J1HITS"],
      quality: "128k MP3",
      cover: "assets/cover-jpop.jpg",
      siteUrl: "https://j1fm.tokyo/",
    },
    {
      match: (u) => /(^|\.)vocaloidradio\.com$/i.test(u.hostname),
      title: "Vocaloid Radio",
      artist: "24/7 Vocaloid & Synth Radio",
      streamUrl: "https://vocaloid.radioca.st/stream",
      streamUrls: ["https://vocaloid.radioca.st/stream"],
      quality: "HQ",
      cover: "assets/cover-jpop.jpg",
      siteUrl: "https://vocaloidradio.com/",
    },
    {
      match: (u) => /(^|\.)somafm\.com$/i.test(u.hostname),
      resolve: (u) => {
        const seg = u.pathname.replace(/^\/+|\/+$/g, "").split("/")[0] || "groovesalad";
        const slug = seg.toLowerCase().replace(/[^a-z0-9]/g, "") || "groovesalad";
        return {
          title: `SomaFM — ${slug}`,
          artist: "Listener-Supported Internet Radio",
          streamUrl: `https://ice1.somafm.com/${slug}-256-mp3`,
          streamUrls: [
            `https://ice1.somafm.com/${slug}-256-mp3`,
            `https://ice1.somafm.com/${slug}-128-mp3`,
          ],
          quality: "256k MP3",
          cover: "assets/cover-autumn.svg",
          siteUrl: `https://somafm.com/${slug}/`,
        };
      },
    },
    {
      match: (u) => /(^|\.)laut\.fm$/i.test(u.hostname),
      resolve: (u) => {
        const seg = u.pathname.replace(/^\/+|\/+$/g, "").split("/")[0];
        if (!seg) return null;
        return {
          title: `laut.fm / ${seg}`,
          artist: "Live laut.fm Station",
          streamUrl: `https://stream.laut.fm/${encodeURIComponent(seg)}`,
          streamUrls: [`https://stream.laut.fm/${encodeURIComponent(seg)}`],
          quality: "128k MP3",
          cover: "assets/cover-pastoral.jpg",
          siteUrl: `https://laut.fm/${encodeURIComponent(seg)}`,
        };
      },
    },
  ];

  const DEFAULT_TOP_RADIOS = [
    {
      id: "preset-listen-jpop",
      albumId: null,
      title: "LISTEN.moe (J-Pop)",
      artist: "Live Japanese & Anime Radio",
      customAlbum: "LIVE · listen.moe",
      customCover: "assets/cover-jpop.jpg",
      streamUrl: "https://listen.moe/opus",
      streamUrls: [
        "https://listen.moe/opus",
        "https://listen.moe/stream",
        "https://listen.moe/fallback",
      ],
      quality: "Opus HQ",
      siteUrl: "https://listen.moe/",
      duration: Infinity,
      stations: ["all"],
    },
    {
      id: "preset-listen-kpop",
      albumId: null,
      title: "LISTEN.moe (K-Pop)",
      artist: "Live K-Pop & Anime Radio",
      customAlbum: "LIVE · listen.moe/kpop",
      customCover: "assets/cover-jpop.jpg",
      streamUrl: "https://listen.moe/kpop/opus",
      streamUrls: [
        "https://listen.moe/kpop/opus",
        "https://listen.moe/kpop/stream",
        "https://listen.moe/kpop/fallback",
      ],
      quality: "Opus HQ",
      siteUrl: "https://listen.moe/kpop",
      duration: Infinity,
      stations: ["all"],
    },
    {
      id: "preset-radio-main",
      albumId: null,
      title: "R/a/dio",
      artist: "Live Anime & Game Music Stream",
      customAlbum: "LIVE · r-a-d.io",
      customCover: "assets/cover-pastoral.jpg",
      streamUrl: "https://stream.r-a-d.io/main.mp3",
      streamUrls: [
        "https://stream.r-a-d.io/main.mp3",
        "https://stream.r-a-d.io/fallback.mp3",
      ],
      quality: "MP3 Main",
      siteUrl: "https://r-a-d.io/",
      duration: Infinity,
      stations: ["all"],
    },
    {
      id: "preset-gensokyo",
      albumId: null,
      title: "Gensokyo Radio",
      artist: "Touhou Doujin Music Radio",
      customAlbum: "LIVE · gensokyoradio.net",
      customCover: "assets/cover-fantasy.svg",
      streamUrl: "https://stream.gensokyoradio.net/3",
      streamUrls: [
        "https://stream.gensokyoradio.net/3",
        "https://stream.gensokyoradio.net/1",
        "https://stream.gensokyoradio.net/2",
      ],
      quality: "256k MP3",
      siteUrl: "https://gensokyoradio.net/",
      duration: Infinity,
      stations: ["all"],
    },
    {
      id: "preset-anison",
      albumId: null,
      title: "ANISON.FM",
      artist: "Anime Song & J-Pop Radio",
      customAlbum: "LIVE · anison.fm",
      customCover: "assets/cover-alchemy.svg",
      streamUrl: "https://pool.anison.fm/AniSonFM(320)",
      streamUrls: [
        "https://pool.anison.fm/AniSonFM(320)",
        "https://pool.anison.fm/AniSonFM(128)",
      ],
      quality: "320k MP3",
      siteUrl: "https://anison.fm/",
      duration: Infinity,
      stations: ["all"],
    },
    {
      id: "preset-kawaii",
      albumId: null,
      title: "J-Pop Powerplay Kawaii",
      artist: "Asia DREAM Radio · Kawaii & Anime",
      customAlbum: "LIVE · torontocast",
      customCover: "assets/cover-jpop.jpg",
      streamUrl: "https://kathy.torontocast.com:3060/stream",
      streamUrls: ["https://kathy.torontocast.com:3060/stream"],
      quality: "128k MP3",
      siteUrl: "https://asiadreamradio.com/",
      duration: Infinity,
      stations: ["all"],
    },
    {
      id: "preset-japan-hits",
      albumId: null,
      title: "Japan Hits (Asia DREAM)",
      artist: "Contemporary J-Pop & Anime Themes",
      customAlbum: "LIVE · asiadreamradio.com",
      customCover: "assets/cover-pastoral.jpg",
      streamUrl: "https://quincy.torontocast.com:2020/stream",
      streamUrls: ["https://quincy.torontocast.com:2020/stream"],
      quality: "128k MP3",
      siteUrl: "https://asiadreamradio.com/",
      duration: Infinity,
      stations: ["all"],
    },
    {
      id: "preset-sakura",
      albumId: null,
      title: "J-Pop Sakura (懐かしい)",
      artist: "Classic 60s–00s Japanese Hits",
      customAlbum: "LIVE · asiadreamradio.com",
      customCover: "assets/cover-autumn.svg",
      streamUrl: "https://quincy.torontocast.com:2070/stream",
      streamUrls: ["https://quincy.torontocast.com:2070/stream"],
      quality: "128k MP3",
      siteUrl: "https://asiadreamradio.com/",
      duration: Infinity,
      stations: ["all"],
    },
    {
      id: "preset-j1hits",
      albumId: null,
      title: "J1 HITS",
      artist: "Tokyo J-Pop & Anime Hits",
      customAlbum: "LIVE · j1fm.tokyo",
      customCover: "assets/cover-jpop.jpg",
      streamUrl: "https://jenny.torontocast.com:2000/stream/J1HITS",
      streamUrls: ["https://jenny.torontocast.com:2000/stream/J1HITS"],
      quality: "128k MP3",
      siteUrl: "https://j1fm.tokyo/",
      duration: Infinity,
      stations: ["all"],
    },
    {
      id: "preset-plaza",
      albumId: null,
      title: "Nightwave Plaza",
      artist: "24/7 Vaporwave Radio",
      customAlbum: "LIVE · plaza.one",
      customCover: "assets/cover-starlight.svg",
      streamUrl: "https://radio.plaza.one/opus",
      streamUrls: [
        "https://radio.plaza.one/opus",
        "https://radio.plaza.one/ogg",
        "https://radio.plaza.one/mp3",
      ],
      quality: "Opus HQ",
      siteUrl: "https://plaza.one/",
      duration: Infinity,
      stations: ["all"],
    },
  ];

  const RADIO_PRESETS = [
    { label: "listen.moe", url: "https://listen.moe/" },
    { label: "listen.moe/kpop", url: "https://listen.moe/kpop" },
    { label: "r-a-d.io", url: "https://r-a-d.io/" },
    { label: "gensokyoradio.net", url: "https://gensokyoradio.net/" },
    { label: "anison.fm", url: "https://anison.fm/" },
    { label: "j1fm.tokyo", url: "https://j1fm.tokyo/" },
    { label: "plaza.one", url: "https://plaza.one/" },
    { label: "somafm.com/groovesalad", url: "https://somafm.com/groovesalad" },
  ];

  function normalizeWebsiteUrl(raw) {
    const trimmed = String(raw || "").trim();
    if (!trimmed) throw new Error("EMPTY_URL");
    const withScheme = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    const u = new URL(withScheme);
    if (u.protocol !== "http:" && u.protocol !== "https:") {
      throw new Error("UNSUPPORTED_PROTOCOL");
    }
    return u;
  }

  function looksLikeDirectStream(u) {
    const full = `${u.hostname}${u.pathname}${u.search}`.toLowerCase();
    return (
      /\.(mp3|aac|ogg|opus|m4a|flac|wav)(\?|$)/i.test(u.pathname) ||
      /\/(stream|listen|live|radio|icecast|shoutcast|broadcast)(\/|$|\.)/i.test(u.pathname) ||
      /(zeno\.fm|radioca\.st|streamguys|streamtheworld|ice\d*\.|stream\.)/i.test(u.hostname) ||
      full.includes("type=.mp3")
    );
  }

  function scoreStreamQuality(url) {
    const u = String(url || "").toLowerCase();
    let score = 100;
    if (/(flac|lossless)/.test(u)) score += 500;
    const brMatch = u.match(/(?:^|[^0-9])(320|256|192|160|128|96|64|48|32)(?:k|kbps|[^0-9]|$)/);
    if (brMatch) score += parseInt(brMatch[1], 10);
    if (/opus/.test(u)) score += 60;
    else if (/\.ogg|vorbis/.test(u)) score += 35;
    else if (/aac|m4a/.test(u)) score += 25;
    if (/(mobile|low|fallback|64k|48k|32k)/.test(u)) score -= 80;
    if (/(hq|high|enhanced|hd)/.test(u)) score += 45;
    return score;
  }

  function rankStreamsByQuality(urls) {
    const unique = Array.from(new Set((urls || []).filter(Boolean)));
    return unique.sort((a, b) => scoreStreamQuality(b) - scoreStreamQuality(a));
  }

  function extractPlaylistStreams(text, baseUrl) {
    const lines = String(text || "").split(/\r?\n/);
    const found = [];
    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line || line.startsWith("#") || line.startsWith("[")) continue;
      const plsMatch = line.match(/^File\d+=(.+)$/i);
      const candidate = plsMatch ? plsMatch[1].trim() : line;
      if (/^https?:\/\//i.test(candidate)) found.push(candidate);
      else {
        try {
          const resolved = new URL(candidate, baseUrl).href;
          if (/^https?:\/\//i.test(resolved)) found.push(resolved);
        } catch (_) {}
      }
    }
    return rankStreamsByQuality(found);
  }

  function extractPlaylistStream(text, baseUrl) {
    const ranked = extractPlaylistStreams(text, baseUrl);
    return ranked[0] || null;
  }

  function absoluteUrl(maybeRelative, base) {
    try {
      const resolved = new URL(maybeRelative, base);
      return resolved.protocol === "http:" || resolved.protocol === "https:" ? resolved.href : null;
    } catch (_) {
      return null;
    }
  }

  async function resolveRadioSource(rawInput) {
    const u = normalizeWebsiteUrl(rawInput);
    const host = u.hostname.replace(/^www\./i, "");

    // Legacy defunct moe.fm notice
    if (/(^|\.)(moe\.fm|moefou\.org)$/i.test(host)) {
      const err = new Error("MOE_FM_OFFLINE");
      err.host = host;
      throw err;
    }

    // 1. Known radio website directory
    for (const site of KNOWN_RADIO_SITES) {
      if (site.match(u)) {
        const resolved = site.resolve ? site.resolve(u) : site;
        if (resolved) {
          return {
            title: resolved.title,
            artist: resolved.artist,
            streamUrl: resolved.streamUrl,
            streamUrls: resolved.streamUrls || [resolved.streamUrl],
            quality: resolved.quality || null,
            siteUrl: resolved.siteUrl || u.href,
            cover: resolved.cover || "assets/cover-jpop.jpg",
            host,
          };
        }
      }
    }

    // 2. Playlist files (.m3u, .pls)
    if (/\.(m3u|pls)(\?|$)/i.test(u.pathname)) {
      try {
        const res = await fetch(u.href);
        if (res.ok) {
          const text = await res.text();
          const streamUrls = extractPlaylistStreams(text, u.href);
          if (streamUrls.length) {
            return {
              title: `${host} Radio`,
              artist: "Imported Playlist Stream",
              streamUrl: streamUrls[0],
              streamUrls,
              siteUrl: u.href,
              cover: "assets/cover-pastoral.jpg",
              host,
            };
          }
        }
      } catch (_) {
        // Fall through to direct attempt / CORS error
      }
      const err = new Error("PLAYLIST_UNREADABLE");
      err.host = host;
      throw err;
    }

    // 3. Direct audio stream URL
    if (looksLikeDirectStream(u)) {
      return {
        title: `${host} Radio`,
        artist: "Live Web Radio Stream",
        streamUrl: u.href,
        siteUrl: u.href,
        cover: "assets/cover-pastoral.jpg",
        host,
      };
    }

    // 4. Generic website discovery via CORS-enabled fetch of page HTML
    let html = "";
    try {
      const res = await fetch(u.href, { mode: "cors" });
      if (!res.ok) throw new Error(`HTTP_${res.status}`);
      const ctype = (res.headers.get("content-type") || "").toLowerCase();
      if (ctype.startsWith("audio/") || ctype.includes("mpegurl") || ctype.includes("ogg")) {
        return {
          title: `${host} Radio`,
          artist: "Live Audio Stream",
          streamUrl: u.href,
          siteUrl: u.href,
          cover: "assets/cover-pastoral.jpg",
          host,
        };
      }
      html = await res.text();
    } catch (_) {
      const err = new Error("CORS_OR_NETWORK");
      err.host = host;
      throw err;
    }

    // Parse title, cover, and audio/stream links from fetched HTML
    let title = `${host} Radio`;
    let cover = "assets/cover-pastoral.jpg";
    let streamUrl = null;

    try {
      const doc = new DOMParser().parseFromString(html, "text/html");
      const ogTitle = doc.querySelector('meta[property="og:title"]')?.getAttribute("content");
      const docTitle = doc.querySelector("title")?.textContent;
      if (ogTitle || docTitle) {
        title = (ogTitle || docTitle).trim().slice(0, 80);
      }
      const ogImg = doc.querySelector('meta[property="og:image"]')?.getAttribute("content");
      if (ogImg) {
        const absImg = absoluteUrl(ogImg, u.href);
        if (absImg) cover = absImg;
      }
      const audioEl =
        doc.querySelector("audio[src]")?.getAttribute("src") ||
        doc.querySelector("audio source[src]")?.getAttribute("src") ||
        doc.querySelector('meta[property="og:audio"]')?.getAttribute("content");
      if (audioEl) {
        streamUrl = absoluteUrl(audioEl, u.href);
      }
    } catch (_) {}

    let rankedStreams = [];
    if (!streamUrl) {
      const urlMatches = html.match(
        /https?:\/\/[^\s"'<>\\]+\.(?:flac|mp3|aac|ogg|opus|m4a|m3u8)(?:\?[^\s"'<>\\]*)?/gi
      );
      if (urlMatches && urlMatches.length) {
        rankedStreams = rankStreamsByQuality(urlMatches);
        streamUrl = rankedStreams[0];
      }
    } else {
      rankedStreams = [streamUrl];
    }

    if (!streamUrl) {
      const plsMatch = html.match(/https?:\/\/[^\s"'<>\\]+\.(?:pls|m3u)(?:\?[^\s"'<>\\]*)?/i);
      if (plsMatch) {
        try {
          const pRes = await fetch(plsMatch[0]);
          if (pRes.ok) {
            rankedStreams = extractPlaylistStreams(await pRes.text(), plsMatch[0]);
            streamUrl = rankedStreams[0] || null;
          }
        } catch (_) {}
      }
    }

    if (!streamUrl) {
      const err = new Error("NO_STREAM_FOUND");
      err.host = host;
      throw err;
    }

    return {
      title,
      artist: `Live from ${host}`,
      streamUrl,
      streamUrls: rankedStreams.length ? rankedStreams : [streamUrl],
      siteUrl: u.href,
      cover,
      host,
    };
  }

  /* ==================== Live Radio Now-Playing Metadata & Artwork ==================== */
  const artworkCache = new Map();

  function splitArtistTitle(raw) {
    const clean = String(raw || "").trim();
    if (!clean) return { artist: "", title: "" };
    const idx = clean.indexOf(" - ");
    if (idx > 0) {
      return {
        artist: clean.slice(0, idx).trim(),
        title: clean.slice(idx + 3).trim(),
      };
    }
    const idx2 = clean.indexOf(" – ");
    if (idx2 > 0) {
      return {
        artist: clean.slice(0, idx2).trim(),
        title: clean.slice(idx2 + 3).trim(),
      };
    }
    return { artist: "", title: clean };
  }

  async function fetchCoverArtwork(artist, title) {
    const query = [artist, title].filter(Boolean).join(" ").trim();
    if (!query || query.length < 2) return null;
    const key = query.toLowerCase();
    if (artworkCache.has(key)) return artworkCache.get(key);

    try {
      const url = `https://itunes.apple.com/search?term=${encodeURIComponent(query)}&entity=song&limit=1`;
      const res = await fetch(url);
      if (!res.ok) {
        artworkCache.set(key, null);
        return null;
      }
      const data = await res.json();
      const hit = data?.results?.[0];
      const art = hit?.artworkUrl100
        ? hit.artworkUrl100.replace(/100x100bb/i, "600x600bb")
        : null;
      artworkCache.set(key, art);
      return art;
    } catch (_) {
      artworkCache.set(key, null);
      return null;
    }
  }

  function startNowPlayingWatcher(radioEntry, onUpdate) {
    let stopped = false;
    let ws = null;
    let heartbeatTimer = null;
    let pollTimer = null;
    let lastKey = "";

    async function emit(meta) {
      if (stopped || !meta || (!meta.title && !meta.artist)) return;
      const key = `${meta.artist || ""}|${meta.title || ""}|${meta.album || ""}|${meta.cover || ""}`;
      if (key === lastKey) return;
      lastKey = key;

      // Immediately show song + artist (and direct cover if provided)
      onUpdate({
        title: meta.title || radioEntry.title,
        artist: meta.artist || radioEntry.artist,
        album: meta.album || "",
        cover: meta.cover || null,
      });

      // If no direct cover URL was given, look up crisp high-res artwork via iTunes Search
      if (!meta.cover && (meta.title || meta.artist)) {
        const fetchedCover = await fetchCoverArtwork(meta.artist, meta.title);
        if (!stopped && fetchedCover && lastKey === key) {
          onUpdate({
            title: meta.title || radioEntry.title,
            artist: meta.artist || radioEntry.artist,
            album: meta.album || "",
            cover: fetchedCover,
          });
        }
      }
    }

    function stop() {
      stopped = true;
      if (heartbeatTimer) clearInterval(heartbeatTimer);
      if (pollTimer) clearInterval(pollTimer);
      if (ws) {
        try {
          ws.close();
        } catch (_) {}
        ws = null;
      }
    }

    let site;
    try {
      site = new URL(radioEntry.siteUrl || radioEntry.streamUrl);
    } catch (_) {
      return stop;
    }
    const host = site.hostname.replace(/^www\./i, "").toLowerCase();

    // 1. LISTEN.moe (J-Pop & K-Pop) — Live WebSocket gateway_v2!
    if (/(^|\.)listen\.moe$/i.test(host)) {
      const isKpop =
        /\/kpop/i.test(radioEntry.streamUrl || "") || /\/kpop/i.test(site.pathname || "");
      const wsUrl = isKpop ? "wss://listen.moe/kpop/gateway_v2" : "wss://listen.moe/gateway_v2";

      const connect = () => {
        if (stopped) return;
        try {
          ws = new WebSocket(wsUrl);
        } catch (_) {
          return;
        }
        ws.addEventListener("message", (evt) => {
          if (stopped) return;
          try {
            const msg = JSON.parse(evt.data);
            if (msg.op === 0 && msg.d?.heartbeat) {
              if (heartbeatTimer) clearInterval(heartbeatTimer);
              heartbeatTimer = setInterval(() => {
                if (ws && ws.readyState === WebSocket.OPEN) {
                  ws.send(JSON.stringify({ op: 9 }));
                }
              }, msg.d.heartbeat);
              ws.send(JSON.stringify({ op: 9 }));
            } else if (
              msg.op === 1 &&
              (msg.t === "TRACK_UPDATE" || msg.t === "TRACK_UPDATE_REQUEST") &&
              msg.d?.song
            ) {
              const song = msg.d.song;
              const title = song.title || "";
              const artists = Array.isArray(song.artists)
                ? song.artists
                    .map((a) => a.name || a.nameRomaji)
                    .filter(Boolean)
                    .join(", ")
                : "";
              const albumObj = Array.isArray(song.albums) ? song.albums[0] : null;
              const albumName = albumObj ? albumObj.name || albumObj.nameRomaji || "" : "";
              const artistImg = Array.isArray(song.artists)
                ? song.artists.find((a) => a.image)?.image
                : null;

              let cover = null;
              if (albumObj?.image) {
                cover = `https://cdn.listen.moe/covers/${albumObj.image}`;
              } else if (artistImg) {
                cover = `https://cdn.listen.moe/artists/${artistImg}`;
              }
              emit({ title, artist: artists, album: albumName, cover });
            }
          } catch (_) {}
        });
        ws.addEventListener("close", () => {
          if (heartbeatTimer) clearInterval(heartbeatTimer);
          if (!stopped) {
            pollTimer = setTimeout(connect, 5000);
          }
        });
        ws.addEventListener("error", () => {
          try {
            ws.close();
          } catch (_) {}
        });
      };

      connect();
      return stop;
    }

    // 2. R/a/dio — JSON API (https://r-a-d.io/api)
    if (/(^|\.)r-a-d\.io$/i.test(host)) {
      const poll = async () => {
        if (stopped) return;
        try {
          const res = await fetch("https://r-a-d.io/api");
          if (res.ok) {
            const data = await res.json();
            const np = data?.main?.np || "";
            const { artist, title } = splitArtistTitle(np);
            const djName = data?.main?.dj?.djname ? `DJ ${data.main.dj.djname}` : "";
            const djImg = data?.main?.dj?.djimage
              ? `https://r-a-d.io/api/dj-image/${data.main.dj.djimage}`
              : null;
            await emit({
              title,
              artist,
              album: djName,
              cover: null, // prefer crisp album art via iTunes; fallback handled below
              fallbackCover: djImg,
            });
            // If iTunes returned nothing, fallback to DJ picture if present
            if (!stopped && djImg && !(artworkCache.get(`${artist} ${title}`.trim().toLowerCase()))) {
              onUpdate({ title, artist, album: djName, cover: djImg });
            }
          }
        } catch (_) {}
      };
      poll();
      pollTimer = setInterval(poll, 12000);
      return stop;
    }

    // 3. SomaFM — JSON API (https://somafm.com/songs/<slug>.json)
    if (/(^|\.)somafm\.com$/i.test(host)) {
      const seg = site.pathname.replace(/^\/+|\/+$/g, "").split("/")[0] || "groovesalad";
      const slug = seg.toLowerCase().replace(/[^a-z0-9]/g, "") || "groovesalad";
      const poll = async () => {
        if (stopped) return;
        try {
          const res = await fetch(`https://somafm.com/songs/${slug}.json`);
          if (res.ok) {
            const data = await res.json();
            const s = data?.songs?.[0];
            if (s) {
              await emit({
                title: s.title || "",
                artist: s.artist || "",
                album: s.album || `SomaFM ${slug}`,
                cover: null,
              });
            }
          }
        } catch (_) {}
      };
      poll();
      pollTimer = setInterval(poll, 15000);
      return stop;
    }

    // 4. Nightwave Plaza — JSON API (https://api.plaza.one/status)
    if (/(^|\.)(plaza\.one|nightwaveplaza\.com)$/i.test(host)) {
      const poll = async () => {
        if (stopped) return;
        try {
          const res = await fetch("https://api.plaza.one/status");
          if (res.ok) {
            const data = await res.json();
            const s = data?.song;
            if (s) {
              await emit({
                title: s.title || "",
                artist: s.artist || "",
                album: s.album || "Nightwave Plaza",
                cover: s.artwork_src || s.artwork_sm_src || null,
              });
            }
          }
        } catch (_) {}
      };
      poll();
      pollTimer = setInterval(poll, 10000);
      return stop;
    }

    // 5. Gensokyo Radio — JSON API (https://gensokyoradio.net/api/station/playing/)
    if (/(^|\.)gensokyoradio\.net$/i.test(host)) {
      const poll = async () => {
        if (stopped) return;
        try {
          const res = await fetch("https://gensokyoradio.net/api/station/playing/");
          if (res.ok) {
            const data = await res.json();
            const info = data?.SONGINFO || {};
            const rawArt = data?.MISC?.ALBUMART || "";
            const cover = rawArt
              ? /^https?:\/\//i.test(rawArt)
                ? rawArt
                : `https://gensokyoradio.net/images/albums/500/${rawArt}`
              : null;
            await emit({
              title: info.TITLE || "",
              artist: info.ARTIST || "",
              album: info.ALBUM || "Gensokyo Radio",
              cover,
            });
          }
        } catch (_) {}
      };
      poll();
      pollTimer = setInterval(poll, 12000);
      return stop;
    }

    // 5b. ANISON.FM — JSON API (https://anison.fm/status.php?widget=true)
    if (/(^|\.)anison\.fm$/i.test(host)) {
      const poll = async () => {
        if (stopped) return;
        try {
          const res = await fetch("https://anison.fm/status.php?widget=true");
          if (res.ok) {
            const data = await res.json();
            const onAir = data?.on_air || data;
            const artist = (onAir?.artist || "").replace(/<[^>]+>/g, "").trim();
            const title = (onAir?.track || onAir?.title || "").replace(/<[^>]+>/g, "").trim();
            const album = (onAir?.anime || "").replace(/<[^>]+>/g, "").trim();
            const rawImg = data?.poster || onAir?.poster || "";
            const cover = rawImg
              ? /^https?:\/\//i.test(rawImg)
                ? rawImg
                : `https://anison.fm${rawImg.startsWith("/") ? "" : "/"}${rawImg}`
              : null;
            if (title || artist) {
              await emit({
                title,
                artist,
                album: album || "ANISON.FM",
                cover,
              });
            }
          }
        } catch (_) {}
      };
      poll();
      pollTimer = setInterval(poll, 12000);
      return stop;
    }

    // 6. laut.fm — JSON API (https://api.laut.fm/station/<slug>/current_song)
    if (/(^|\.)laut\.fm$/i.test(host)) {
      const seg = site.pathname.replace(/^\/+|\/+$/g, "").split("/")[0];
      if (seg) {
        const poll = async () => {
          if (stopped) return;
          try {
            const res = await fetch(
              `https://api.laut.fm/station/${encodeURIComponent(seg)}/current_song`
            );
            if (res.ok) {
              const s = await res.json();
              await emit({
                title: s.title || "",
                artist: s.artist?.name || "",
                album: s.album || `laut.fm / ${seg}`,
                cover: s.artist?.image || s.artist?.thumb || null,
              });
            }
          } catch (_) {}
        };
        poll();
        pollTimer = setInterval(poll, 12000);
        return stop;
      }
    }

    // 7. Generic Icecast status-json.xsl probe for arbitrary stream URLs
    const streamObj = (() => {
      try {
        return new URL(radioEntry.streamUrl);
      } catch (_) {
        return site;
      }
    })();
    const pollIcecast = async () => {
      if (stopped) return;
      try {
        const res = await fetch(`${streamObj.origin}/status-json.xsl`);
        if (res.ok) {
          const data = await res.json();
          const sources = data?.icestats?.source;
          const list = Array.isArray(sources) ? sources : sources ? [sources] : [];
          const match =
            list.find(
              (src) => src.listenurl && String(src.listenurl).includes(streamObj.pathname)
            ) || list.find((src) => src.title || src.yp_currently_playing);
          if (match) {
            const np = match.title || match.yp_currently_playing || "";
            const { artist, title } = splitArtistTitle(np);
            if (title || artist) {
              await emit({
                title,
                artist,
                album: match.server_name || radioEntry.title,
                cover: null,
              });
            }
          }
        }
      } catch (_) {
        // Generic server doesn't expose CORS Icecast status; keep station info cleanly
      }
    };
    pollIcecast();
    pollTimer = setInterval(pollIcecast, 20000);
    return stop;
  }

  return {
    DEFAULT_MOEFOU_BASE_URL,
    DEFAULT_MOEFM_BASE_URL,
    FAV_TYPE_LOVE,
    FAV_TYPE_IGNORE,
    DEFAULT_TOP_RADIOS,
    RADIO_PRESETS,
    resolveRadioSource,
    startNowPlayingWatcher,
    fetchCoverArtwork,
    toPlaylistItem,
    NoDuplicatesQueue,
    MoefouClient,
  };
})();
