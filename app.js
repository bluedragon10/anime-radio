/* anime.radio — Authentic iOS 6 App Controller */
(function () {
  const { albums, tracks: builtInTracks, stations } = window.MOE_FM_DATA;
  const {
    FAV_TYPE_LOVE,
    FAV_TYPE_IGNORE,
    DEFAULT_TOP_RADIOS,
    RADIO_PRESETS,
    resolveRadioSource,
    startNowPlayingWatcher,
    toPlaylistItem,
    NoDuplicatesQueue,
    MoefouClient,
  } = window.MoefouAPI;
  const audio = new window.MoeAudioEngine();
  const moefou = new MoefouClient();
  const STORAGE_KEY = "moe_fm_ios6_state_v1";

  const THEMES = ["default", "sandy", "gray", "woody", "graphited"];
  const EQ_PRESETS = {
    flat: { low: 0, mid: 0, high: 0 },
    acg: { low: 3, mid: 1, high: 4 },
    bass: { low: 7, mid: -1, high: 1 },
    vocal: { low: -2, mid: 5, high: 2 },
  };

  const TEXT = {
    en: {
      favorites: "Favorite Songs",
      albums: "Albums",
      albumDetails: "Album Details",
      radio: "Radio",
      account: "Account",
      all: "All",
      edit: "Edit",
      done: "Done",
      cancel: "Cancel",
      swipeHint: "‹ Swipe either side for controls ›",
      tapToPlayRadio: "‹ Tap anywhere to start live radio ›",
      favAdded: "Saved to Favorites ♥",
      favRemoved: "Removed from Favorites",
      trashed: "Skipped & trashed",
      undo: "Undo",
      playAll: "Play All",
      browseAlbums: "Browse Albums",
      editFavorites: "Edit Favorites",
      uploadMp3: "Upload Local MP3",
      importRadio: "Import Radio",
      importRadioRow: "Import Radio Website…",
      importGroup: "IMPORT RADIO WEBSITE",
      importUrlPlaceholder: "e.g. listen.moe or https://…mp3",
      importNamePlaceholder: "Station name (optional)",
      importBtn: "Import & Play Radio",
      importPresets: "QUICK PRESETS",
      importedGroup: "IMPORTED RADIOS",
      importHint:
        "Type a radio website (like listen.moe, r-a-d.io, somafm.com/groovesalad, plaza.one, gensokyoradio.net) or a direct .mp3 / .aac / .ogg / .m3u / .pls stream URL.",
      importResolving: "Resolving radio stream…",
      importConnected: (t) => `Playing live: ${t}`,
      importBuffering: "Connecting to live stream…",
      importPlayError: "Couldn't play that stream. Try a direct MP3/AAC URL or another station.",
      importMoeOffline: "moe.fm's original servers are offline. Try listen.moe or r-a-d.io instead!",
      importCorsErr: (h) =>
        `${h} blocks direct browser discovery (CORS). Paste the site's direct .mp3 / .aac / .m3u stream URL instead.`,
      importNoStream: (h) =>
        `No audio stream found on ${h}. Paste its direct .mp3 / .aac / .m3u stream URL.`,
      importInvalidUrl: "Please enter a valid http:// or https:// website or stream URL.",
      importEmptyList: "No imported radios yet.",
      importDeleted: "Removed imported radio",
      play: "Play",
      radioChannels: "RADIO CHANNELS",
      libraryGroup: "LIBRARY",
      accountGroup: "ANIME.RADIO ACCOUNT",
      prefsGroup: "PREFERENCES",
      bindBtn: "Bind Local Account",
      logoutBtn: "Logout",
      logoutConfirm: "Are you sure to logout?",
      eqGroup: "EQUALIZER",
      themeGroup: "THEME",
      apiGroup: "MOEFOU API (v2.0.1)",
      apiUrlLabel: "Base URL",
      apiTestBtn: "Test Endpoint",
      jsonLabel: "Current PlaylistItem JSON",
      errorMsg: "An error occurred, please try again.",
      listenLogged: (n) => `${n} listens logged`,
      displayName: "Name",
      handle: "Handle",
      langLabel: "Language",
      offlineNote:
        "Modeled after mariotaku/moe.fm's moefou4j API (fav_type 1 = love, 2 = ignore). Built-in Web Audio synth runs offline because api.moefou.org / moe.fm are offline.",
      emptyFavs: "No favorite songs yet.\nTap ♥ on the player screen to save songs.",
      emptyLocal: "No uploaded MP3s yet. Tap Upload Local MP3 to play your own files.",
      localTitle: "Uploaded MP3s",
      themes: { default: "Default", sandy: "Sandy", gray: "Gray", woody: "Woody", graphited: "Graphited" },
    },
    zh: {
      favorites: "喜爱的歌曲",
      albums: "专辑",
      albumDetails: "专辑详情",
      radio: "电台",
      account: "帐号",
      all: "全部",
      edit: "编辑",
      done: "完成",
      cancel: "取消",
      swipeHint: "‹ 左右任意一边滑动唤出控制栏 ›",
      tapToPlayRadio: "‹ 点击任意处开始播放直播电台 ›",
      favAdded: "已一键收藏喜爱的歌曲 ♥",
      favRemoved: "已取消收藏",
      trashed: "已跳过并移出轮播",
      undo: "撤销",
      playAll: "播放全部",
      browseAlbums: "浏览专辑",
      editFavorites: "编辑喜爱歌曲",
      uploadMp3: "上传本地 MP3",
      importRadio: "导入电台",
      importRadioRow: "导入网页电台…",
      importGroup: "输入电台网站或音频流地址",
      importUrlPlaceholder: "例如 listen.moe 或 https://…mp3",
      importNamePlaceholder: "电台名称（可选）",
      importBtn: "导入并播放电台",
      importPresets: "推荐电台预设",
      importedGroup: "已导入电台",
      importHint:
        "输入电台网站（如 listen.moe、r-a-d.io、somafm.com/groovesalad、plaza.one、gensokyoradio.net）或直链 .mp3 / .aac / .ogg / .m3u / .pls 地址即可播放。",
      importResolving: "正在解析电台音频流…",
      importConnected: (t) => `正在直播：${t}`,
      importBuffering: "正在连接直播流…",
      importPlayError: "无法播放该音频流，请尝试直链 MP3/AAC 或更换其他电台。",
      importMoeOffline: "原 moe.fm 官方服务器已停服，推荐试试 listen.moe 或 r-a-d.io！",
      importCorsErr: (h) =>
        `${h} 限制了浏览器跨域读取 (CORS)，请改用该网站的直链 .mp3 / .aac / .m3u 音频地址。`,
      importNoStream: (h) =>
        `未在 ${h} 上检测到音频流，请直接粘贴其 .mp3 / .aac / .m3u 播放地址。`,
      importInvalidUrl: "请输入有效的 http:// 或 https:// 网站或音频流地址。",
      importEmptyList: "还没有导入的电台。",
      importDeleted: "已移除该导入电台",
      play: "播放",
      radioChannels: "电台频道",
      libraryGroup: "曲库",
      accountGroup: "anime.radio 帐号",
      prefsGroup: "偏好设置",
      bindBtn: "绑定本地帐号",
      logoutBtn: "注销",
      logoutConfirm: "确定要注销吗？",
      eqGroup: "均衡器",
      themeGroup: "主题",
      apiGroup: "萌否 API (moefou4j)",
      apiUrlLabel: "接口地址",
      apiTestBtn: "测试连接",
      jsonLabel: "当前曲目 JSON 数据",
      errorMsg: "在和萌否娘联系的过程中发生了一个错误，请稍候再试～",
      listenLogged: (n) => `已记录 ${n} 次收听`,
      displayName: "昵称",
      handle: "帐号",
      langLabel: "语言",
      offlineNote:
        "数据模型参考 mariotaku/moe.fm 的 moefou4j 接口（fav_type 1 = 收藏，2 = 不再播放）。因 api.moefou.org / moe.fm 已停服，默认使用内置 Web Audio 合成电台离线播放。",
      emptyFavs: "还没有喜爱的歌曲。\n播放时点击 ♥ 即可一键收藏。",
      emptyLocal: "还没有本地音频。点击“上传本地 MP3”导入播放。",
      localTitle: "本地上传音乐",
      themes: { default: "默认", sandy: "磨砂", gray: "浅灰", woody: "木材", graphited: "石墨" },
    },
  };

  function loadSaved() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch (_) {
      return {};
    }
  }

  const saved = loadSaved();
  const initialImportedRadios = (() => {
    const existing = Array.isArray(saved.importedRadios) ? saved.importedRadios : [];
    const dismissed = Array.isArray(saved.dismissedRadioUrls) ? saved.dismissedRadioUrls : [];
    const seen = new Set();
    const byId = new Map(DEFAULT_TOP_RADIOS.map((p) => [p.id, p]));
    const bySite = new Map(DEFAULT_TOP_RADIOS.map((p) => [p.siteUrl, p]));

    // Upgrade any saved preset entries to the latest highest-quality streamUrls chain
    const merged = existing.map((r) => {
      const preset = byId.get(r.id) || (r.siteUrl ? bySite.get(r.siteUrl) : null);
      if (preset) {
        const upgraded = {
          ...r,
          streamUrl: preset.streamUrl,
          streamUrls: preset.streamUrls,
          quality: preset.quality,
        };
        seen.add(preset.siteUrl);
        return upgraded;
      }
      seen.add(r.siteUrl || r.streamUrl);
      return r;
    });

    DEFAULT_TOP_RADIOS.forEach((preset) => {
      const key = preset.siteUrl || preset.streamUrl;
      const isDismissed =
        dismissed.includes(preset.streamUrl) ||
        (preset.streamUrls || []).some((u) => dismissed.includes(u));
      if (!seen.has(key) && !isDismissed) {
        merged.push({ ...preset });
        seen.add(key);
      }
    });
    return merged;
  })();

  const defaultLiveRadioId = initialImportedRadios[0]?.id || "preset-listen-jpop";
  const shouldMigrateToRadio = !saved.defaultModeRadioV1;

  const state = {
    lang: saved.lang === "zh" ? "zh" : "en",
    screen: "player", // player | favorites | albumDetail | albums | stations | account
    controlsOpen: false,
    stationId: shouldMigrateToRadio
      ? defaultLiveRadioId
      : saved.stationId || defaultLiveRadioId,
    currentTrackId: shouldMigrateToRadio
      ? defaultLiveRadioId
      : saved.currentTrackId || defaultLiveRadioId,
    activeAlbumId: "alb-pastoral",
    favoriteIds: Array.isArray(saved.favoriteIds)
      ? saved.favoriteIds
      : builtInTracks.filter((t) => t.defaultFav).map((t) => t.id),
    favoriteAlbumIds: Array.isArray(saved.favoriteAlbumIds)
      ? saved.favoriteAlbumIds
      : ["alb-alchemy", "alb-pastoral"],
    trashedIds: Array.isArray(saved.trashedIds) ? saved.trashedIds : [],
    localTracks: [],
    dismissedRadioUrls: Array.isArray(saved.dismissedRadioUrls) ? saved.dismissedRadioUrls : [],
    importedRadios: initialImportedRadios,
    importDraftUrl: "",
    importDraftName: "",
    importStatus: null,
    importBusy: false,
    liveMeta: null, // { radioId, title, artist, album, cover }
    autoplayBlocked: false,
    editFavorites: false,
    account: saved.account || { bound: false, displayName: "Guest", handle: "" },
    studioTheme: THEMES.includes(saved.studioTheme) ? saved.studioTheme : "default",
    eq: saved.eq || { low: 0, mid: 0, high: 0 },
    apiBaseUrl: saved.apiBaseUrl || window.MoefouAPI.DEFAULT_MOEFM_BASE_URL,
    showJson: false,
    activeImgSlot: "a",
    hintDismissed: false,
  };

  audio.setEQ(state.eq.low, state.eq.mid, state.eq.high);
  moefou.configure({ mode: "offline", baseUrl: state.apiBaseUrl });

  function persist() {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          lang: state.lang,
          stationId: state.stationId,
          currentTrackId: state.currentTrackId,
          favoriteIds: state.favoriteIds.filter((id) => !id.startsWith("local-")),
          favoriteAlbumIds: state.favoriteAlbumIds,
          trashedIds: state.trashedIds.filter((id) => !id.startsWith("local-")),
          dismissedRadioUrls: state.dismissedRadioUrls.slice(0, 40),
          importedRadios: state.importedRadios.slice(0, 40),
          defaultModeRadioV1: true,
          account: state.account,
          studioTheme: state.studioTheme,
          eq: state.eq,
          apiBaseUrl: state.apiBaseUrl,
        })
      );
    } catch (_) {}
  }

  const L = () => TEXT[state.lang];
  const $ = (id) => document.getElementById(id);

  const allTracks = () => [...state.importedRadios, ...state.localTracks, ...builtInTracks];
  const getTrack = (id) => allTracks().find((t) => t.id === id) || builtInTracks[0];
  const getAlbum = (id) => albums.find((a) => a.id === id) || albums[0];
  const getStation = (id) => {
    const imp = state.importedRadios.find((r) => r.id === id);
    if (imp) {
      return { id: imp.id, name: imp.title, nameZh: imp.title, cover: imp.customCover || "assets/cover-jpop.jpg" };
    }
    return stations.find((s) => s.id === id) || stations[0];
  };

  const tTitle = (tr) => (state.lang === "zh" && tr.titleZh ? tr.titleZh : tr.title);
  const tArtist = (tr) => (state.lang === "zh" && tr.artistZh ? tr.artistZh : tr.artist);
  const aTitle = (alb) => (state.lang === "zh" ? alb.titleZh : alb.title);
  const aArtist = (alb) => (state.lang === "zh" ? alb.artistZh : alb.artist);
  const sName = (st) => (state.lang === "zh" ? st.nameZh : st.name);

  function tAlbum(tr) {
    if (tr.customAlbum) return tr.customAlbum;
    const alb = albums.find((a) => a.id === tr.albumId);
    return alb ? `${alb.code} ${aTitle(alb)}` : "Local Upload";
  }

  function tCover(tr) {
    if (tr.customCover) return tr.customCover;
    const alb = albums.find((a) => a.id === tr.albumId);
    return alb ? alb.cover : "assets/cover-jpop.jpg";
  }

  function stationQueue(stationId = state.stationId) {
    const imp = state.importedRadios.find((r) => r.id === stationId);
    if (imp) return [imp];
    const pool = allTracks().filter((tr) => !state.trashedIds.includes(tr.id));
    let raw = [];
    if (stationId === "all") raw = pool;
    else if (stationId === "favorites") {
      raw = state.favoriteIds.map((id) => pool.find((tr) => tr.id === id)).filter(Boolean);
    } else if (stationId === "local") {
      raw = state.localTracks.filter((tr) => !state.trashedIds.includes(tr.id));
    } else {
      raw = pool.filter((tr) => Array.isArray(tr.stations) && tr.stations.includes(stationId));
    }
    return new NoDuplicatesQueue(raw).getItems();
  }

  function currentPlaylistItem() {
    const tr = getTrack(state.currentTrackId);
    const alb = albums.find((a) => a.id === tr.albumId) || null;
    return toPlaylistItem(tr, alb, state.favoriteIds, state.trashedIds, state.lang);
  }

  function esc(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function fmt(sec) {
    if (!Number.isFinite(sec) || sec < 0) return "0:00";
    const s = Math.floor(sec);
    return `${Math.floor(s / 60)}:${(s % 60).toString().padStart(2, "0")}`;
  }

  /* ==================== Live Status Bar Clock ==================== */
  function updateClock() {
    const d = new Date();
    let h = d.getHours();
    const m = d.getMinutes().toString().padStart(2, "0");
    const ampm = h >= 12 ? "PM" : "AM";
    h = h % 12 || 12;
    $("status-clock").textContent = `${h}:${m} ${ampm}`;
  }
  updateClock();
  setInterval(updateClock, 20000);

  /* ==================== Toast HUD ==================== */
  let toastTimer = null;
  function showToast(msg, undoFn) {
    const el = $("ios-toast");
    $("ios-toast-msg").textContent = msg;
    const undoBtn = $("ios-toast-undo");
    undoBtn.textContent = L().undo;
    undoBtn.hidden = !undoFn;
    undoBtn.onclick = () => {
      if (undoFn) undoFn();
      el.hidden = true;
    };
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      el.hidden = true;
    }, undoFn ? 3600 : 1800);
  }

  /* ==================== iOS Screen Navigation ==================== */
  const SCREEN_ORDER = ["player", "favorites", "stations", "albums", "albumDetail", "account", "importRadio"];

  function navigate(target) {
    const prevIdx = SCREEN_ORDER.indexOf(state.screen);
    state.screen = target;
    if (target !== "favorites") state.editFavorites = false;

    document.querySelectorAll(".ios-screen").forEach((el) => {
      const name = el.dataset.screen;
      const idx = SCREEN_ORDER.indexOf(name);
      el.classList.remove("is-active", "is-behind");
      if (name === target) {
        el.classList.add("is-active");
        el.removeAttribute("inert");
      } else {
        el.setAttribute("inert", "");
        if (name === "player" || idx < prevIdx) {
          el.classList.add("is-behind");
        }
      }
    });
    const stack = $("screen-stack");
    if (stack) stack.scrollLeft = 0;

    updateJumpPills();
    renderAllScreens();
  }

  function updateJumpPills() {
    const labels =
      state.lang === "zh"
        ? {
            player: "封面",
            controls: "控制栏",
            favorites: "喜爱",
            albumDetail: "专辑详情",
            stations: "电台",
          }
        : {
            player: "Artwork",
            controls: "Controls",
            favorites: "Favorites",
            albumDetail: "Album Details",
            stations: "Radio",
          };
    document.querySelectorAll(".jump-pill").forEach((btn) => {
      const j = btn.dataset.jump;
      if (labels[j]) btn.textContent = labels[j];
      const active =
        (j === "controls" && state.screen === "player" && state.controlsOpen) ||
        (j === "player" && state.screen === "player" && !state.controlsOpen) ||
        (j !== "player" && j !== "controls" && j === state.screen);
      btn.classList.toggle("is-active", active);
    });
  }

  /* ==================== Hidden Swipe Controls ==================== */
  function setControlsOpen(open) {
    state.controlsOpen = Boolean(open);
    $("player-canvas").classList.toggle("controls-open", state.controlsOpen);
    $("ios-control-bar").setAttribute("aria-hidden", String(!state.controlsOpen));
    if (state.controlsOpen && !state.hintDismissed) {
      state.hintDismissed = true;
      $("swipe-hint").classList.add("is-hidden");
    }
    updateJumpPills();
  }

  /* ==================== Artwork Crossfade ==================== */
  let fallbackCoverForError = "assets/cover-jpop.jpg";
  ["cover-a", "cover-b"].forEach((id) => {
    const imgEl = $(id);
    imgEl.addEventListener("error", () => {
      if (imgEl.getAttribute("src") !== fallbackCoverForError) {
        imgEl.src = fallbackCoverForError;
        const backdrop = $("cover-backdrop");
        if (backdrop) backdrop.style.backgroundImage = `url("${fallbackCoverForError}")`;
      }
    });
  });

  function setCover(src, fallbackSrc = "assets/cover-jpop.jpg") {
    fallbackCoverForError = fallbackSrc;
    const backdrop = $("cover-backdrop");
    if (backdrop) backdrop.style.backgroundImage = `url("${src}")`;
    const nextSlot = state.activeImgSlot === "a" ? "b" : "a";
    const nextImg = nextSlot === "a" ? $("cover-a") : $("cover-b");
    const prevImg = nextSlot === "a" ? $("cover-b") : $("cover-a");
    if (prevImg.getAttribute("src") === src && prevImg.classList.contains("is-active")) return;
    nextImg.src = src;
    nextImg.classList.add("is-active");
    prevImg.classList.remove("is-active");
    state.activeImgSlot = nextSlot;
  }

  /* ==================== Live Radio Metadata Watcher ==================== */
  let stopNowPlaying = null;

  function syncNowPlayingWatcher(tr) {
    if (stopNowPlaying) {
      stopNowPlaying();
      stopNowPlaying = null;
    }
    state.liveMeta = null;
    if (!tr || !tr.streamUrl) return;

    stopNowPlaying = startNowPlayingWatcher(tr, (meta) => {
      if (state.currentTrackId !== tr.id) return;
      state.liveMeta = {
        radioId: tr.id,
        title: meta.title || tr.title,
        artist: meta.artist || tr.artist,
        album: meta.album || "",
        cover: meta.cover || null,
      };
      if ("mediaSession" in navigator) {
        try {
          navigator.mediaSession.metadata = new MediaMetadata({
            title: state.liveMeta.title,
            artist: state.liveMeta.artist,
            album: state.liveMeta.album || tr.title,
            artwork: [{ src: state.liveMeta.cover || tr.customCover || "assets/cover-jpop.jpg" }],
          });
        } catch (_) {}
      }
      renderPlayer();
    });
  }

  /* ==================== Audio Playback ==================== */
  function playTrack(trackId, autoPlay = true) {
    const tr = getTrack(trackId);
    state.currentTrackId = tr.id;
    audio.loadTrack(tr, autoPlay);
    syncNowPlayingWatcher(tr);
    if (autoPlay) {
      moefou.logListened(currentPlaylistItem());
    }
    persist();
    renderPlayer();
    renderAllScreens();
  }

  function togglePlay() {
    const playing = audio.toggle();
    if (playing) {
      moefou.logListened(currentPlaylistItem());
    }
    renderPlayer();
    renderAllScreens();
  }

  function nextTrack() {
    const q = stationQueue();
    const pool = q.length ? q : builtInTracks;
    const idx = pool.findIndex((tr) => tr.id === state.currentTrackId);
    const next = pool[idx === -1 ? 0 : (idx + 1) % pool.length];
    playTrack(next.id, true);
  }

  function toggleFav(trackId = state.currentTrackId) {
    const idx = state.favoriteIds.indexOf(trackId);
    if (idx === -1) {
      state.favoriteIds.unshift(trackId);
      showToast(L().favAdded);
    } else {
      state.favoriteIds.splice(idx, 1);
      showToast(L().favRemoved);
    }
    persist();
    renderPlayer();
    renderFavorites();
  }

  function trashCurrent() {
    const id = state.currentTrackId;
    if (state.importedRadios.some((r) => r.id === id)) {
      state.stationId = "pastoral";
      const q = stationQueue("pastoral");
      playTrack(q.length ? q[0].id : "trk-01", true);
      showToast(L().trashed);
      return;
    }
    if (!state.trashedIds.includes(id)) {
      state.trashedIds.push(id);
      persist();
    }
    nextTrack();
    showToast(L().trashed, () => {
      state.trashedIds = state.trashedIds.filter((x) => x !== id);
      persist();
      playTrack(id, true);
    });
  }

  audio.onTimeUpdate = (cur, dur) => {
    const fill = $("mini-scrub-fill");
    if (!Number.isFinite(dur) || dur === Infinity) {
      fill.classList.add("is-live");
      return;
    }
    fill.classList.remove("is-live");
    const pct = dur > 0 ? Math.min(100, (cur / dur) * 100) : 0;
    fill.style.width = `${pct}%`;
  };
  audio.onEnded = () => nextTrack();
  let isBooting = true;
  let unlockListenersActive = false;

  function armAutoplayUnlock() {
    if (unlockListenersActive) return;
    unlockListenersActive = true;
    const events = ["pointerdown", "touchstart", "click", "keydown"];
    const unlock = (e) => {
      events.forEach((ev) => window.removeEventListener(ev, unlock, true));
      unlockListenersActive = false;
      state.autoplayBlocked = false;
      // Don't double-toggle if the user explicitly clicked the Play button itself
      if (e && e.target && e.target.closest && e.target.closest("#ctrl-play")) return;
      if (!audio.isPlaying) {
        audio.play();
        renderPlayer();
      }
    };
    events.forEach((ev) => window.addEventListener(ev, unlock, { capture: true, passive: true }));
  }

  audio.onStreamStatus = (status) => {
    if (status === "autoplay-blocked") {
      state.autoplayBlocked = true;
      $("swipe-hint").classList.remove("is-hidden");
      armAutoplayUnlock();
    } else if (status === "playing") {
      state.autoplayBlocked = false;
      setTimeout(() => {
        if (!state.autoplayBlocked) $("swipe-hint").classList.add("is-hidden");
      }, 3600);
    } else if (status === "buffering" && !isBooting) {
      showToast(L().importBuffering);
    } else if (status === "error") {
      showToast(L().importPlayError);
    }
    renderPlayer();
  };

  /* ==================== Render Screens ==================== */
  function renderPlayer() {
    const tr = getTrack(state.currentTrackId);
    const st = getStation(state.stationId);
    const live = state.liveMeta && state.liveMeta.radioId === tr.id ? state.liveMeta : null;
    document.body.dataset.studioTheme = state.studioTheme;

    const baseCover = tCover(tr);
    setCover(live && live.cover ? live.cover : baseCover, baseCover);

    const titleEl = $("meta-title");
    const displayTitle = live ? live.title : tTitle(tr);
    if (displayTitle.length > 22) {
      titleEl.classList.add("is-marquee");
      titleEl.innerHTML = `<span>${esc(displayTitle)}</span>`;
    } else {
      titleEl.classList.remove("is-marquee");
      titleEl.textContent = displayTitle;
    }
    $("meta-artist").textContent = live ? live.artist : tArtist(tr);
    $("meta-album").textContent = live
      ? live.album
        ? `${live.album} · LIVE · ${tr.title}`
        : `LIVE · ${tr.title}`
      : tAlbum(tr);
    const hintEl = $("swipe-hint");
    hintEl.textContent = state.autoplayBlocked ? L().tapToPlayRadio : L().swipeHint;
    hintEl.classList.toggle("is-autoplay-cta", state.autoplayBlocked);
    $("studio-lang-btn").textContent = state.lang === "en" ? "中文" : "EN";
    $("studio-radio-btn").textContent = state.lang === "zh" ? "+ 电台" : "+ Radio";
    $("glyph-play").style.display = audio.isPlaying ? "none" : "block";
    $("glyph-pause").style.display = audio.isPlaying ? "block" : "none";
    $("glyph-play").toggleAttribute("hidden", audio.isPlaying);
    $("glyph-pause").toggleAttribute("hidden", !audio.isPlaying);
    $("mini-scrub-fill").classList.toggle("is-live", Boolean(tr.streamUrl) && audio.isPlaying);
    $("ctrl-fav").classList.toggle("is-fav", state.favoriteIds.includes(tr.id));
    updateJumpPills();

    document.querySelectorAll("[data-station-label]").forEach((el) => {
      el.textContent = st.id === "pastoral" ? "Pastoral" : sName(st);
    });
  }

  function renderFavorites() {
    const text = L();
    $("fav-nav-title").textContent = text.favorites;
    $("fav-btn-left").textContent = text.radio;
    $("fav-btn-right").textContent = state.editFavorites ? text.done : text.all;

    const list = $("fav-list");
    list.innerHTML = "";
    const favs = state.favoriteIds
      .map((id) => allTracks().find((tr) => tr.id === id))
      .filter(Boolean);

    if (!favs.length) {
      list.innerHTML = `<li class="empty-ios">${esc(text.emptyFavs).replace(/\n/g, "<br>")}</li>`;
      return;
    }

    favs.forEach((tr) => {
      const isPlaying = tr.id === state.currentTrackId;
      const li = document.createElement("li");
      li.className = `ios-row${isPlaying ? " is-playing" : ""}`;
      li.innerHTML = `
        ${state.editFavorites ? `<button class="delete-circle" type="button" aria-label="Remove">−</button>` : ""}
        <div class="ios-row-text">
          <div class="ios-row-title">${isPlaying ? `<span class="playing-dot"></span> ` : ""}${esc(tTitle(tr))}</div>
          <div class="ios-row-sub">${esc(tAlbum(tr))}</div>
        </div>
        <div class="ios-row-right">
          ${state.editFavorites ? "" : `<span class="chevron">›</span>`}
        </div>
      `;
      li.addEventListener("click", (e) => {
        if (e.target.closest(".delete-circle")) {
          e.stopPropagation();
          toggleFav(tr.id);
          return;
        }
        if (state.editFavorites) return;
        playTrack(tr.id, true);
        navigate("player");
      });
      list.appendChild(li);
    });
  }

  function renderAlbums() {
    const text = L();
    $("albums-nav-title").textContent = text.albums;
    $("albums-btn-left").querySelector("span").textContent = state.lang === "zh" ? "喜爱" : "Favorites";
    $("albums-btn-right").textContent = text.radio;

    const list = $("albums-list");
    list.innerHTML = "";
    albums.forEach((alb) => {
      const li = document.createElement("li");
      li.className = "ios-row";
      li.innerHTML = `
        <img class="ios-row-thumb" src="${esc(alb.cover)}" alt="" />
        <div class="ios-row-text">
          <div class="ios-row-title">${esc(aTitle(alb))}</div>
          <div class="ios-row-sub">${esc(alb.releaseDate)} · ${esc(aArtist(alb))}</div>
        </div>
        <div class="ios-row-right"><span class="chevron">›</span></div>
      `;
      li.addEventListener("click", () => {
        state.activeAlbumId = alb.id;
        navigate("albumDetail");
      });
      list.appendChild(li);
    });
  }

  function renderAlbumDetail() {
    const text = L();
    const alb = getAlbum(state.activeAlbumId);
    const albTracks = builtInTracks.filter((tr) => tr.albumId === alb.id);
    const isFav = state.favoriteAlbumIds.includes(alb.id);

    $("detail-nav-title").textContent = text.albumDetails;
    $("detail-btn-left").querySelector("span").textContent = text.albums;
    $("detail-btn-right").textContent = text.all;

    $("album-hero").innerHTML = `
      <img class="album-hero-cover" src="${esc(alb.cover)}" alt="" />
      <div class="album-hero-info">
        <h3 class="album-hero-title">${esc(aTitle(alb))}</h3>
        <p class="album-hero-date">${esc(alb.releaseDate)}</p>
        <p class="album-hero-artist">${esc(aArtist(alb))}</p>
        <p class="album-hero-sub">${esc(alb.code)}</p>
      </div>
      <button class="album-fav-btn${isFav ? " is-fav" : ""}" id="alb-fav-toggle" type="button" aria-label="Favorite Album">♥</button>
    `;
    $("alb-fav-toggle").addEventListener("click", () => {
      const idx = state.favoriteAlbumIds.indexOf(alb.id);
      if (idx === -1) state.favoriteAlbumIds.push(alb.id);
      else state.favoriteAlbumIds.splice(idx, 1);
      persist();
      renderAlbumDetail();
    });

    const ul = $("album-track-list");
    ul.innerHTML = "";
    albTracks.forEach((tr) => {
      const isPlaying = tr.id === state.currentTrackId;
      const li = document.createElement("li");
      li.className = `ios-row${isPlaying ? " is-playing" : ""}`;
      li.innerHTML = `
        <div class="ios-row-text">
          <div class="ios-row-title">${isPlaying ? `<span class="playing-dot"></span> ` : ""}${esc(tTitle(tr))}</div>
        </div>
        <div class="ios-row-right">${fmt(tr.duration)}</div>
      `;
      li.addEventListener("click", () => {
        state.stationId = "all";
        playTrack(tr.id, true);
        navigate("player");
      });
      ul.appendChild(li);
    });
  }

  function renderStations() {
    const text = L();
    $("stations-nav-title").textContent = text.radio;
    $("stations-btn-left").textContent = state.lang === "zh" ? "喜爱" : "Favorites";
    $("stations-btn-right").textContent = text.account;

    const body = $("stations-body");
    body.innerHTML = `
      ${state.importedRadios.length ? `<div class="group-label">${text.importedGroup} (${state.importedRadios.length})</div><ul class="grouped-card" id="imp-st-card"></ul>` : ""}
      <div class="group-label">${text.radioChannels}</div>
      <ul class="grouped-card" id="st-card"></ul>
      <div class="group-label">${text.libraryGroup}</div>
      <ul class="grouped-card" id="lib-card"></ul>
    `;

    const stCard = body.querySelector("#st-card");
    stations.forEach((st) => {
      const li = document.createElement("li");
      li.className = "grouped-row";
      const active = st.id === state.stationId;
      li.innerHTML = `
        <span>${esc(sName(st))}</span>
        ${active ? `<span class="grouped-check">✓</span>` : ""}
      `;
      li.addEventListener("click", () => {
        state.stationId = st.id;
        const q = stationQueue(st.id);
        if (st.id === "local" && !q.length) {
          showToast(text.emptyLocal);
          return;
        }
        if (q.length) playTrack(q[0].id, true);
        else renderPlayer();
        navigate("player");
      });
      stCard.appendChild(li);
    });

    const impCard = body.querySelector("#imp-st-card");
    if (impCard) {
      state.importedRadios.forEach((r) => {
        const li = document.createElement("li");
        li.className = "grouped-row";
        const active = r.id === state.stationId || r.id === state.currentTrackId;
        li.innerHTML = `
          <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(r.title)}</span>
          ${active ? `<span class="grouped-check">✓</span>` : `<span class="chevron">›</span>`}
        `;
        li.addEventListener("click", () => {
          state.stationId = r.id;
          playTrack(r.id, true);
          navigate("player");
        });
        impCard.appendChild(li);
      });
    }

    const libCard = body.querySelector("#lib-card");
    [
      { label: text.importRadioRow, act: () => navigate("importRadio") },
      { label: text.favorites, act: () => navigate("favorites") },
      { label: text.albums, act: () => navigate("albums") },
      { label: text.uploadMp3, act: () => $("file-input-audio").click() },
    ].forEach((item) => {
      const li = document.createElement("li");
      li.className = "grouped-row";
      li.innerHTML = `<span>${esc(item.label)}</span><span class="chevron">›</span>`;
      li.addEventListener("click", item.act);
      libCard.appendChild(li);
    });
  }

  function renderAccount() {
    const text = L();
    $("account-nav-title").textContent = text.account;
    $("account-btn-left").querySelector("span").textContent = text.radio;
    $("account-btn-right").textContent = text.done;

    const itemJson = JSON.stringify(currentPlaylistItem(), null, 2);
    const body = $("account-body");
    body.innerHTML = `
      <div class="group-label">${text.accountGroup}</div>
      <ul class="grouped-card">
        <li class="grouped-row" style="cursor:default;">
          <input id="acc-name" class="grouped-input" placeholder="${esc(text.displayName)}" value="${esc(state.account.displayName)}" />
        </li>
        <li class="grouped-row" style="cursor:default;">
          <input id="acc-handle" class="grouped-input" placeholder="${esc(text.handle)}" value="${esc(state.account.handle)}" />
        </li>
      </ul>
      <button id="acc-save" class="grouped-action-btn" type="button">${text.bindBtn}</button>
      ${state.account.bound ? `<button id="acc-logout" class="grouped-action-btn is-danger" type="button">${text.logoutBtn}</button>` : ""}
      <div class="grouped-note">${esc(text.offlineNote)}</div>

      <div class="group-label">${text.eqGroup}</div>
      <ul class="grouped-card">
        <li class="grouped-row" style="cursor:default;flex-direction:column;align-items:stretch;gap:6px;">
          <div class="theme-pills">
            ${Object.keys(EQ_PRESETS)
              .map((k) => {
                const p = EQ_PRESETS[k];
                const isMatch =
                  p.low === state.eq.low && p.mid === state.eq.mid && p.high === state.eq.high;
                return `<button type="button" class="theme-chip${isMatch ? " is-active" : ""}" data-eq-preset="${k}">${k.toUpperCase()}</button>`;
              })
              .join("")}
          </div>
          <div class="eq-slider-row"><span>Bass</span><input id="eq-low" type="range" min="-12" max="12" step="1" value="${state.eq.low}" /><span class="eq-val" id="eq-low-val">${state.eq.low}dB</span></div>
          <div class="eq-slider-row"><span>Mid</span><input id="eq-mid" type="range" min="-12" max="12" step="1" value="${state.eq.mid}" /><span class="eq-val" id="eq-mid-val">${state.eq.mid}dB</span></div>
          <div class="eq-slider-row"><span>High</span><input id="eq-high" type="range" min="-12" max="12" step="1" value="${state.eq.high}" /><span class="eq-val" id="eq-high-val">${state.eq.high}dB</span></div>
        </li>
      </ul>

      <div class="group-label">${text.themeGroup}</div>
      <ul class="grouped-card">
        <li class="grouped-row" style="cursor:default;">
          <div class="theme-pills">
            ${THEMES.map(
              (th) =>
                `<button type="button" class="theme-chip${state.studioTheme === th ? " is-active" : ""}" data-studio-theme="${th}">${esc(text.themes[th])}</button>`
            ).join("")}
          </div>
        </li>
      </ul>

      <div class="group-label">${text.prefsGroup}</div>
      <ul class="grouped-card">
        <li class="grouped-row" id="acc-lang-toggle">
          <span>${text.langLabel}</span>
          <span style="color:#4a6fa5;">${state.lang === "en" ? "English ›" : "中文 ›"}</span>
        </li>
        <li class="grouped-row" id="acc-upload-row">
          <span>${text.uploadMp3}</span>
          <span class="chevron">›</span>
        </li>
        <li class="grouped-row" style="cursor:default;">
          <span>${text.listenLogged(moefou.listenLog.length)}</span>
          <span style="font-size:11px;color:#6c7789;">fav_type 1/2</span>
        </li>
      </ul>

      <div class="group-label">${text.apiGroup}</div>
      <ul class="grouped-card">
        <li class="grouped-row" style="cursor:default;">
          <input id="api-url-input" class="grouped-input" placeholder="${esc(text.apiUrlLabel)}" value="${esc(state.apiBaseUrl)}" />
        </li>
        <li class="grouped-row" id="api-test-row">
          <span>${text.apiTestBtn}</span>
          <span class="chevron">›</span>
        </li>
        <li class="grouped-row" id="api-json-toggle">
          <span>${text.jsonLabel}</span>
          <span class="chevron">${state.showJson ? "▾" : "›"}</span>
        </li>
      </ul>
      ${state.showJson ? `<pre class="json-preview">${esc(itemJson)}</pre>` : ""}
    `;

    body.querySelector("#acc-save").addEventListener("click", () => {
      state.account = {
        bound: true,
        displayName: body.querySelector("#acc-name").value.trim() || "Moe Fan",
        handle: body.querySelector("#acc-handle").value.trim() || "moe_user",
      };
      persist();
      renderAccount();
      showToast(state.lang === "zh" ? "帐号已绑定！" : "Account bound!");
    });

    const logoutBtn = body.querySelector("#acc-logout");
    if (logoutBtn) {
      logoutBtn.addEventListener("click", () => openLogoutSheet());
    }

    function applyEQ() {
      state.eq = {
        low: Number(body.querySelector("#eq-low").value),
        mid: Number(body.querySelector("#eq-mid").value),
        high: Number(body.querySelector("#eq-high").value),
      };
      body.querySelector("#eq-low-val").textContent = `${state.eq.low}dB`;
      body.querySelector("#eq-mid-val").textContent = `${state.eq.mid}dB`;
      body.querySelector("#eq-high-val").textContent = `${state.eq.high}dB`;
      body.querySelectorAll("[data-eq-preset]").forEach((chip) => {
        const p = EQ_PRESETS[chip.dataset.eqPreset];
        chip.classList.toggle(
          "is-active",
          p.low === state.eq.low && p.mid === state.eq.mid && p.high === state.eq.high
        );
      });
      audio.setEQ(state.eq.low, state.eq.mid, state.eq.high);
      persist();
    }
    ["eq-low", "eq-mid", "eq-high"].forEach((id) =>
      body.querySelector(`#${id}`).addEventListener("input", applyEQ)
    );
    body.querySelectorAll("[data-eq-preset]").forEach((btn) =>
      btn.addEventListener("click", () => {
        const p = EQ_PRESETS[btn.dataset.eqPreset];
        body.querySelector("#eq-low").value = p.low;
        body.querySelector("#eq-mid").value = p.mid;
        body.querySelector("#eq-high").value = p.high;
        applyEQ();
      })
    );

    body.querySelectorAll("[data-studio-theme]").forEach((btn) =>
      btn.addEventListener("click", () => {
        state.studioTheme = btn.dataset.studioTheme;
        persist();
        renderPlayer();
        renderAccount();
      })
    );

    body.querySelector("#acc-lang-toggle").addEventListener("click", toggleLang);
    body.querySelector("#acc-upload-row").addEventListener("click", () => $("file-input-audio").click());
    body.querySelector("#api-test-row").addEventListener("click", async () => {
      state.apiBaseUrl = body.querySelector("#api-url-input").value.trim();
      persist();
      moefou.configure({ mode: "custom", baseUrl: state.apiBaseUrl });
      try {
        await moefou.fetchRemotePlaylist(state.stationId);
        showToast("API OK!");
      } catch (_) {
        showToast(text.errorMsg);
      } finally {
        moefou.configure({ mode: "offline" });
      }
    });
    body.querySelector("#api-json-toggle").addEventListener("click", () => {
      state.showJson = !state.showJson;
      renderAccount();
    });
  }

  function openLogoutSheet() {
    const text = L();
    const box = $("sheet-options");
    box.innerHTML = "";
    $("sheet-cancel").textContent = text.cancel;
    const confirmBtn = document.createElement("button");
    confirmBtn.type = "button";
    confirmBtn.className = "sheet-btn";
    confirmBtn.style.color = "#c82525";
    confirmBtn.textContent = text.logoutConfirm;
    confirmBtn.addEventListener("click", () => {
      $("ios-sheet-backdrop").hidden = true;
      state.account = { bound: false, displayName: "Guest", handle: "" };
      persist();
      renderAccount();
    });
    box.appendChild(confirmBtn);
    $("ios-sheet-backdrop").hidden = false;
  }

  /* ==================== Import Web Radio Screen ==================== */
  async function runRadioImport(rawUrl, customName = "") {
    const text = L();
    state.importDraftUrl = rawUrl;
    state.importDraftName = customName;
    state.importBusy = true;
    state.importStatus = { kind: "info", msg: text.importResolving };
    renderImportRadio();

    try {
      const resolved = await resolveRadioSource(rawUrl);
      const finalTitle = customName.trim() || resolved.title;
      const existing = state.importedRadios.find(
        (r) => r.streamUrl === resolved.streamUrl || (resolved.siteUrl && r.siteUrl === resolved.siteUrl)
      );
      let entry = existing;
      if (!entry) {
        entry = {
          id: `radio-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          albumId: null,
          title: finalTitle,
          artist: resolved.artist,
          customAlbum: `LIVE · ${resolved.host}`,
          customCover: resolved.cover || "assets/cover-jpop.jpg",
          streamUrl: resolved.streamUrl,
          streamUrls: resolved.streamUrls || [resolved.streamUrl],
          quality: resolved.quality || null,
          siteUrl: resolved.siteUrl,
          duration: Infinity,
          stations: ["all"],
        };
        state.importedRadios.unshift(entry);
      } else {
        entry.streamUrl = resolved.streamUrl;
        entry.streamUrls = resolved.streamUrls || [resolved.streamUrl];
        entry.quality = resolved.quality || entry.quality || null;
        if (customName.trim()) entry.title = finalTitle;
      }
      state.importBusy = false;
      state.importStatus = { kind: "ok", msg: text.importConnected(entry.title) };
      state.stationId = entry.id;
      persist();
      playTrack(entry.id, true);
      navigate("player");
      setControlsOpen(true);
      showToast(text.importConnected(entry.title));
    } catch (err) {
      state.importBusy = false;
      let msg = text.importInvalidUrl;
      if (err && err.message === "MOE_FM_OFFLINE") msg = text.importMoeOffline;
      else if (err && (err.message === "CORS_OR_NETWORK" || err.message === "PLAYLIST_UNREADABLE")) {
        msg = text.importCorsErr(err.host || rawUrl);
      } else if (err && err.message === "NO_STREAM_FOUND") {
        msg = text.importNoStream(err.host || rawUrl);
      }
      state.importStatus = { kind: "error", msg };
      renderImportRadio();
    }
  }

  function renderImportRadio() {
    const text = L();
    $("import-nav-title").textContent = text.importRadio;
    $("import-btn-left").querySelector("span").textContent = text.radio;
    $("import-btn-right").textContent = text.play;

    const body = $("import-body");
    body.innerHTML = `
      <div class="group-label">${text.importGroup}</div>
      <ul class="grouped-card">
        <li class="grouped-row" style="cursor:default;">
          <input id="imp-url" class="grouped-input" type="url" inputmode="url" placeholder="${esc(text.importUrlPlaceholder)}" value="${esc(state.importDraftUrl)}" />
        </li>
        <li class="grouped-row" style="cursor:default;">
          <input id="imp-name" class="grouped-input" placeholder="${esc(text.importNamePlaceholder)}" value="${esc(state.importDraftName)}" />
        </li>
      </ul>
      <button id="imp-submit" class="grouped-action-btn" type="button" ${state.importBusy ? "disabled" : ""}>${state.importBusy ? text.importResolving : text.importBtn}</button>
      ${state.importStatus ? `<div class="import-status is-${state.importStatus.kind}">${esc(state.importStatus.msg)}</div>` : ""}
      <div class="grouped-note">${esc(text.importHint)}</div>

      <div class="group-label">${text.importPresets}</div>
      <ul class="grouped-card">
        <li class="grouped-row" style="cursor:default;">
          <div class="theme-pills" id="imp-presets">
            ${RADIO_PRESETS.map(
              (p) =>
                `<button type="button" class="theme-chip" data-preset-url="${esc(p.url)}" data-preset-label="${esc(p.label)}">${esc(p.label)}</button>`
            ).join("")}
          </div>
        </li>
      </ul>

      <div class="group-label">${text.importedGroup}</div>
      <ul class="grouped-card" id="imp-saved-list"></ul>
    `;

    const urlInput = body.querySelector("#imp-url");
    const nameInput = body.querySelector("#imp-name");
    urlInput.addEventListener("input", () => (state.importDraftUrl = urlInput.value));
    nameInput.addEventListener("input", () => (state.importDraftName = nameInput.value));
    urlInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") runRadioImport(urlInput.value, nameInput.value);
    });
    body.querySelector("#imp-submit").addEventListener("click", () => {
      runRadioImport(urlInput.value, nameInput.value);
    });

    body.querySelectorAll("[data-preset-url]").forEach((btn) =>
      btn.addEventListener("click", () => {
        urlInput.value = btn.dataset.presetUrl;
        nameInput.value = "";
        runRadioImport(btn.dataset.presetUrl, "");
      })
    );

    const savedList = body.querySelector("#imp-saved-list");
    if (!state.importedRadios.length) {
      savedList.innerHTML = `<li class="grouped-row" style="cursor:default;color:#7a8596;font-weight:500;">${esc(text.importEmptyList)}</li>`;
    } else {
      state.importedRadios.forEach((r) => {
        const li = document.createElement("li");
        li.className = "grouped-row";
        li.innerHTML = `
          <button class="delete-circle" type="button" aria-label="Delete">−</button>
          <span style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(r.title)}</span>
          <span class="chevron">›</span>
        `;
        li.addEventListener("click", (e) => {
          if (e.target.closest(".delete-circle")) {
            e.stopPropagation();
            if (r.streamUrl && !state.dismissedRadioUrls.includes(r.streamUrl)) {
              state.dismissedRadioUrls.push(r.streamUrl);
            }
            state.importedRadios = state.importedRadios.filter((x) => x.id !== r.id);
            state.favoriteIds = state.favoriteIds.filter((id) => id !== r.id);
            if (state.stationId === r.id) state.stationId = "pastoral";
            if (state.currentTrackId === r.id) playTrack("trk-01", false);
            persist();
            showToast(text.importDeleted);
            renderAllScreens();
            return;
          }
          state.stationId = r.id;
          playTrack(r.id, true);
          navigate("player");
        });
        savedList.appendChild(li);
      });
    }
  }

  function renderAllScreens() {
    renderPlayer();
    renderFavorites();
    renderAlbums();
    renderAlbumDetail();
    renderStations();
    renderAccount();
    renderImportRadio();
  }

  function toggleLang() {
    state.lang = state.lang === "en" ? "zh" : "en";
    persist();
    renderAllScreens();
  }

  /* ==================== Authentic iOS 6 Action Sheet ==================== */
  function openActionSheet() {
    const text = L();
    const box = $("sheet-options");
    box.innerHTML = "";
    $("sheet-cancel").textContent = text.cancel;

    const actions = [
      {
        label: text.playAll,
        run: () => {
          state.stationId = "favorites";
          const q = stationQueue("favorites");
          if (q.length) playTrack(q[0].id, true);
          navigate("player");
        },
      },
      { label: text.browseAlbums, run: () => navigate("albums") },
      {
        label: text.editFavorites,
        run: () => {
          state.editFavorites = true;
          renderFavorites();
        },
      },
      { label: text.importRadio, run: () => navigate("importRadio") },
      { label: text.uploadMp3, run: () => $("file-input-audio").click() },
    ];

    actions.forEach((a) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "sheet-btn";
      btn.textContent = a.label;
      btn.addEventListener("click", () => {
        $("ios-sheet-backdrop").hidden = true;
        a.run();
      });
      box.appendChild(btn);
    });

    $("ios-sheet-backdrop").hidden = false;
  }

  /* ==================== Local MP3 Upload ==================== */
  function importAudioFiles(fileList) {
    const files = Array.from(fileList || []).filter(
      (f) => f.type.startsWith("audio/") || /\.(mp3|wav|ogg|m4a|flac)$/i.test(f.name)
    );
    if (!files.length) return;
    files.forEach((file) => {
      const base = file.name.replace(/\.[^/.]+$/, "");
      const parts = base.split(/\s*[-–]\s*/);
      state.localTracks.unshift({
        id: `local-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        albumId: null,
        title: parts.length >= 2 ? parts.slice(1).join(" - ").trim() : base,
        artist: parts.length >= 2 ? parts[0].trim() : "Local Artist",
        customAlbum: L().localTitle,
        customCover: "assets/cover-jpop.jpg",
        duration: 0,
        fileUrl: URL.createObjectURL(file),
        stations: ["local", "all"],
      });
    });
    state.stationId = "local";
    playTrack(state.localTracks[0].id, true);
    navigate("player");
    setControlsOpen(true);
    showToast(`${files.length} MP3 added`);
  }

  /* ==================== Wire Events & Swipe Gestures ==================== */
  const canvas = $("player-canvas");
  let drag = null;

  canvas.addEventListener("pointerdown", (e) => {
    if (e.target.closest("#ios-control-bar")) return;
    drag = { x: e.clientX, y: e.clientY, t: Date.now() };
  });

  canvas.addEventListener("pointerup", (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.x;
    const dy = e.clientY - drag.y;
    const dt = Date.now() - drag.t;
    drag = null;

    // Swipe from either left or right side ("哪边都可以滑！") reveals hidden controls
    if (Math.abs(dx) > 36 && Math.abs(dx) > Math.abs(dy)) {
      setControlsOpen(true);
      return;
    }
    if (dy < -36) {
      setControlsOpen(true);
      return;
    }
    if (dy > 40) {
      setControlsOpen(false);
      return;
    }
    if (dt < 380 && Math.hypot(dx, dy) < 12) {
      setControlsOpen(!state.controlsOpen);
    }
  });

  $("ctrl-play").addEventListener("click", (e) => {
    e.stopPropagation();
    togglePlay();
  });
  $("ctrl-fav").addEventListener("click", (e) => {
    e.stopPropagation();
    toggleFav();
  });
  $("ctrl-trash").addEventListener("click", (e) => {
    e.stopPropagation();
    trashCurrent();
  });
  $("ctrl-next").addEventListener("click", (e) => {
    e.stopPropagation();
    nextTrack();
  });
  $("ctrl-list").addEventListener("click", (e) => {
    e.stopPropagation();
    navigate("favorites");
  });

  $("mini-scrub").addEventListener("click", (e) => {
    e.stopPropagation();
    const rect = e.currentTarget.getBoundingClientRect();
    const pct = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    audio.seek(pct * audio.getDuration());
  });

  // Nav bar buttons
  $("fav-btn-left").addEventListener("click", () => navigate("stations"));
  $("fav-btn-right").addEventListener("click", () => {
    if (state.editFavorites) {
      state.editFavorites = false;
      renderFavorites();
    } else {
      openActionSheet();
    }
  });
  $("detail-btn-left").addEventListener("click", () => navigate("albums"));
  $("detail-btn-right").addEventListener("click", () => {
    const albTracks = builtInTracks.filter((tr) => tr.albumId === state.activeAlbumId);
    if (albTracks.length) {
      state.stationId = "all";
      playTrack(albTracks[0].id, true);
      navigate("player");
    }
  });
  $("albums-btn-left").addEventListener("click", () => navigate("favorites"));
  $("albums-btn-right").addEventListener("click", () => navigate("stations"));
  $("stations-btn-left").addEventListener("click", () => navigate("favorites"));
  $("stations-btn-right").addEventListener("click", () => navigate("account"));
  $("account-btn-left").addEventListener("click", () => navigate("stations"));
  $("account-btn-right").addEventListener("click", () => navigate("stations"));
  $("import-btn-left").addEventListener("click", () => navigate("stations"));
  $("import-btn-right").addEventListener("click", () => {
    const u = $("imp-url")?.value || state.importDraftUrl;
    const n = $("imp-name")?.value || state.importDraftName;
    if (u) runRadioImport(u, n);
  });

  // Glossy blue bottom station bar ("Pastoral") always returns to Player!
  ["fav-bottom-bar", "detail-bottom-bar", "albums-bottom-bar", "stations-bottom-bar", "account-bottom-bar", "import-bottom-bar"].forEach(
    (id) => $(id).addEventListener("click", () => navigate("player"))
  );
  $("iphone-home-btn").addEventListener("click", () => {
    navigate("player");
    setControlsOpen(false);
  });

  $("sheet-cancel").addEventListener("click", () => ($("ios-sheet-backdrop").hidden = true));
  $("ios-sheet-backdrop").addEventListener("click", (e) => {
    if (e.target === e.currentTarget) $("ios-sheet-backdrop").hidden = true;
  });

  // Minimal desktop studio chrome
  $("studio-lang-btn").addEventListener("click", toggleLang);
  $("studio-radio-btn").addEventListener("click", () => navigate("importRadio"));
  $("studio-upload-btn").addEventListener("click", () => $("file-input-audio").click());
  $("file-input-audio").addEventListener("change", (e) => {
    importAudioFiles(e.target.files);
    e.target.value = "";
  });

  document.querySelectorAll(".jump-pill").forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = btn.dataset.jump;
      if (target === "player") {
        navigate("player");
        setControlsOpen(false);
      } else if (target === "controls") {
        navigate("player");
        setControlsOpen(true);
      } else {
        navigate(target);
      }
    });
  });

  window.addEventListener("keydown", (e) => {
    if (["INPUT", "TEXTAREA"].includes(document.activeElement?.tagName)) return;
    if (e.code === "Space") {
      e.preventDefault();
      togglePlay();
    } else if (e.key === "ArrowRight") {
      nextTrack();
    } else if (e.key.toLowerCase() === "c") {
      setControlsOpen(!state.controlsOpen);
    } else if (e.key.toLowerCase() === "f") {
      toggleFav();
    }
  });

  setTimeout(() => {
    if (!state.autoplayBlocked) $("swipe-hint").classList.add("is-hidden");
  }, 4800);

  // Boot directly into default Live Radio mode and start playing automatically
  const bootTrack = getTrack(state.currentTrackId);
  persist();
  audio.loadTrack(bootTrack, true);
  syncNowPlayingWatcher(bootTrack);
  isBooting = false;
  renderAllScreens();
  updateJumpPills();
})();
