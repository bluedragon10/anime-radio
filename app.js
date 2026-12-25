/* Moe FM · 萌否电台 — Authentic iOS 6 App Controller */
(function () {
  const { albums, tracks: builtInTracks, stations } = window.MOE_FM_DATA;
  const {
    FAV_TYPE_LOVE,
    FAV_TYPE_IGNORE,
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
      favAdded: "Saved to Favorites ♥",
      favRemoved: "Removed from Favorites",
      trashed: "Skipped & trashed",
      undo: "Undo",
      playAll: "Play All",
      browseAlbums: "Browse Albums",
      editFavorites: "Edit Favorites",
      uploadMp3: "Upload Local MP3",
      radioChannels: "RADIO CHANNELS",
      libraryGroup: "LIBRARY",
      accountGroup: "MOE FM ACCOUNT",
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
      favAdded: "已一键收藏喜爱的歌曲 ♥",
      favRemoved: "已取消收藏",
      trashed: "已跳过并移出轮播",
      undo: "撤销",
      playAll: "播放全部",
      browseAlbums: "浏览专辑",
      editFavorites: "编辑喜爱歌曲",
      uploadMp3: "上传本地 MP3",
      radioChannels: "电台频道",
      libraryGroup: "曲库",
      accountGroup: "萌否帐号",
      prefsGroup: "偏好设置",
      bindBtn: "绑定萌否本地帐号",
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
  const state = {
    lang: saved.lang === "zh" ? "zh" : "en",
    screen: "player", // player | favorites | albumDetail | albums | stations | account
    controlsOpen: false,
    stationId: saved.stationId || "pastoral",
    currentTrackId: saved.currentTrackId || "trk-01",
    activeAlbumId: "alb-pastoral",
    favoriteIds: Array.isArray(saved.favoriteIds)
      ? saved.favoriteIds
      : builtInTracks.filter((t) => t.defaultFav).map((t) => t.id),
    favoriteAlbumIds: Array.isArray(saved.favoriteAlbumIds)
      ? saved.favoriteAlbumIds
      : ["alb-alchemy", "alb-pastoral"],
    trashedIds: Array.isArray(saved.trashedIds) ? saved.trashedIds : [],
    localTracks: [],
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

  const allTracks = () => [...state.localTracks, ...builtInTracks];
  const getTrack = (id) => allTracks().find((t) => t.id === id) || builtInTracks[0];
  const getAlbum = (id) => albums.find((a) => a.id === id) || albums[0];
  const getStation = (id) => stations.find((s) => s.id === id) || stations[0];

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
  const SCREEN_ORDER = ["player", "favorites", "stations", "albums", "albumDetail", "account"];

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
  function setCover(src) {
    const nextSlot = state.activeImgSlot === "a" ? "b" : "a";
    const nextImg = nextSlot === "a" ? $("cover-a") : $("cover-b");
    const prevImg = nextSlot === "a" ? $("cover-b") : $("cover-a");
    if (prevImg.getAttribute("src") === src && prevImg.classList.contains("is-active")) return;
    nextImg.src = src;
    nextImg.classList.add("is-active");
    prevImg.classList.remove("is-active");
    state.activeImgSlot = nextSlot;
  }

  /* ==================== Audio Playback ==================== */
  function playTrack(trackId, autoPlay = true) {
    const tr = getTrack(trackId);
    state.currentTrackId = tr.id;
    audio.loadTrack(tr, autoPlay);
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
    const pct = dur > 0 ? Math.min(100, (cur / dur) * 100) : 0;
    $("mini-scrub-fill").style.width = `${pct}%`;
  };
  audio.onEnded = () => nextTrack();

  /* ==================== Render Screens ==================== */
  function renderPlayer() {
    const tr = getTrack(state.currentTrackId);
    const st = getStation(state.stationId);
    document.body.dataset.studioTheme = state.studioTheme;
    setCover(tCover(tr));
    const titleEl = $("meta-title");
    const displayTitle = tTitle(tr);
    if (displayTitle.length > 22) {
      titleEl.classList.add("is-marquee");
      titleEl.innerHTML = `<span>${esc(displayTitle)}</span>`;
    } else {
      titleEl.classList.remove("is-marquee");
      titleEl.textContent = displayTitle;
    }
    $("meta-artist").textContent = tArtist(tr);
    $("meta-album").textContent = tAlbum(tr);
    $("swipe-hint").textContent = L().swipeHint;
    $("studio-lang-btn").textContent = state.lang === "en" ? "中文" : "EN";
    $("glyph-play").style.display = audio.isPlaying ? "none" : "block";
    $("glyph-pause").style.display = audio.isPlaying ? "block" : "none";
    $("glyph-play").toggleAttribute("hidden", audio.isPlaying);
    $("glyph-pause").toggleAttribute("hidden", !audio.isPlaying);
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

    const libCard = body.querySelector("#lib-card");
    [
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

  function renderAllScreens() {
    renderPlayer();
    renderFavorites();
    renderAlbums();
    renderAlbumDetail();
    renderStations();
    renderAccount();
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

  // Glossy blue bottom station bar ("Pastoral") always returns to Player!
  ["fav-bottom-bar", "detail-bottom-bar", "albums-bottom-bar", "stations-bottom-bar", "account-bottom-bar"].forEach(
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

  setTimeout(() => $("swipe-hint").classList.add("is-hidden"), 4800);

  // Boot initial track
  audio.loadTrack(getTrack(state.currentTrackId), false);
  renderAllScreens();
  updateJumpPills();
})();
