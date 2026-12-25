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

  return {
    DEFAULT_MOEFOU_BASE_URL,
    DEFAULT_MOEFM_BASE_URL,
    FAV_TYPE_LOVE,
    FAV_TYPE_IGNORE,
    toPlaylistItem,
    NoDuplicatesQueue,
    MoefouClient,
  };
})();
