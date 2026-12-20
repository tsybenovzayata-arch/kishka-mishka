/* =========================================================================
   ЛЕС НЕ ОТПУСТИТ
   Хоррор-побег от гигантского кота. three.js, вид сверху.
   Управление: стрелки — движение, Numpad 0 (или пробел) — луч света.
   ========================================================================= */

/* ---------------------------------------------------------------- helpers */
const rand = (a, b) => a + Math.random() * (b - a);
const randInt = (a, b) => Math.floor(rand(a, b + 1));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const TAU = Math.PI * 2;

function lerpAngle(a, b, t) {
  let d = ((b - a + Math.PI) % TAU + TAU) % TAU - Math.PI;
  return a + d * t;
}

function dist2D(ax, az, bx, bz) {
  const dx = ax - bx;
  const dz = az - bz;
  return Math.hypot(dx, dz);
}

/* ---------------------------------------------------------------- config */
const WORLD_RADIUS = 60;
const PLAYER_SPEED = 5.75;
const BEAM_RANGE = 23;
const BEAM_DRAIN = 17;
const BEAM_RECHARGE = 10.5;
const SOUL_TOTAL = 6;
const GATE_TRIGGER = 3.4;

const CAMERA_OFFSET = new THREE.Vector3(0, 24, 3.2);

/* ---------------------------------------------------------------- DOM */
const $ = (id) => document.getElementById(id);
const ui = {
  hud: $('hud'),
  menu: $('menu'),
  gameover: $('gameover'),
  win: $('win'),
  pause: $('pause'),
  hpFill: $('hp-fill'),
  hpValue: $('hp-value'),
  lightFill: $('light-fill'),
  lightValue: $('light-value'),
  timer: $('timer'),
  threat: $('threat'),
  soulsCount: $('souls-count'),
  objectiveText: $('objective-text'),
  objectiveKicker: $('objective-kicker'),
  compassArrow: $('compass-arrow'),
  compassDist: $('compass-dist'),
  hint: $('hint'),
  proximity: $('proximity'),
  beamStatus: $('beam-status'),
  edgeWarning: $('edge-warning'),
  damage: $('damage'),
  lowlight: $('lowlight'),
  beamGlow: $('beam-glow'),
  overSouls: $('over-souls'),
  overTime: $('over-time'),
  winSouls: $('win-souls'),
  winTime: $('win-time'),
  menuName: $('menu-name'),
  menuTitle: $('menu-title'),
  menuLevel: $('menu-level'),
  menuAvatar: $('menu-avatar'),
  menuAchCount: $('menu-ach-count'),
  profile: $('profile'),
  profileAvatar: $('profile-avatar'),
  profileSource: $('profile-source'),
  profileName: $('profile-name'),
  profileUsername: $('profile-username'),
  profileTitle: $('profile-title'),
  profileLevel: $('profile-level'),
  profileXpText: $('profile-xp-text'),
  profileXpFill: $('profile-xp-fill'),
  profileStats: $('profile-stats'),
  profileAchCount: $('profile-ach-count'),
  achList: $('ach-list'),
  profileSaved: $('profile-saved'),
  leaderboardList: $('leaderboard-list'),
  leaderboardStatus: $('leaderboard-status'),
  profileClose: $('profile-close'),
  resetProgress: $('reset-progress'),
  overRewards: $('over-rewards'),
  winRewards: $('win-rewards'),
  joystick: $('joystick'),
  joystickKnob: $('joystick-knob'),
  touchBeam: $('touch-beam'),
  toasts: $('toasts'),
};

/* =========================================================================
   ACHIEVEMENTS / PLAYER PROFILE / TELEGRAM MINI APP
   ========================================================================= */
const ACHIEVEMENTS = [
  {
    id: 'first_soul', icon: '✦', tier: 'bronze', xp: 20,
    title: 'Первый огонёк', desc: 'Собрать первую угасшую душу',
    progress: (s) => [s.totalSouls, 1],
  },
  {
    id: 'first_repel', icon: '➤', tier: 'bronze', xp: 20,
    title: 'Не подходи!', desc: 'Обратить кота в бегство лучом света',
    progress: (s) => [s.totalRepels, 1],
  },
  {
    id: 'first_escape', icon: '◇', tier: 'silver', xp: 40,
    title: 'За вратами', desc: 'Выбраться из леса впервые',
    progress: (s) => [s.wins, 1],
  },
  {
    id: 'stubborn', icon: '↻', tier: 'bronze', xp: 25,
    title: 'Снова в лес', desc: 'Вернуться в лес после трёх смертей',
    progress: (s) => [s.deaths, 3],
  },
  {
    id: 'all_souls', icon: '✹', tier: 'silver', xp: 40,
    title: 'Полная колода', desc: 'Собрать все 6 душ за один забег',
    progress: (s) => [s.maxSouls, 6],
  },
  {
    id: 'repel_10', icon: '☄', tier: 'silver', xp: 40,
    title: 'Укротитель', desc: 'Прогнать кота лучом 10 раз',
    progress: (s) => [s.totalRepels, 10],
  },
  {
    id: 'close_call', icon: '☠', tier: 'silver', xp: 40,
    title: 'На волоске', desc: 'Победить со здоровьем не выше 15',
    progress: (s) => [s.closeWins, 1],
  },
  {
    id: 'souls_25', icon: '❖', tier: 'silver', xp: 40,
    title: 'Коллекционер', desc: 'Собрать 25 душ за всё время',
    progress: (s) => [s.totalSouls, 25],
  },
  {
    id: 'escape_3', icon: '♜', tier: 'gold', xp: 60,
    title: 'Ветеран леса', desc: 'Победить в лесу 3 раза',
    progress: (s) => [s.wins, 3],
  },
  {
    id: 'no_hit', icon: '♥', tier: 'gold', xp: 60,
    title: 'Ни царапины', desc: 'Пройти игру, не получив урона',
    progress: (s) => [s.noHitWins, 1],
  },
  {
    id: 'speed', icon: '⚡', tier: 'gold', xp: 60,
    title: 'Быстрые ноги', desc: 'Выбраться из леса быстрее чем за 02:30',
    progress: (s) => [s.bestTime != null && s.bestTime < 150 ? 1 : 0, 1],
  },
  {
    id: 'long_night', icon: '☽', tier: 'gold', xp: 60,
    title: 'Долгая ночь', desc: 'Продержаться в лесу 5 минут за один забег',
    progress: (s) => [s.maxSurvival, 300],
  },
];
const ACHIEVEMENT_BY_ID = Object.fromEntries(ACHIEVEMENTS.map((a) => [a.id, a]));

const LEVEL_TITLES = [
  'Заблудший',
  'Идущий во тьме',
  'Светоносец',
  'Охотник на тень',
  'Гроза котов',
  'Хозяин леса',
];
const STORAGE_PREFIX = 'forest_escape_profile_v1_';
const CLOUD_KEY = 'forest_profile_v1';
const SYNC_STORAGE_PREFIX = 'forest_escape_sync_v1_';

function resolveApiBase() {
  try {
    const qp = new URLSearchParams(location.search);
    const meta = document.querySelector('meta[name="forest-api-base"]');
    const raw = (qp.get('api') || window.FOREST_API_BASE || (meta && meta.content) || '').trim();
    if (!raw) return '';
    const url = new URL(raw, location.href);
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return '';
    return url.href.replace(/\/+$/, '');
  } catch (e) {
    return '';
  }
}
const API_BASE = resolveApiBase();

function levelInfo(xp) {
  let level = 1;
  let need = 100;
  let rem = Math.max(0, Math.floor(xp || 0));
  while (rem >= need && level < 60) {
    rem -= need;
    level++;
    need = Math.round(need * 1.32);
  }
  return {
    level,
    rem,
    need,
    title: LEVEL_TITLES[Math.min(LEVEL_TITLES.length - 1, level - 1)],
    pct: Math.max(0, Math.min(100, (rem / need) * 100)),
  };
}

function defaultProfileData() {
  return {
    v: 1,
    updatedAt: Date.now(),
    xp: 0,
    stats: {
      games: 0,
      wins: 0,
      deaths: 0,
      totalSouls: 0,
      totalRepels: 0,
      bestTime: null,
      totalTime: 0,
      maxSurvival: 0,
      maxSouls: 0,
      noHitWins: 0,
      closeWins: 0,
    },
    achievements: {},
  };
}

function normalizeProfileData(raw) {
  const out = defaultProfileData();
  if (!raw || typeof raw !== 'object') return out;
  out.updatedAt = Number(raw.updatedAt) || Date.now();
  out.xp = Math.max(0, Number(raw.xp) || 0);
  if (raw.stats && typeof raw.stats === 'object') {
    for (const key of Object.keys(out.stats)) {
      const value = Number(raw.stats[key]);
      if (key === 'bestTime') out.stats[key] = Number.isFinite(value) && value > 0 ? value : null;
      else out.stats[key] = Number.isFinite(value) && value > 0 ? value : 0;
    }
  }
  if (raw.achievements && typeof raw.achievements === 'object') {
    for (const def of ACHIEVEMENTS) {
      const entry = raw.achievements[def.id];
      if (entry) {
        out.achievements[def.id] = { at: Number(entry.at) || out.updatedAt };
      }
    }
  }
  return out;
}

// Stats of the current run (not persisted directly; folded into the profile at the end).
const run = {
  active: false,
  xpEarned: 0,
  souls: 0,
  repels: 0,
  damageTaken: 0,
  unlocked: [],
};

let profileOpen = false;
let profileResetArmed = false;
let profileResetTimer = 0;

const profile = {
  id: 'guest',
  isTelegram: false,
  user: null,
  sourceLabel: 'ЛОКАЛЬНЫЙ ПРОФИЛЬ',
  data: defaultProfileData(),
  tg: null,
  hasStoredLocal: false,
  cloudTimer: null,
  initData: '',
  apiBase: API_BASE,
  syncMeta: { lastSyncedLocalUpdatedAt: null, serverUpdatedAt: null },
  serverTimer: null,
  serverSyncInFlight: null,
  serverSyncAgain: false,
  serverStatus: 'local',
  serverId: null,
  serverRank: null,
  serverTotal: null,
  leaderboardPlayers: [],
  leaderboardTotal: null,
  leaderboardState: 'idle',
  leaderboardRequestId: 0,

  storageKey() {
    return STORAGE_PREFIX + this.id;
  },

  syncStorageKey() {
    return SYNC_STORAGE_PREFIX + this.id;
  },

  displayName() {
    if (this.user) {
      const full = [this.user.first_name, this.user.last_name].filter(Boolean).join(' ').trim();
      if (full) return full;
      if (this.user.username) return '@' + this.user.username;
    }
    return 'Странник';
  },

  usernameLine() {
    if (this.user) {
      if (this.user.username) return '@' + this.user.username;
      if (this.user.id) return 'Telegram ID ' + this.user.id;
      return 'Telegram';
    }
    return 'локальный профиль';
  },

  avatarUrl() {
    return this.user && this.user.photo_url ? this.user.photo_url : '';
  },

  loadSyncMeta() {
    try {
      const raw = localStorage.getItem(this.syncStorageKey());
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          const synced = Number(parsed.lastSyncedLocalUpdatedAt);
          return {
            lastSyncedLocalUpdatedAt: Number.isFinite(synced) && synced > 0 ? synced : null,
            serverUpdatedAt: typeof parsed.serverUpdatedAt === 'string' ? parsed.serverUpdatedAt : null,
          };
        }
      }
    } catch (e) {}
    return { lastSyncedLocalUpdatedAt: null, serverUpdatedAt: null };
  },

  saveSyncMeta() {
    try {
      localStorage.setItem(this.syncStorageKey(), JSON.stringify(this.syncMeta));
    } catch (e) {}
  },

  saveLocalOnly() {
    this.hasStoredLocal = true;
    try {
      localStorage.setItem(this.storageKey(), JSON.stringify(this.data));
    } catch (e) {}
  },

  loadLocal() {
    this.hasStoredLocal = false;
    this.syncMeta = this.loadSyncMeta();
    this.serverId = null;
    this.serverRank = null;
    this.serverTotal = null;
    this.serverStatus = 'local';
    this.leaderboardPlayers = [];
    this.leaderboardTotal = null;
    this.leaderboardState = 'idle';
    this.leaderboardRequestId++;
    try {
      const raw = localStorage.getItem(this.storageKey());
      if (raw) {
        this.data = normalizeProfileData(JSON.parse(raw));
        this.hasStoredLocal = true;
        return true;
      }
    } catch (e) {}
    this.data = defaultProfileData();
    return false;
  },

  persist() {
    this.data.updatedAt = Date.now();
    this.saveLocalOnly();
    this.queueCloudSave();
    this.queueServerSave();
  },

  queueCloudSave() {
    const cloud = this.tg && this.tg.CloudStorage;
    if (!cloud) return;
    clearTimeout(this.cloudTimer);
    this.cloudTimer = setTimeout(() => {
      try {
        const payload = JSON.stringify(this.data);
        // Telegram CloudStorage limits one value to 4096 characters.
        if (payload.length <= 4000) cloud.setItem(CLOUD_KEY, payload, () => {});
      } catch (e) {}
    }, 600);
  },

  syncCloud() {
    const cloud = this.tg && this.tg.CloudStorage;
    if (!cloud || typeof cloud.getItem !== 'function') return;
    let done = false;
    const finish = (remoteRaw) => {
      if (done) return;
      done = true;
      let remote = null;
      if (remoteRaw) {
        try {
          remote = normalizeProfileData(JSON.parse(remoteRaw));
        } catch (e) {
          remote = null;
        }
      }
      if (remote && (!this.hasStoredLocal || remote.updatedAt > this.data.updatedAt)) {
        this.data = remote;
        this.saveLocalOnly();
        // Данные из Telegram CloudStorage стали локальными — отправим их в Supabase.
        this.syncMeta = { lastSyncedLocalUpdatedAt: null, serverUpdatedAt: null };
        this.saveSyncMeta();
        this.syncServer();
      } else {
        this.queueCloudSave();
      }
      refreshProfileUI();
    };
    try {
      cloud.getItem(CLOUD_KEY, (err, value) => finish(err ? null : value));
    } catch (e) {}
  },

  canServerSync() {
    return Boolean(this.apiBase && this.initData && this.user && this.user.id);
  },

  serverProfilePayload() {
    return {
      xp: this.data.xp,
      stats: { ...this.data.stats },
      achievements: { ...this.data.achievements },
    };
  },

  async apiRequest(path, options = {}) {
    const { method = 'GET', body, initData = this.initData } = options;
    const controller = typeof AbortController === 'function' ? new AbortController() : null;
    const timer = controller ? setTimeout(() => controller.abort(), 12000) : null;
    try {
      const headers = { Accept: 'application/json' };
      if (initData) headers['X-Telegram-Init-Data'] = initData;
      const request = { method, headers };
      if (body !== undefined) {
        headers['Content-Type'] = 'application/json';
        request.body = JSON.stringify(body);
      }
      if (controller) request.signal = controller.signal;
      const res = await fetch(this.apiBase + path, request);
      let data = null;
      try {
        data = await res.json();
      } catch (e) {}
      if (!res.ok) {
        const err = new Error((data && data.error) || ('HTTP ' + res.status));
        err.status = res.status;
        throw err;
      }
      return data || {};
    } finally {
      if (timer) clearTimeout(timer);
    }
  },

  queueServerSave() {
    if (!this.canServerSync()) return;
    clearTimeout(this.serverTimer);
    this.serverTimer = setTimeout(() => {
      this.serverTimer = null;
      this.syncServer();
    }, 1200);
  },

  syncServer() {
    if (!this.canServerSync()) return Promise.resolve(false);
    if (this.serverSyncInFlight) {
      this.serverSyncAgain = true;
      return this.serverSyncInFlight;
    }
    this.setServerStatus('syncing');
    const run = (async () => {
      try {
        return await this.syncServerOnce();
      } catch (e) {
        this.setServerStatus('offline');
        return false;
      }
    })();
    this.serverSyncInFlight = run;
    run.finally(() => {
      if (this.serverSyncInFlight === run) this.serverSyncInFlight = null;
      if (this.serverSyncAgain) {
        this.serverSyncAgain = false;
        if (this.canServerSync()) this.syncServer();
      }
    });
    return run;
  },

  async syncServerOnce() {
    let remote = null;
    try {
      remote = await this.apiRequest('/api/profile');
    } catch (e) {
      if (e && (e.status === 401 || e.status === 403)) {
        this.setServerStatus('offline');
        return false;
      }
      throw e;
    }

    // Проверяем после GET: за время запроса игрок мог получить опыт
    // или данные могли обновиться из Telegram CloudStorage.
    const meta = this.syncMeta || {};
    const localChanged = this.hasStoredLocal &&
      meta.lastSyncedLocalUpdatedAt !== this.data.updatedAt;

    if (!localChanged && remote && remote.row) {
      this.adoptServerProfile(remote.row, remote.place, remote.total);
      return true;
    }

    const sentUpdatedAt = this.data.updatedAt;
    const payload = this.serverProfilePayload();
    const saved = await this.apiRequest('/api/profile', {
      method: 'POST',
      body: { profile: payload },
    });
    if (!saved || !saved.row) throw new Error('Сервер не вернул профиль');

    if (this.data.updatedAt === sentUpdatedAt) {
      this.syncMeta = {
        lastSyncedLocalUpdatedAt: sentUpdatedAt,
        serverUpdatedAt: saved.row.updated_at || null,
      };
      this.saveSyncMeta();
    } else {
      // Пока шёл POST, локальные данные изменились — отправим их ещё раз.
      this.syncMeta = { lastSyncedLocalUpdatedAt: null, serverUpdatedAt: saved.row.updated_at || null };
      this.saveSyncMeta();
      this.serverSyncAgain = true;
    }
    this.serverId = saved.row.id != null ? saved.row.id : this.serverId;
    this.serverRank = saved.place != null ? saved.place : null;
    this.serverTotal = saved.total != null ? saved.total : null;
    this.setServerStatus('online');
    if (profileOpen) this.loadLeaderboard();
    return true;
  },

  profileFromServerRow(row) {
    const updatedMs = row ? Date.parse(row.updated_at) : NaN;
    const raw = {
      updatedAt: Number.isFinite(updatedMs) ? updatedMs : Date.now(),
      xp: row ? row.score : 0,
      stats: {
        games: row && row.games,
        wins: row && row.wins,
        deaths: row && row.deaths,
        totalSouls: row && row.total_souls,
        totalRepels: row && row.total_repels,
        bestTime: row ? row.best_time : null,
        totalTime: row && row.total_time,
        maxSurvival: row && row.max_survival,
        maxSouls: row && row.max_souls,
        noHitWins: row && row.no_hit_wins,
        closeWins: row && row.close_wins,
      },
      achievements: {},
    };
    if (row && row.achievements && typeof row.achievements === 'object') {
      for (const def of ACHIEVEMENTS) {
        const entry = row.achievements[def.id];
        if (!entry) continue;
        const at = Number(entry && entry.at);
        raw.achievements[def.id] = {
          at: Number.isFinite(at) && at > 0 ? at : raw.updatedAt,
        };
      }
    }
    return normalizeProfileData(raw);
  },

  adoptServerProfile(row, place, total) {
    this.data = this.profileFromServerRow(row);
    this.saveLocalOnly();
    const updatedMs = Date.parse(row.updated_at);
    this.syncMeta = {
      lastSyncedLocalUpdatedAt: this.data.updatedAt,
      serverUpdatedAt: Number.isFinite(updatedMs) ? row.updated_at : null,
    };
    this.saveSyncMeta();
    this.serverId = row.id != null ? row.id : null;
    this.serverRank = place != null ? place : null;
    this.serverTotal = total != null ? total : null;
    this.setServerStatus('online');
    this.queueCloudSave();
    refreshProfileUI();
    if (profileOpen) this.loadLeaderboard();
  },

  setServerStatus(status) {
    this.serverStatus = status;
    this.updateSavedLabel();
  },

  updateSavedLabel() {
    if (!ui.profileSaved) return;
    if (!this.apiBase) {
      ui.profileSaved.textContent = 'Прогресс сохраняется автоматически';
      return;
    }
    if (!this.user || !this.initData) {
      ui.profileSaved.textContent = 'Локальное сохранение';
      return;
    }
    if (this.serverStatus === 'syncing') {
      ui.profileSaved.textContent = 'Синхронизация с облаком…';
    } else if (this.serverStatus === 'online') {
      const rank = this.serverRank != null ? ` · #${this.serverRank} в рейтинге` : '';
      ui.profileSaved.textContent = `Сохранено в облаке${rank}`;
    } else if (this.serverStatus === 'offline') {
      ui.profileSaved.textContent = 'Облако недоступно · сохранено локально';
    } else {
      ui.profileSaved.textContent = 'Прогресс сохраняется автоматически';
    }
  },

  async loadLeaderboard() {
    const listEl = ui.leaderboardList;
    const statusEl = ui.leaderboardStatus;
    if (!listEl) return;
    if (!this.apiBase) {
      this.leaderboardState = 'disabled';
      this.leaderboardPlayers = [];
      if (statusEl) statusEl.textContent = 'не подключён';
      this.renderLeaderboard('Общий рейтинг появится после подключения облачного API.');
      return;
    }
    if (!this.initData || !this.user) {
      this.leaderboardState = 'local';
      this.leaderboardPlayers = [];
      if (statusEl) statusEl.textContent = 'только в Telegram';
      this.renderLeaderboard('Открой игру через Telegram, чтобы попасть в общий рейтинг.');
      return;
    }
    const requestId = ++this.leaderboardRequestId;
    this.leaderboardState = 'loading';
    if (statusEl) statusEl.textContent = 'загрузка…';
    this.renderLeaderboard('Загружаем рейтинг…');
    try {
      const res = await this.apiRequest('/api/leaderboard?limit=20');
      if (requestId !== this.leaderboardRequestId) return;
      this.leaderboardPlayers = Array.isArray(res.players) ? res.players : [];
      this.leaderboardTotal = Number(res.total);
      if (!Number.isFinite(this.leaderboardTotal)) this.leaderboardTotal = this.leaderboardPlayers.length;
      this.leaderboardState = 'ready';
      if (statusEl) {
        statusEl.textContent = this.leaderboardTotal > 0
          ? `ТОП-20 · ${this.leaderboardTotal}`
          : 'пока пусто';
      }
      this.renderLeaderboard();
    } catch (e) {
      if (requestId !== this.leaderboardRequestId) return;
      this.leaderboardState = 'error';
      this.leaderboardPlayers = [];
      if (statusEl) statusEl.textContent = 'нет связи';
      this.renderLeaderboard('Не удалось загрузить общий рейтинг. Попробуй открыть профиль ещё раз.');
    }
  },

  renderLeaderboard(message) {
    const listEl = ui.leaderboardList;
    if (!listEl) return;
    listEl.textContent = '';
    if (typeof message === 'string') {
      const note = document.createElement('div');
      note.className = 'lb-note';
      note.textContent = message;
      listEl.appendChild(note);
      return;
    }
    if (!this.leaderboardPlayers.length) {
      const note = document.createElement('div');
      note.className = 'lb-note';
      note.textContent = 'Пока никто не попал в рейтинг. Сыграй забег — и ты будешь первым.';
      listEl.appendChild(note);
      return;
    }
    for (const player of this.leaderboardPlayers) {
      const row = document.createElement('div');
      row.className = 'lb-row';
      if (this.serverId != null && player.id === this.serverId) row.classList.add('me');

      const place = document.createElement('span');
      place.className = 'lb-place';
      place.textContent = player.place != null ? String(player.place) : '—';

      const avatar = document.createElement('span');
      avatar.className = 'avatar lb-avatar';
      const img = document.createElement('img');
      img.alt = '';
      img.loading = 'lazy';
      img.referrerPolicy = 'no-referrer';
      const letter = document.createElement('span');
      avatar.append(img, letter);
      const displayName = player.name || (player.username ? '@' + player.username : 'Странник');
      setAvatar(avatar, player.avatar_url || '', displayName);

      const main = document.createElement('div');
      main.className = 'lb-main';
      const nameEl = document.createElement('b');
      nameEl.className = 'lb-name';
      nameEl.textContent = displayName;
      const metaEl = document.createElement('small');
      metaEl.className = 'lb-meta';
      const info = levelInfo(player.score || 0);
      const parts = [];
      if (player.username) parts.push('@' + player.username);
      parts.push('ур. ' + info.level);
      parts.push('побед: ' + (Number(player.wins) || 0));
      const achCount = Number(player.achievements_count) || 0;
      if (achCount > 0) parts.push('достижений: ' + achCount);
      metaEl.textContent = parts.join(' · ');
      main.append(nameEl, metaEl);

      const score = document.createElement('span');
      score.className = 'lb-score';
      const scoreValue = document.createElement('b');
      scoreValue.textContent = String(Number(player.score) || 0);
      const scoreUnit = document.createElement('small');
      scoreUnit.textContent = 'XP';
      score.append(scoreValue, scoreUnit);

      row.append(place, avatar, main, score);
      listEl.appendChild(row);
    }
  },

  attachTelegram(tg) {
    if (this.tg || !tg) return;
    this.tg = tg;
    this.isTelegram = true;
    try {
      tg.ready();
      tg.expand();
      tg.setHeaderColor('#040705');
      tg.setBackgroundColor('#020403');
      if (typeof tg.disableVerticalSwipes === 'function') tg.disableVerticalSwipes();
      if (typeof tg.onEvent === 'function') {
        tg.onEvent('viewportChanged', () => window.dispatchEvent(new Event('resize')));
      }
    } catch (e) {}
    try {
      if (tg.BackButton) {
        tg.BackButton.onClick(() => {
          if (profileOpen) closeProfile();
        });
      }
    } catch (e) {}

    const user = tg.initDataUnsafe && tg.initDataUnsafe.user ? tg.initDataUnsafe.user : null;
    const tgInitData = typeof tg.initData === 'string' ? tg.initData : '';
    if (tgInitData) this.initData = tgInitData;
    this.user = user;
    this.sourceLabel = user ? 'TELEGRAM-ПРОФИЛЬ' : 'TELEGRAM MINI APP';
    const nextId = user && user.id ? 'tg_' + user.id : 'guest';
    if (nextId !== this.id) {
      this.id = nextId;
      this.loadLocal();
    }
    refreshProfileUI();
    this.syncCloud();
    this.syncServer();
  },

  // If the Telegram SDK script could not be loaded (e.g. blocked CDN), the launch
  // data in the URL hash still lets us restore the player's Telegram identity.
  attachTelegramFallback() {
    if (this.isTelegram) return false;
    try {
      const hash = new URLSearchParams(location.hash.slice(1));
      const raw = hash.get('tgWebAppData');
      if (!raw) return false;
      const params = new URLSearchParams(raw);
      const userJson = params.get('user');
      if (!userJson) return false;
      const user = JSON.parse(userJson);
      if (!user || !user.id) return false;
      this.isTelegram = true;
      this.initData = raw;
      this.user = user;
      this.sourceLabel = 'TELEGRAM-ПРОФИЛЬ';
      this.id = 'tg_' + user.id;
      this.loadLocal();
      refreshProfileUI();
      this.syncServer();
      return true;
    } catch (e) {
      return false;
    }
  },

  initTelegram() {
    const tryAttach = () => {
      const tg = window.Telegram && window.Telegram.WebApp;
      if (tg) {
        this.attachTelegram(tg);
        return true;
      }
      return false;
    };
    if (tryAttach()) return;
    // The SDK is loaded asynchronously so the game still opens instantly offline.
    let attempts = 0;
    const timer = setInterval(() => {
      attempts++;
      if (tryAttach() || attempts > 100) clearInterval(timer);
    }, 100);
    window.addEventListener('load', tryAttach);
    document.addEventListener('visibilitychange', tryAttach);
  },

  addXp(amount) {
    const n = Math.max(0, Math.round(amount || 0));
    if (!n) return 0;
    const before = levelInfo(this.data.xp);
    this.data.xp += n;
    const after = levelInfo(this.data.xp);
    if (after.level > before.level) {
      pushToast({
        tone: 'level',
        icon: '▲',
        kicker: 'НОВЫЙ УРОВЕНЬ ' + after.level,
        title: after.title,
        desc: 'Опыт растёт — лес запоминает тебя',
      });
    }
    return n;
  },

  grantXp(amount) {
    const n = this.addXp(amount);
    if (run.active) run.xpEarned += n;
    return n;
  },

  unlock(id) {
    const def = ACHIEVEMENT_BY_ID[id];
    if (!def || this.data.achievements[id]) return false;
    this.data.achievements[id] = { at: Date.now() };
    this.grantXp(def.xp);
    if (run.active && !run.unlocked.includes(id)) run.unlocked.push(id);
    pushToast({
      tone: def.tier,
      icon: def.icon,
      kicker: 'ДОСТИЖЕНИЕ · +' + def.xp + ' XP',
      title: def.title,
      desc: def.desc,
    });
    refreshProfileUI();
    return true;
  },

  checkAchievements() {
    let unlockedAny = false;
    for (const def of ACHIEVEMENTS) {
      if (this.data.achievements[def.id]) continue;
      const pair = def.progress(this.data.stats) || [0, 1];
      if (pair[0] >= pair[1]) {
        if (this.unlock(def.id)) unlockedAny = true;
      }
    }
    return unlockedAny;
  },

  onSoulCollected() {
    const stats = this.data.stats;
    stats.totalSouls++;
    stats.maxSouls = Math.max(stats.maxSouls, run.souls);
    this.grantXp(10);
    this.checkAchievements();
    this.persist();
  },

  onMonsterRepelled() {
    this.data.stats.totalRepels++;
    this.grantXp(15);
    this.checkAchievements();
    this.persist();
  },

  onSurvivalTick(seconds) {
    const stats = this.data.stats;
    if (seconds > stats.maxSurvival) {
      stats.maxSurvival = Math.floor(seconds);
      if (stats.maxSurvival >= 300 && !this.data.achievements.long_night) {
        this.checkAchievements();
        this.persist();
      }
    }
  },

  finishRun(win, hp) {
    if (!run.active) return;
    const stats = this.data.stats;
    const time = Math.max(0, gameTime);
    const seconds = Math.floor(time);
    stats.games++;
    stats.totalTime += seconds;
    stats.maxSurvival = Math.max(stats.maxSurvival, seconds);
    if (win) {
      stats.wins++;
      if (run.damageTaken <= 0) stats.noHitWins++;
      if (hp <= 15) stats.closeWins++;
      const rounded = Math.round(time * 10) / 10;
      if (stats.bestTime == null || rounded < stats.bestTime) stats.bestTime = rounded;
    } else {
      stats.deaths++;
    }

    let bonus = 25 + Math.min(40, Math.floor(time / 15) * 2);
    if (win) {
      bonus += 100;
      if (run.damageTaken <= 0) bonus += 40;
    }
    this.grantXp(bonus);
    this.checkAchievements();
    this.persist();
    run.active = false;
  },

  reset() {
    this.data = defaultProfileData();
    this.hasStoredLocal = true;
    this.persist();
    refreshProfileUI();
  },
};

function beginRun() {
  run.active = true;
  run.xpEarned = 0;
  run.souls = 0;
  run.repels = 0;
  run.damageTaken = 0;
  run.unlocked = [];
}

function formatDurationLong(seconds) {
  const s = Math.max(0, Math.floor(seconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  if (h > 0) return `${h} ч ${m} мин`;
  if (m > 0) return `${m} мин ${String(sec).padStart(2, '0')} с`;
  return `${sec} с`;
}

function formatUnlockDate(ts) {
  try {
    return new Date(ts).toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric' });
  } catch (e) {
    return '';
  }
}

function pushToast({ tone = 'bronze', icon = '✦', kicker = '', title = '', desc = '' }) {
  const root = ui.toasts;
  if (!root) return;
  const el = document.createElement('div');
  el.className = `toast tier-${tone}`;

  const ic = document.createElement('div');
  ic.className = 'toast-icon';
  ic.textContent = icon;

  const body = document.createElement('div');
  body.className = 'toast-body';
  const kick = document.createElement('div');
  kick.className = 'toast-kicker';
  kick.textContent = kicker;
  const titleEl = document.createElement('div');
  titleEl.className = 'toast-title';
  titleEl.textContent = title;
  const descEl = document.createElement('div');
  descEl.className = 'toast-desc';
  descEl.textContent = desc;
  body.append(kick, titleEl, descEl);
  el.append(ic, body);

  root.appendChild(el);
  while (root.children.length > 4) root.removeChild(root.firstElementChild);
  requestAnimationFrame(() => el.classList.add('show'));
  setTimeout(() => {
    el.classList.remove('show');
    el.classList.add('hide');
    setTimeout(() => el.remove(), 450);
  }, 4200);
}

function setAvatar(el, url, name) {
  if (!el) return;
  const img = el.querySelector('img');
  const span = el.querySelector('span');
  const letter = (name || 'С').trim().charAt(0).toUpperCase() || 'С';
  if (span) span.textContent = letter;
  if (!img) return;

  if (url) {
    const showImg = () => {
      img.style.display = 'block';
      if (span) span.style.display = 'none';
    };
    const showLetter = () => {
      img.style.display = 'none';
      if (span) span.style.display = 'flex';
    };
    img.onload = showImg;
    img.onerror = showLetter;
    if (img.getAttribute('src') !== url) {
      img.style.display = 'none';
      if (span) span.style.display = 'flex';
      img.src = url;
    } else if (img.complete && img.naturalWidth > 0) {
      showImg();
    }
  } else {
    img.onload = null;
    img.onerror = null;
    img.removeAttribute('src');
    img.style.display = 'none';
    if (span) span.style.display = 'flex';
  }
}

function refreshProfileUI() {
  const data = profile.data;
  const info = levelInfo(data.xp);
  const name = profile.displayName();
  const url = profile.avatarUrl();
  const unlockedCount = ACHIEVEMENTS.filter((a) => data.achievements[a.id]).length;

  // Menu chip
  setAvatar(ui.menuAvatar, url, name);
  if (ui.menuName) ui.menuName.textContent = name;
  if (ui.menuTitle) ui.menuTitle.textContent = info.title;
  if (ui.menuLevel) ui.menuLevel.textContent = String(info.level);
  if (ui.menuAchCount) ui.menuAchCount.textContent = `${unlockedCount} / ${ACHIEVEMENTS.length}`;

  // Profile card
  setAvatar(ui.profileAvatar, url, name);
  if (ui.profileSource) ui.profileSource.textContent = profile.sourceLabel;
  if (ui.profileName) ui.profileName.textContent = name;
  if (ui.profileUsername) ui.profileUsername.textContent = profile.usernameLine();
  if (ui.profileTitle) ui.profileTitle.textContent = info.title;
  if (ui.profileLevel) ui.profileLevel.textContent = String(info.level);
  if (ui.profileXpText) ui.profileXpText.textContent = `${info.rem} / ${info.need} XP до уровня ${info.level + 1}`;
  if (ui.profileXpFill) ui.profileXpFill.style.width = `${info.pct}%`;
  if (ui.profileAchCount) ui.profileAchCount.textContent = `${unlockedCount} / ${ACHIEVEMENTS.length}`;

  const stats = data.stats;
  if (ui.profileStats) {
    ui.profileStats.textContent = '';
    const cells = [
      ['Побед', String(stats.wins)],
      ['Смертей', String(stats.deaths)],
      ['Душ всего', String(stats.totalSouls)],
      ['Кот прогнан', String(stats.totalRepels)],
      ['Лучшее время', stats.bestTime != null ? formatTime(stats.bestTime) : '—'],
      ['Рекорд забега', stats.maxSurvival > 0 ? formatTime(stats.maxSurvival) : '—'],
      ['Время в лесу', stats.totalTime > 0 ? formatDurationLong(stats.totalTime) : '—'],
      ['Забегов', String(stats.games)],
    ];
    for (const [label, value] of cells) {
      const cell = document.createElement('div');
      cell.className = 'profile-stat';
      const l = document.createElement('span');
      l.textContent = label;
      const v = document.createElement('b');
      v.textContent = value;
      cell.append(l, v);
      ui.profileStats.appendChild(cell);
    }
  }

  if (ui.achList) {
    ui.achList.textContent = '';
    for (const def of ACHIEVEMENTS) {
      const unlocked = data.achievements[def.id];
      const row = document.createElement('div');
      row.className = `ach tier-${def.tier} ${unlocked ? 'unlocked' : 'locked'}`;

      const icon = document.createElement('div');
      icon.className = 'ach-icon';
      icon.textContent = def.icon;

      const main = document.createElement('div');
      main.className = 'ach-main';
      const top = document.createElement('div');
      top.className = 'ach-top';
      const title = document.createElement('div');
      title.className = 'ach-title';
      title.textContent = def.title;
      const meta = document.createElement('div');
      meta.className = unlocked ? 'ach-date' : 'ach-xp';
      meta.textContent = unlocked ? formatUnlockDate(unlocked.at) : `+${def.xp} XP`;
      top.append(title, meta);
      const desc = document.createElement('div');
      desc.className = 'ach-desc';
      desc.textContent = def.desc;
      main.append(top, desc);

      if (!unlocked) {
        const pair = def.progress(stats) || [0, 1];
        const cur = Math.max(0, Math.min(pair[1], Number(pair[0]) || 0));
        const goal = Math.max(1, Number(pair[1]) || 1);
        const prog = document.createElement('div');
        prog.className = 'ach-progress';
        const bar = document.createElement('div');
        bar.className = 'bar';
        const fill = document.createElement('div');
        fill.style.width = `${Math.min(100, (cur / goal) * 100)}%`;
        bar.appendChild(fill);
        const num = document.createElement('span');
        num.className = 'ach-progress-num';
        num.textContent = `${cur} / ${goal}`;
        prog.append(bar, num);
        main.appendChild(prog);
      }

      row.append(icon, main);
      ui.achList.appendChild(row);
    }
  }
  profile.updateSavedLabel();
}

function renderRunRewards(el) {
  if (!el) return;
  el.textContent = '';
  const info = levelInfo(profile.data.xp);

  const head = document.createElement('div');
  head.className = 'reward-head';
  const xp = document.createElement('span');
  xp.className = 'reward-xp';
  xp.textContent = `+${run.xpEarned} XP`;
  const lvl = document.createElement('span');
  lvl.className = 'reward-level';
  lvl.textContent = `Уровень ${info.level} · ${info.title}`;
  head.append(xp, lvl);
  el.appendChild(head);

  const bar = document.createElement('div');
  bar.className = 'bar xp';
  const fill = document.createElement('div');
  fill.style.width = `${info.pct}%`;
  bar.appendChild(fill);
  el.appendChild(bar);

  if (run.unlocked.length) {
    const list = document.createElement('div');
    list.className = 'reward-achs';
    for (const id of run.unlocked) {
      const def = ACHIEVEMENT_BY_ID[id];
      if (!def) continue;
      const chip = document.createElement('span');
      chip.className = `reward-ach tier-${def.tier}`;
      chip.textContent = `${def.icon} ${def.title}`;
      list.appendChild(chip);
    }
    el.appendChild(list);
  } else {
    const none = document.createElement('div');
    none.className = 'reward-none';
    none.textContent = 'Новых достижений в этом забеге нет';
    el.appendChild(none);
  }
}

function openProfile() {
  refreshProfileUI();
  profileOpen = true;
  profileResetArmed = false;
  clearTimeout(profileResetTimer);
  if (ui.resetProgress) {
    ui.resetProgress.classList.remove('armed');
    ui.resetProgress.textContent = 'Сбросить прогресс';
  }
  if (ui.profile) {
    ui.profile.classList.remove('hidden');
    const card = ui.profile.querySelector('.profile-card');
    if (card) card.scrollTop = 0;
  }
  // Newly unlocked achievements are already visible inside the profile/rewards,
  // and toast cards must not cover the profile header on narrow screens.
  if (ui.toasts) ui.toasts.textContent = '';
  resetKeys();
  try {
    if (profile.tg && profile.tg.BackButton) profile.tg.BackButton.show();
  } catch (e) {}
  if (profile.canServerSync()) profile.syncServer();
  profile.loadLeaderboard();
}

function closeProfile() {
  profileOpen = false;
  if (ui.profile) ui.profile.classList.add('hidden');
  try {
    if (profile.tg && profile.tg.BackButton) profile.tg.BackButton.hide();
  } catch (e) {}
}

function bindProfileUI() {
  const openers = [
    $('menu-profile-btn'),
    $('menu-profile-open'),
    $('over-profile-btn'),
    $('win-profile-btn'),
    $('pause-profile-btn'),
  ];
  for (const el of openers) {
    if (el) el.addEventListener('click', openProfile);
  }
  if (ui.profileClose) ui.profileClose.addEventListener('click', closeProfile);
  if (ui.profile) {
    ui.profile.addEventListener('pointerdown', (e) => {
      if (e.target === ui.profile) closeProfile();
    });
  }
  if (ui.resetProgress) {
    ui.resetProgress.addEventListener('click', () => {
      if (!profileResetArmed) {
        profileResetArmed = true;
        ui.resetProgress.classList.add('armed');
        ui.resetProgress.textContent = 'Точно сбросить? Нажми ещё раз';
        clearTimeout(profileResetTimer);
        profileResetTimer = setTimeout(() => {
          profileResetArmed = false;
          ui.resetProgress.classList.remove('armed');
          ui.resetProgress.textContent = 'Сбросить прогресс';
        }, 3500);
        return;
      }
      clearTimeout(profileResetTimer);
      profileResetArmed = false;
      ui.resetProgress.classList.remove('armed');
      ui.resetProgress.textContent = 'Сбросить прогресс';
      profile.reset();
    });
  }
}

/* ---------------------------------------------------------------- Touch */
const touchMove = { active: false, x: 0, y: 0 };

function enableTouchMode() {
  if (document.body.classList.contains('touch-mode')) return;
  document.body.classList.add('touch-mode');
}

function detectTouchMode() {
  const coarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
  const mobileUA = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
  if (coarse || (mobileUA && navigator.maxTouchPoints > 0)) enableTouchMode();
  window.addEventListener('touchstart', enableTouchMode, { once: true, passive: true });
}

function bindTouchControls() {
  const joy = ui.joystick;
  const knob = ui.joystickKnob;
  const beamBtn = ui.touchBeam;
  if (!joy || !knob || !beamBtn) return;

  let joyId = null;
  let centerX = 0;
  let centerY = 0;
  const maxR = 36;

  const updateJoy = (e) => {
    const dx = e.clientX - centerX;
    const dy = e.clientY - centerY;
    const len = Math.hypot(dx, dy);
    const k = len > maxR ? maxR / len : 1;
    const kx = dx * k;
    const ky = dy * k;
    knob.style.transform = `translate(${kx}px, ${ky}px)`;
    touchMove.x = kx / maxR;
    touchMove.y = ky / maxR;
  };

  const endJoy = (e) => {
    if (e.pointerId !== joyId) return;
    joyId = null;
    touchMove.active = false;
    touchMove.x = 0;
    touchMove.y = 0;
    knob.style.transform = 'translate(0px, 0px)';
    joy.classList.remove('active');
  };

  joy.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    enableTouchMode();
    const rect = joy.getBoundingClientRect();
    centerX = rect.left + rect.width / 2;
    centerY = rect.top + rect.height / 2;
    joyId = e.pointerId;
    touchMove.active = true;
    try {
      joy.setPointerCapture(e.pointerId);
    } catch (err) {}
    joy.classList.add('active');
    updateJoy(e);
  });
  joy.addEventListener('pointermove', (e) => {
    if (e.pointerId !== joyId) return;
    e.preventDefault();
    updateJoy(e);
  });
  joy.addEventListener('pointerup', endJoy);
  joy.addEventListener('pointercancel', endJoy);
  joy.addEventListener('lostpointercapture', endJoy);

  let beamId = null;
  const endBeam = (e) => {
    if (e.pointerId !== beamId) return;
    beamId = null;
    keys.beam = false;
    beamBtn.classList.remove('active');
  };
  beamBtn.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    enableTouchMode();
    beamId = e.pointerId;
    keys.beam = true;
    beamBtn.classList.add('active');
    try {
      beamBtn.setPointerCapture(e.pointerId);
    } catch (err) {}
  });
  beamBtn.addEventListener('pointerup', endBeam);
  beamBtn.addEventListener('pointercancel', endBeam);
  beamBtn.addEventListener('lostpointercapture', endBeam);
  beamBtn.addEventListener('contextmenu', (e) => e.preventDefault());
}

/* ---------------------------------------------------------------- renderer */
const renderer = new THREE.WebGLRenderer({
  antialias: true,
  powerPreference: 'high-performance',
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.35;
renderer.outputColorSpace = THREE.SRGBColorSpace;
$('game').appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x020504);
scene.fog = new THREE.FogExp2(0x050a07, 0.029);

const camera = new THREE.PerspectiveCamera(52, window.innerWidth / window.innerHeight, 0.1, 220);
camera.position.set(0, CAMERA_OFFSET.y, 6 + CAMERA_OFFSET.z);
camera.lookAt(0, 1, 0);

const maxAniso = renderer.capabilities.getMaxAnisotropy();

/* ---------------------------------------------------------------- textures */
function makeGlowTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.18, 'rgba(255,255,255,0.92)');
  g.addColorStop(0.45, 'rgba(255,255,255,0.26)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makeGroundTexture() {
  const S = 512;
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#18231a';
  ctx.fillRect(0, 0, S, S);

  // dark moss patches
  for (let i = 0; i < 900; i++) {
    const x = Math.random() * S;
    const y = Math.random() * S;
    const r = rand(2, 22);
    const greens = ['#1d2b1d', '#141e15', '#223020', '#0f1711', '#26301d', '#1a251a'];
    ctx.fillStyle = greens[randInt(0, greens.length - 1)];
    ctx.globalAlpha = rand(0.12, 0.4);
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * rand(0.5, 1.4), Math.random() * TAU, 0, TAU);
    ctx.fill();
  }

  // dirt speckles and twigs
  ctx.globalAlpha = 1;
  for (let i = 0; i < 2600; i++) {
    const x = Math.random() * S;
    const y = Math.random() * S;
    ctx.fillStyle = Math.random() < 0.5 ? 'rgba(46,41,28,0.5)' : 'rgba(8,12,8,0.55)';
    ctx.fillRect(x, y, rand(0.6, 2.4), rand(0.6, 2.4));
  }
  for (let i = 0; i < 70; i++) {
    const x = Math.random() * S;
    const y = Math.random() * S;
    const a = Math.random() * TAU;
    const len = rand(5, 20);
    ctx.strokeStyle = `rgba(58,48,30,${rand(0.18, 0.4)})`;
    ctx.lineWidth = rand(0.5, 1.2);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(26, 26);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

const glowTex = makeGlowTexture();
const groundTex = makeGroundTexture();

/* ---------------------------------------------------------------- lights */
const hemi = new THREE.HemisphereLight(0x6f8b98, 0x0e1810, 0.72);
scene.add(hemi);

const moon = new THREE.DirectionalLight(0xa6c2d8, 1.35);
moon.position.set(-28, 48, 22);
scene.add(moon);

const ambient = new THREE.AmbientLight(0x2c4234, 0.5);
scene.add(ambient);

/* ---------------------------------------------------------------- ground */
const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(340, 340),
  new THREE.MeshStandardMaterial({
    map: groundTex,
    color: 0xb9c4ae,
    roughness: 1,
    metalness: 0,
  })
);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

/* ---------------------------------------------------------------- sky-ish */
const skyDome = new THREE.Mesh(
  new THREE.SphereGeometry(150, 20, 12),
  new THREE.MeshBasicMaterial({ color: 0x030806, side: THREE.BackSide, fog: false })
);
scene.add(skyDome);

/* =========================================================================
   FOREST
   ========================================================================= */
const treeColliders = [];
const gatePos = new THREE.Vector3(0, 0, -47);
const forestGroup = new THREE.Group();
scene.add(forestGroup);
const pineFade = { data: [], base: [], states: [], lower: null, upper: null };

function createForest() {
  const dummy = new THREE.Object3D();
  const totalPines = 760;
  const totalDead = 110;
  const points = [];
  let attempts = 0;

  const tooCloseToSpecial = (x, z, pad) => {
    if (Math.hypot(x, z) < 9.5 + pad) return true;
    if (dist2D(x, z, gatePos.x, gatePos.z) < 8.5 + pad) return true;
    return false;
  };

  while (points.length < totalPines + totalDead && attempts < 22000) {
    attempts++;
    const a = Math.random() * TAU;
    const r = 7 + Math.pow(Math.random(), 0.66) * 78;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    if (tooCloseToSpecial(x, z, 1.5)) continue;
    let ok = true;
    for (let i = points.length - 1; i >= 0; i--) {
      const p = points[i];
      const dx = p.x - x;
      const dz = p.z - z;
      if (dx * dx + dz * dz < 9.2) { ok = false; break; }
      if (i < points.length - 1000) break;
    }
    if (!ok) continue;
    points.push({ x, z, dead: points.length >= totalPines });
  }

  const pinePts = points.filter((p) => !p.dead);
  const deadPts = points.filter((p) => p.dead);

  /* ---- trunks ---- */
  const trunkGeo = new THREE.CylinderGeometry(0.16, 0.42, 8, 6, 1);
  trunkGeo.translate(0, 4, 0);
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x191410, roughness: 1, flatShading: true });
  const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, pinePts.length);
  trunks.castShadow = true;
  trunks.receiveShadow = true;

  const pineScales = [];
  pinePts.forEach((p, i) => {
    const s = rand(0.72, 1.4);
    const h = rand(0.85, 1.35);
    pineScales.push({ s, h });
    dummy.position.set(p.x, 0, p.z);
    dummy.rotation.set(0, Math.random() * TAU, 0);
    dummy.scale.set(s, s * h, s);
    dummy.updateMatrix();
    trunks.setMatrixAt(i, dummy.matrix);
    treeColliders.push({ x: p.x, z: p.z, r: 0.5 * s });

    pineFade.data.push({ x: p.x, z: p.z });
    pineFade.base.push(null);
    pineFade.states.push(1);
  });

  /* ---- pine crowns, 2 layers ---- */
  const lowerGeo = new THREE.ConeGeometry(2.35, 6.2, 7, 1);
  lowerGeo.translate(0, 7.6, 0);
  const upperGeo = new THREE.ConeGeometry(1.55, 4.6, 7, 1);
  upperGeo.translate(0, 10.4, 0);

  const crownMat = new THREE.MeshStandardMaterial({ color: 0x0b1c12, roughness: 1, flatShading: true });
  const crownMat2 = new THREE.MeshStandardMaterial({ color: 0x0d2116, roughness: 1, flatShading: true });

  const lower = new THREE.InstancedMesh(lowerGeo, crownMat, pinePts.length);
  const upper = new THREE.InstancedMesh(upperGeo, crownMat2, pinePts.length);
  lower.castShadow = true;
  upper.castShadow = true;

  pinePts.forEach((p, i) => {
    const { s, h } = pineScales[i];
    dummy.position.set(p.x, 0, p.z);
    dummy.rotation.set(0, Math.random() * TAU, 0);
    dummy.scale.set(s, s * h, s);
    dummy.updateMatrix();
    lower.setMatrixAt(i, dummy.matrix);
    upper.setMatrixAt(i, dummy.matrix);
    pineFade.base[i] = dummy.matrix.clone();
  });

  forestGroup.add(trunks, lower, upper);
  pineFade.lower = lower;
  pineFade.upper = upper;

  /* ---- dead trees ---- */
  if (deadPts.length) {
    const deadTrunks = new THREE.InstancedMesh(trunkGeo, trunkMat, deadPts.length);
    deadTrunks.castShadow = true;
    const branchGeo = new THREE.BoxGeometry(0.11, 2.2, 0.11);
    branchGeo.translate(0, 1.1, 0);
    const branchMat = new THREE.MeshStandardMaterial({ color: 0x1a150f, roughness: 1 });
    const branches = new THREE.InstancedMesh(branchGeo, branchMat, deadPts.length * 4);
    branches.castShadow = true;
    const q = new THREE.Quaternion();
    const e = new THREE.Euler();
    let bi = 0;

    deadPts.forEach((p, i) => {
      const s = rand(0.7, 1.25);
      const h = rand(1.15, 1.8);
      dummy.position.set(p.x, 0, p.z);
      dummy.rotation.set(0, Math.random() * TAU, 0);
      dummy.scale.set(s * 0.8, s * h, s * 0.8);
      dummy.updateMatrix();
      deadTrunks.setMatrixAt(i, dummy.matrix);
      treeColliders.push({ x: p.x, z: p.z, r: 0.44 * s });

      for (let b = 0; b < 4; b++) {
        const by = rand(2.5, 6) * s * h;
        e.set(rand(-0.2, 0.2), Math.random() * TAU, rand(0.65, 1.25) * (Math.random() < 0.5 ? -1 : 1));
        q.setFromEuler(e);
        dummy.position.set(p.x, by, p.z);
        dummy.quaternion.copy(q);
        dummy.scale.set(s, s * rand(0.6, 1.25), s);
        dummy.updateMatrix();
        branches.setMatrixAt(bi++, dummy.matrix);
      }
    });
    forestGroup.add(deadTrunks, branches);
  }

  /* ---- grass tufts ---- */
  const grassGeo = new THREE.ConeGeometry(0.11, rand(0.5, 0.9), 3, 1);
  grassGeo.translate(0, 0.3, 0);
  const grassMat = new THREE.MeshStandardMaterial({ color: 0x0e1c10, roughness: 1, flatShading: true });
  const grassCount = 1500;
  const grass = new THREE.InstancedMesh(grassGeo, grassMat, grassCount);
  for (let i = 0; i < grassCount; i++) {
    const a = Math.random() * TAU;
    const r = Math.pow(Math.random(), 0.7) * 80;
    dummy.position.set(Math.cos(a) * r, 0, Math.sin(a) * r);
    dummy.rotation.set(rand(-0.18, 0.18), Math.random() * TAU, rand(-0.18, 0.18));
    dummy.scale.setScalar(rand(0.7, 1.8));
    dummy.updateMatrix();
    grass.setMatrixAt(i, dummy.matrix);
  }
  forestGroup.add(grass);

  /* ---- rocks ---- */
  const rockGeo = new THREE.DodecahedronGeometry(0.55, 0);
  const rockMat = new THREE.MeshStandardMaterial({ color: 0x2c312a, roughness: 1, flatShading: true });
  const rocks = new THREE.InstancedMesh(rockGeo, rockMat, 70);
  rocks.castShadow = true;
  rocks.receiveShadow = true;
  for (let i = 0; i < 70; i++) {
    const a = Math.random() * TAU;
    const r = rand(15, 70);
    dummy.position.set(Math.cos(a) * r, rand(0.02, 0.12), Math.sin(a) * r);
    dummy.rotation.set(Math.random() * TAU, Math.random() * TAU, Math.random() * TAU);
    dummy.scale.set(rand(0.35, 1.15), rand(0.22, 0.55), rand(0.35, 1.05));
    dummy.updateMatrix();
    rocks.setMatrixAt(i, dummy.matrix);
  }
  forestGroup.add(rocks);

  /* ---- subtle clearing glow ---- */
  const clearing = new THREE.Mesh(
    new THREE.CircleGeometry(6.5, 40),
    new THREE.MeshBasicMaterial({
      map: glowTex,
      color: 0x1c2a1c,
      transparent: true,
      opacity: 0.35,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  clearing.rotation.x = -Math.PI / 2;
  clearing.position.y = 0.02;
  forestGroup.add(clearing);
}

createForest();

/* ---- glowing mushrooms (landmarks) ---- */
function createMushrooms() {
  const capMatA = new THREE.MeshBasicMaterial({ color: 0x8fffc8 });
  const capMatB = new THREE.MeshBasicMaterial({ color: 0xffc97a });
  const stemMat = new THREE.MeshStandardMaterial({ color: 0xa4b09b, roughness: 0.8 });
  for (let i = 0; i < 22; i++) {
    const a = Math.random() * TAU;
    const r = rand(10, 62);
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    const g = new THREE.Group();
    const n = randInt(1, 4);
    for (let j = 0; j < n; j++) {
      const h = rand(0.18, 0.45);
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, h, 5), stemMat);
      stem.position.set(rand(-0.25, 0.25), h / 2, rand(-0.25, 0.25));
      const cap = new THREE.Mesh(
        new THREE.SphereGeometry(rand(0.09, 0.18), 8, 6, 0, TAU, 0, Math.PI / 2),
        Math.random() < 0.6 ? capMatA : capMatB
      );
      cap.position.copy(stem.position);
      cap.position.y = h;
      cap.scale.y = 0.55;
      const glow = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: glowTex,
          color: Math.random() < 0.6 ? 0x7dffb7 : 0xffc478,
          transparent: true,
          opacity: 0.5,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      glow.scale.setScalar(rand(0.8, 1.6));
      glow.position.copy(cap.position);
      glow.position.y += 0.05;
      g.add(stem, cap, glow);
    }
    g.position.set(x, 0, z);
    forestGroup.add(g);
  }
}
createMushrooms();

/* =========================================================================
   AMBIENT FIREFLIES
   ========================================================================= */
const fireflyCount = 190;
const fireflyGeo = new THREE.BufferGeometry();
{
  const arr = new Float32Array(fireflyCount * 3);
  for (let i = 0; i < fireflyCount; i++) {
    const a = Math.random() * TAU;
    const r = Math.pow(Math.random(), 0.6) * 66;
    arr[i * 3] = Math.cos(a) * r;
    arr[i * 3 + 1] = rand(0.4, 5.5);
    arr[i * 3 + 2] = Math.sin(a) * r;
  }
  fireflyGeo.setAttribute('position', new THREE.BufferAttribute(arr, 3));
}
const fireflyMat = new THREE.PointsMaterial({
  map: glowTex,
  color: 0xa6ffa0,
  size: 0.55,
  transparent: true,
  opacity: 0.85,
  blending: THREE.AdditiveBlending,
  depthWrite: false,
  sizeAttenuation: true,
});
const fireflies = new THREE.Points(fireflyGeo, fireflyMat);
scene.add(fireflies);

/* =========================================================================
   PLAYER
   ========================================================================= */
const player = {
  group: null,
  pos: new THREE.Vector3(0, 0, 0),
  vel: new THREE.Vector3(),
  facing: Math.PI,
  walkPhase: 0,
  hp: 100,
  energy: 100,
  beamDepleted: false,
  beaming: false,
  alive: true,
  lanternLight: null,
  poolLight: null,
  lanternGlow: null,
  legs: [],
  arms: [],
  lantern: null,
  lanternBaseX: 0,
  lanternBaseZ: 0,
  bodyVisual: null,
};

function createPlayer() {
  const g = new THREE.Group();
  const visual = new THREE.Group();
  g.add(visual);

  const coatMat = new THREE.MeshStandardMaterial({ color: 0x3a463c, roughness: 0.95 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x23251f, roughness: 1 });
  const hatMat = new THREE.MeshStandardMaterial({ color: 0x595545, roughness: 0.95 });
  const leatherMat = new THREE.MeshStandardMaterial({ color: 0x2d2117, roughness: 0.9 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xc9a887, roughness: 0.85 });
  const scarfMat = new THREE.MeshStandardMaterial({ color: 0x8a3b2a, roughness: 0.95 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0x8d6b35, roughness: 0.55, metalness: 0.55 });
  const glassMat = new THREE.MeshBasicMaterial({ color: 0xffce8a });

  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.33, 0.55, 4, 10), coatMat);
  body.position.y = 1.06;
  visual.add(body);

  const shoulders = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 8), coatMat);
  shoulders.scale.set(1.55, 0.62, 0.85);
  shoulders.position.y = 1.42;
  visual.add(shoulders);

  const coat = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.55, 0.82, 9), coatMat);
  coat.position.y = 0.72;
  visual.add(coat);

  const belt = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.045, 5, 12), leatherMat);
  belt.rotation.x = Math.PI / 2;
  belt.position.y = 1.06;
  visual.add(belt);

  const backpack = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.5, 0.26), leatherMat);
  backpack.position.set(0, 1.18, -0.36);
  visual.add(backpack);

  const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.075, 6, 12), scarfMat);
  scarf.rotation.x = Math.PI / 2;
  scarf.position.y = 1.55;
  visual.add(scarf);

  const scarfTail = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.04, 0.85), scarfMat);
  scarfTail.position.set(0.14, 1.48, -0.56);
  scarfTail.rotation.x = 0.14;
  visual.add(scarfTail);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.29, 14, 12), skinMat);
  head.position.y = 1.8;
  visual.add(head);

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.055, 6, 6), skinMat);
  nose.position.set(0, 1.78, 0.27);
  visual.add(nose);

  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.05, 14), hatMat);
  brim.position.y = 2.0;
  visual.add(brim);

  const band = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.032, 5, 16), scarfMat);
  band.rotation.x = Math.PI / 2;
  band.position.y = 2.04;
  visual.add(band);

  const crown = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.32, 9), hatMat);
  crown.position.y = 2.16;
  visual.add(crown);

  // legs
  for (let i = 0; i < 2; i++) {
    const pivot = new THREE.Group();
    pivot.position.set(i === 0 ? -0.18 : 0.18, 0.66, 0);
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.115, 0.28, 4, 8), darkMat);
    leg.position.y = -0.3;
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.16, 0.32), leatherMat);
    boot.position.set(0, -0.58, 0.06);
    pivot.add(leg, boot);
    visual.add(pivot);
    player.legs.push(pivot);
  }

  // arms
  for (let i = 0; i < 2; i++) {
    const pivot = new THREE.Group();
    pivot.position.set(i === 0 ? -0.42 : 0.42, 1.4, 0);
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.34, 4, 8), coatMat);
    arm.position.y = -0.3;
    pivot.add(arm);
    visual.add(pivot);
    player.arms.push(pivot);
  }

  // lantern (held in right hand, forward)
  const lantern = new THREE.Group();
  lantern.position.set(0.52, 1.03, 0.32);
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.018, 4, 10, Math.PI), brassMat);
  handle.rotation.y = Math.PI / 2;
  handle.rotation.z = Math.PI;
  handle.position.y = 0.2;
  const frameTop = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.09, 0.06, 8), brassMat);
  frameTop.position.y = 0.13;
  const frameBottom = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 0.06, 8), brassMat);
  frameBottom.position.y = -0.13;
  const glass = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), glassMat);
  glass.scale.y = 1.3;
  const lanternGlow = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xffb35e,
      transparent: true,
      opacity: 0.6,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  lanternGlow.scale.setScalar(0.55);
  lantern.add(handle, frameTop, frameBottom, glass, lanternGlow);
  visual.add(lantern);

  // soft pool of light under the survivor
  const groundGlow = new THREE.Mesh(
    new THREE.CircleGeometry(5.6, 36),
    new THREE.MeshBasicMaterial({
      map: glowTex,
      color: 0x6c5636,
      transparent: true,
      opacity: 0.16,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  groundGlow.rotation.x = -Math.PI / 2;
  groundGlow.position.y = 0.035;
  visual.add(groundGlow);

  player.legs[0].rotation.x = 0;
  player.legs[1].rotation.x = 0;

  const lanternLight = new THREE.PointLight(0xffa85c, 120, 22, 2);
  lanternLight.position.set(0.5, 1.35, 0.34);
  visual.add(lanternLight);

  const poolLight = new THREE.SpotLight(0xffb877, 360, 30, 1.28, 0.7, 1.8);
  poolLight.position.set(0.2, 5.4, 0.2);
  poolLight.target.position.set(0, 0, 0);
  poolLight.castShadow = true;
  poolLight.shadow.mapSize.set(1024, 1024);
  poolLight.shadow.camera.near = 1;
  poolLight.shadow.camera.far = 30;
  poolLight.shadow.bias = -0.0008;
  poolLight.shadow.normalBias = 0.05;
  visual.add(poolLight);
  visual.add(poolLight.target);

  g.position.copy(player.pos);
  g.rotation.y = player.facing;
  scene.add(g);

  player.group = g;
  player.bodyVisual = visual;
  player.lantern = lantern;
  player.lanternLight = lanternLight;
  player.poolLight = poolLight;
  player.lanternGlow = lanternGlow;
  player.lanternBaseX = lantern.position.x;
  player.lanternBaseZ = lantern.position.z;
}

createPlayer();

/* =========================================================================
   MONSTER — giant cat
   ========================================================================= */
const monster = {
  group: null,
  visual: null,
  head: null,
  jaw: null,
  legs: [],
  eyes: [],
  tail: null,
  pos: new THREE.Vector3(0, 0, -26),
  vel: new THREE.Vector3(),
  facing: 0,
  state: 'hunt',
  fear: 0,
  fleeTimer: 0,
  attackCooldown: 0,
  attackAnim: 0,
  beamed: false,
  animTime: 0,
  eyeLight: null,
  baseEyeGlow: 0.9,
  spawnGrace: 0,
  speed: 0,
};

function createMonster() {
  const g = new THREE.Group();
  const visual = new THREE.Group();
  g.add(visual);

  const furMat = new THREE.MeshStandardMaterial({ color: 0x0c0d11, roughness: 0.72, metalness: 0.02 });
  const furMat2 = new THREE.MeshStandardMaterial({ color: 0x121318, roughness: 0.82 });
  const mawMat = new THREE.MeshStandardMaterial({ color: 0x2a070a, roughness: 0.8, emissive: 0x150002, emissiveIntensity: 0.5 });
  const toothMat = new THREE.MeshStandardMaterial({ color: 0xd8cfb2, roughness: 0.5 });
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0xb4ff70 });
  const pinkMat = new THREE.MeshStandardMaterial({ color: 0x341c22, roughness: 0.7 });

  const add = (mesh) => {
    mesh.castShadow = true;
    visual.add(mesh);
    return mesh;
  };

  // body
  const body = new THREE.Mesh(new THREE.SphereGeometry(1, 22, 16), furMat);
  body.scale.set(1.28, 1.12, 2.1);
  body.position.set(0, 2.36, -0.1);
  add(body);

  const shoulders = new THREE.Mesh(new THREE.SphereGeometry(0.97, 18, 14), furMat2);
  shoulders.scale.set(1.18, 1.02, 0.95);
  shoulders.position.set(0, 2.38, 1.18);
  add(shoulders);

  for (const side of [-1, 1]) {
    const haunch = new THREE.Mesh(new THREE.SphereGeometry(0.83, 16, 12), furMat2);
    haunch.scale.set(1.0, 0.95, 1.1);
    haunch.position.set(side * 0.66, 2.0, -1.38);
    add(haunch);
  }

  // head
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 3.26, 2.28);
  visual.add(headGroup);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.98, 22, 16), furMat);
  skull.scale.set(1.06, 0.92, 0.95);
  skull.castShadow = true;
  headGroup.add(skull);

  const cheeks = new THREE.Mesh(new THREE.SphereGeometry(0.55, 14, 10), furMat2);
  cheeks.scale.set(1.55, 0.75, 0.8);
  cheeks.position.set(0, -0.32, 0.56);
  cheeks.castShadow = true;
  headGroup.add(cheeks);

  const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.37, 14, 10), furMat2);
  muzzle.scale.set(1.25, 0.72, 0.85);
  muzzle.position.set(0, -0.2, 0.93);
  headGroup.add(muzzle);

  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.15, 5), pinkMat);
  nose.rotation.x = Math.PI / 2;
  nose.position.set(0, -0.12, 1.29);
  headGroup.add(nose);

  // ears
  const earL = new THREE.Group();
  const earR = new THREE.Group();
  for (const [side, grp] of [[-1, earL], [1, earR]]) {
    grp.position.set(side * 0.63, 0.74, -0.02);
    grp.rotation.z = -side * 0.24;
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.4, 0.95, 6), furMat);
    ear.position.y = 0.4;
    ear.castShadow = true;
    const inner = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.58, 5), pinkMat);
    inner.position.set(0, 0.36, 0.1);
    inner.scale.z = 0.5;
    grp.add(ear, inner);
    headGroup.add(grp);
  }

  // eyes
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.145, 10, 8), eyeMat);
    eye.position.set(side * 0.36, 0.13, 0.85);
    eye.scale.set(1.15, 0.75, 0.6);
    headGroup.add(eye);

    const glow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glowTex,
        color: 0x9dff5a,
        transparent: true,
        opacity: 0.95,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        depthTest: false,
      })
    );
    glow.scale.setScalar(1.9);
    glow.position.set(side * 0.36, 0.13, 1.0);
    headGroup.add(glow);
    monster.eyes.push(glow);
  }

  // whiskers
  const whiskerGeo = new THREE.BufferGeometry();
  const whiskerVerts = [];
  for (const side of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      whiskerVerts.push(
        side * 0.3, -0.2 + i * 0.05, 1.12,
        side * (1.05 + i * 0.12), -0.08 + i * 0.13, 1.25
      );
    }
  }
  whiskerGeo.setAttribute('position', new THREE.Float32BufferAttribute(whiskerVerts, 3));
  const whiskers = new THREE.LineSegments(
    whiskerGeo,
    new THREE.LineBasicMaterial({ color: 0x7c7d70, transparent: true, opacity: 0.38 })
  );
  headGroup.add(whiskers);

  // jaw
  const jawGroup = new THREE.Group();
  jawGroup.position.set(0, -0.36, 0.55);
  const jaw = new THREE.Mesh(new THREE.SphereGeometry(0.34, 12, 8), mawMat);
  jaw.scale.set(1.15, 0.38, 0.95);
  jaw.position.set(0, -0.04, 0.4);
  jawGroup.add(jaw);
  for (let i = 0; i < 6; i++) {
    const tooth = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.16, 5), toothMat);
    const t = i / 5;
    tooth.position.set(lerp(-0.26, 0.26, t), 0.04, 0.32 + Math.sin(t * Math.PI) * 0.1);
    tooth.rotation.x = Math.PI;
    jawGroup.add(tooth);
  }
  headGroup.add(jawGroup);

  const eyeLight = new THREE.PointLight(0x9dff65, 3.4, 8, 2);
  eyeLight.position.set(0, 0.1, 1.4);
  headGroup.add(eyeLight);

  // legs
  const legDefs = [
    { x: -0.74, z: 1.36, front: true, phase: 0 },
    { x: 0.74, z: 1.36, front: true, phase: Math.PI },
    { x: -0.78, z: -1.3, front: false, phase: Math.PI },
    { x: 0.78, z: -1.3, front: false, phase: 0 },
  ];
  for (const def of legDefs) {
    const pivot = new THREE.Group();
    pivot.position.set(def.x, def.front ? 1.85 : 1.68, def.z);
    const leg = new THREE.Mesh(
      new THREE.CapsuleGeometry(def.front ? 0.2 : 0.23, def.front ? 1.25 : 1.05, 4, 8),
      furMat
    );
    leg.position.y = def.front ? -0.83 : -0.72;
    leg.castShadow = true;
    const paw = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), furMat2);
    paw.scale.set(1.05, 0.55, 1.45);
    paw.position.set(0, def.front ? -1.55 : -1.36, 0.16);
    pivot.add(leg, paw);
    visual.add(pivot);
    monster.legs.push({ group: pivot, phase: def.phase, baseX: def.x });
  }

  // tail
  const tailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 2.5, -1.9),
    new THREE.Vector3(0.15, 3.25, -2.7),
    new THREE.Vector3(0.75, 3.95, -3.5),
    new THREE.Vector3(1.55, 3.8, -4.2),
    new THREE.Vector3(2.1, 3.05, -4.45),
  ]);
  const tailGeo = new THREE.TubeGeometry(tailCurve, 18, 0.15, 6, false);
  const tail = new THREE.Mesh(tailGeo, furMat);
  tail.castShadow = true;
  visual.add(tail);

  g.position.copy(monster.pos);
  g.visible = false;
  scene.add(g);

  monster.group = g;
  monster.visual = visual;
  monster.head = headGroup;
  monster.jaw = jawGroup;
  monster.tail = tail;
  monster.eyeLight = eyeLight;
}

createMonster();

/* =========================================================================
   BEAM
   ========================================================================= */
const beamOrigin = new THREE.Vector3();
const beamTargetPoint = new THREE.Vector3();
const beamDir = new THREE.Vector3();

const beamSpot = new THREE.SpotLight(0xffe6ae, 0, 34, 0.185, 0.55, 1.35);
beamSpot.castShadow = false;
scene.add(beamSpot);
scene.add(beamSpot.target);

const beamGeo = new THREE.ConeGeometry(1, 1, 20, 1, true);
beamGeo.translate(0, -0.5, 0);
beamGeo.rotateX(-Math.PI / 2);

const beamMat = new THREE.MeshBasicMaterial({
  color: 0xffdf9f,
  transparent: true,
  opacity: 0.13,
  blending: THREE.AdditiveBlending,
  depthWrite: false,
  side: THREE.DoubleSide,
  fog: false,
});
const beamMesh = new THREE.Mesh(beamGeo, beamMat);
beamMesh.visible = false;
beamMesh.renderOrder = 4;
scene.add(beamMesh);

const beamMatCore = new THREE.MeshBasicMaterial({
  color: 0xfff5d6,
  transparent: true,
  opacity: 0.26,
  blending: THREE.AdditiveBlending,
  depthWrite: false,
  side: THREE.DoubleSide,
  fog: false,
});
const beamCore = new THREE.Mesh(beamGeo, beamMatCore);
beamCore.visible = false;
beamCore.renderOrder = 4;
scene.add(beamCore);

const beamEndGlow = new THREE.Sprite(
  new THREE.SpriteMaterial({
    map: glowTex,
    color: 0xffedb8,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  })
);
beamEndGlow.scale.setScalar(5);
scene.add(beamEndGlow);

const beamLineGeo = new THREE.CylinderGeometry(0.035, 0.035, 1, 6, 1, true);
beamLineGeo.rotateX(Math.PI / 2);
const beamLineMat = new THREE.MeshBasicMaterial({
  color: 0xfff6d8,
  transparent: true,
  opacity: 0.85,
  blending: THREE.AdditiveBlending,
  depthWrite: false,
  fog: false,
});
const beamLine = new THREE.Mesh(beamLineGeo, beamLineMat);
beamLine.visible = false;
beamLine.renderOrder = 5;
scene.add(beamLine);

const beamLineGlowGeo = new THREE.CylinderGeometry(0.14, 0.14, 1, 8, 1, true);
beamLineGlowGeo.rotateX(Math.PI / 2);
const beamLineGlowMat = new THREE.MeshBasicMaterial({
  color: 0xffd98a,
  transparent: true,
  opacity: 0.18,
  blending: THREE.AdditiveBlending,
  depthWrite: false,
  fog: false,
});
const beamLineGlow = new THREE.Mesh(beamLineGlowGeo, beamLineGlowMat);
beamLineGlow.visible = false;
beamLineGlow.renderOrder = 5;
scene.add(beamLineGlow);

/* =========================================================================
   SOULS
   ========================================================================= */
const souls = [];
const soulGroup = new THREE.Group();
scene.add(soulGroup);

const soulCoreGeo = new THREE.SphereGeometry(0.24, 12, 10);
const soulRingGeo = new THREE.RingGeometry(0.42, 0.55, 24);
const soulBeamGeo = new THREE.CylinderGeometry(0.1, 0.42, 2.2, 8, 1, true);

function isSpotClear(x, z, minTreeDist = 2.2) {
  for (const t of treeColliders) {
    if (dist2D(x, z, t.x, t.z) < t.r + minTreeDist) return false;
  }
  return true;
}

function pickSoulPosition() {
  for (let i = 0; i < 400; i++) {
    const a = Math.random() * TAU;
    const r = rand(15, 53);
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    if (Math.hypot(x, z) < 12) continue;
    if (dist2D(x, z, gatePos.x, gatePos.z) < 8) continue;
    if (!isSpotClear(x, z, 2.3)) continue;
    let tooClose = false;
    for (const s of souls) {
      if (dist2D(x, z, s.pos.x, s.pos.z) < 11) { tooClose = true; break; }
    }
    if (tooClose) continue;
    return new THREE.Vector3(x, 0, z);
  }
  const a = Math.random() * TAU;
  return new THREE.Vector3(Math.cos(a) * 35, 0, Math.sin(a) * 35);
}

function createSoul(pos) {
  const group = new THREE.Group();
  group.position.copy(pos);

  const core = new THREE.Mesh(
    soulCoreGeo,
    new THREE.MeshBasicMaterial({ color: 0xcfffd6 })
  );
  core.position.y = 1.05;

  const glow = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowTex,
      color: 0x8dffb0,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  glow.scale.setScalar(3.1);
  glow.position.y = 1.05;

  const ring = new THREE.Mesh(
    soulRingGeo,
    new THREE.MeshBasicMaterial({
      color: 0x78ffa5,
      transparent: true,
      opacity: 0.5,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.06;

  const shaft = new THREE.Mesh(
    soulBeamGeo,
    new THREE.MeshBasicMaterial({
      color: 0x8bffb4,
      transparent: true,
      opacity: 0.075,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  shaft.position.y = 1.6;

  group.add(core, glow, ring, shaft);
  soulGroup.add(group);

  return {
    group,
    core,
    glow,
    ring,
    shaft,
    pos: pos.clone(),
    phase: Math.random() * TAU,
    collected: false,
  };
}

// dedicated light that follows the closest soul
const soulLight = new THREE.PointLight(0x8dffb0, 0, 9, 2);
scene.add(soulLight);

function spawnSouls() {
  for (const s of souls) soulGroup.remove(s.group);
  souls.length = 0;
  for (let i = 0; i < SOUL_TOTAL; i++) {
    const pos = pickSoulPosition();
    souls.push(createSoul(pos));
  }
}

/* =========================================================================
   GATE
   ========================================================================= */
const gate = {
  group: null,
  ring: null,
  portal: null,
  shaft: null,
  unlocked: false,
};

function createGate() {
  const g = new THREE.Group();
  g.position.copy(gatePos);
  g.visible = false;

  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x3b4038, roughness: 0.95, flatShading: true });
  const darkStone = new THREE.MeshStandardMaterial({ color: 0x242821, roughness: 1, flatShading: true });

  for (const side of [-1, 1]) {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.88, 0.5, 6), darkStone);
    base.position.set(side * 2.05, 0.25, 0);
    base.castShadow = true;
    base.receiveShadow = true;
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.52, 4.1, 6), stoneMat);
    pillar.position.set(side * 2.05, 2.35, 0);
    pillar.castShadow = true;
    pillar.receiveShadow = true;
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.5, 0.3, 6), darkStone);
    cap.position.set(side * 2.05, 4.5, 0);
    cap.castShadow = true;
    g.add(base, pillar, cap);
  }

  const lintel = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.55, 0.8), stoneMat);
  lintel.position.y = 4.75;
  lintel.castShadow = true;
  g.add(lintel);

  const runes = new THREE.Mesh(
    new THREE.TorusGeometry(2.55, 0.045, 5, 40),
    new THREE.MeshBasicMaterial({
      color: 0x8dffb0,
      transparent: true,
      opacity: 0.65,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  runes.rotation.x = -Math.PI / 2;
  runes.position.y = 0.07;

  const disc = new THREE.Mesh(
    new THREE.CircleGeometry(2.45, 40),
    new THREE.MeshBasicMaterial({
      map: glowTex,
      color: 0x59c87c,
      transparent: true,
      opacity: 0.28,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  disc.rotation.x = -Math.PI / 2;
  disc.position.y = 0.05;

  const portal = new THREE.Mesh(
    new THREE.PlaneGeometry(3.6, 4.2),
    new THREE.MeshBasicMaterial({
      color: 0x84ffb0,
      transparent: true,
      opacity: 0.16,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  portal.position.set(0, 2.5, 0);

  const shaft = new THREE.Mesh(
    new THREE.CylinderGeometry(0.45, 1.5, 36, 14, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0x7dffa8,
      transparent: true,
      opacity: 0.055,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  shaft.position.y = 18;

  const glow = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowTex,
      color: 0x8dffb0,
      transparent: true,
      opacity: 0.8,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  glow.scale.setScalar(10);
  glow.position.y = 3.2;

  const light = new THREE.PointLight(0x84ffb0, 24, 17, 2);
  light.position.set(0, 3.4, 0);

  g.add(runes, disc, portal, shaft, glow, light);
  scene.add(g);

  gate.group = g;
  gate.ring = runes;
  gate.portal = portal;
  gate.shaft = shaft;
  gate.light = light;
}

createGate();

/* =========================================================================
   EFFECTS
   ========================================================================= */
const effects = [];

function spawnBurst(pos, color = 0x9dffb5, size = 5, life = 0.8) {
  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowTex,
      color,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    })
  );
  sprite.position.copy(pos);
  sprite.scale.setScalar(0.4);
  scene.add(sprite);
  effects.push({ sprite, life, maxLife: life, startSize: 0.4, endSize: size });
}

function updateEffects(dt) {
  for (let i = effects.length - 1; i >= 0; i--) {
    const e = effects[i];
    e.life -= dt;
    if (e.life <= 0) {
      scene.remove(e.sprite);
      e.sprite.material.dispose();
      effects.splice(i, 1);
      continue;
    }
    const t = 1 - e.life / e.maxLife;
    e.sprite.scale.setScalar(lerp(e.startSize, e.endSize, Math.sqrt(t)));
    e.sprite.material.opacity = (1 - t) * 0.95;
  }
}

/* =========================================================================
   AUDIO
   ========================================================================= */
class AudioEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.beamGain = null;
    this.sizzleGain = null;
    this.noiseBuf = null;
    this.heartTimer = 0;
    this.growlTimer = rand(4, 9);
    this.paused = false;
  }

  init() {
    if (this.ctx) {
      this.ctx.resume();
      this.setDuck(false);
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const ctx = (this.ctx = new AC());
    this.master = ctx.createGain();
    this.master.gain.value = 0.72;
    this.master.connect(ctx.destination);
    this.noiseBuf = this.createNoiseBuffer(3.5);
    this.buildAmbient();
    this.buildBeam();
  }

  createNoiseBuffer(seconds) {
    const ctx = this.ctx;
    const len = Math.floor(ctx.sampleRate * seconds);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.02 * white) / 1.02;
      data[i] = last * 3.1;
    }
    return buf;
  }

  buildAmbient() {
    const ctx = this.ctx;

    const wind = ctx.createBufferSource();
    wind.buffer = this.noiseBuf;
    wind.loop = true;
    const windFilter = ctx.createBiquadFilter();
    windFilter.type = 'lowpass';
    windFilter.frequency.value = 430;
    windFilter.Q.value = 0.5;
    const windGain = ctx.createGain();
    windGain.gain.value = 0.075;
    wind.connect(windFilter).connect(windGain).connect(this.master);
    wind.start();

    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.055;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 0.04;
    lfo.connect(lfoGain).connect(windGain.gain);
    lfo.start();

    const droneGain = ctx.createGain();
    droneGain.gain.value = 0.05;
    const droneFilter = ctx.createBiquadFilter();
    droneFilter.type = 'lowpass';
    droneFilter.frequency.value = 165;
    droneGain.connect(droneFilter).connect(this.master);

    [41, 55, 61.5].forEach((freq, i) => {
      const o = ctx.createOscillator();
      o.type = 'sine';
      o.frequency.value = freq;
      const gain = ctx.createGain();
      gain.gain.value = [1, 0.42, 0.3][i];
      o.connect(gain).connect(droneGain);
      o.start();
    });

    const hi = ctx.createOscillator();
    hi.type = 'sine';
    hi.frequency.value = 1244;
    const hiGain = ctx.createGain();
    hiGain.gain.value = 0.0032;
    const trem = ctx.createOscillator();
    trem.frequency.value = 0.09;
    const tremGain = ctx.createGain();
    tremGain.gain.value = 0.0028;
    trem.connect(tremGain).connect(hiGain.gain);
    trem.start();
    hi.connect(hiGain).connect(this.master);
    hi.start();
  }

  buildBeam() {
    const ctx = this.ctx;
    this.beamGain = ctx.createGain();
    this.beamGain.gain.value = 0;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 850;
    this.beamGain.connect(filter).connect(this.master);

    const o1 = ctx.createOscillator();
    o1.type = 'sawtooth';
    o1.frequency.value = 68;
    const o2 = ctx.createOscillator();
    o2.type = 'sine';
    o2.frequency.value = 136;
    const g1 = ctx.createGain();
    g1.gain.value = 0.22;
    const g2 = ctx.createGain();
    g2.gain.value = 0.13;
    o1.connect(g1).connect(this.beamGain);
    o2.connect(g2).connect(this.beamGain);
    o1.start();
    o2.start();

    const source = ctx.createBufferSource();
    source.buffer = this.noiseBuf;
    source.loop = true;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 2400;
    bp.Q.value = 0.8;
    this.sizzleGain = ctx.createGain();
    this.sizzleGain.gain.value = 0;
    source.connect(bp).connect(this.sizzleGain).connect(this.master);
    source.start();
  }

  setBeam(on, hitting) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.beamGain.gain.setTargetAtTime(on ? 0.048 : 0, t, 0.05);
    this.sizzleGain.gain.setTargetAtTime(on && hitting ? 0.036 : 0, t, 0.07);
  }

  setDuck(on) {
    if (!this.ctx) return;
    this.paused = on;
    this.master.gain.setTargetAtTime(on ? 0.22 : 0.72, this.ctx.currentTime, 0.15);
  }

  tone({ freq, endFreq = null, dur = 0.3, vol = 0.1, type = 'sine', delay = 0, attack = 0.01 }) {
    if (!this.ctx || this.paused) return;
    const ctx = this.ctx;
    const t = ctx.currentTime + delay;
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(Math.max(20, freq), t);
    if (endFreq) o.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(this.master);
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  noise({ dur = 0.35, vol = 0.08, type = 'highpass', freq = 1200, q = 0.7, delay = 0 }) {
    if (!this.ctx || this.paused) return;
    const ctx = this.ctx;
    const t = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = freq;
    filter.Q.value = q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(filter).connect(g).connect(this.master);
    src.start(t);
    src.stop(t + dur + 0.05);
  }

  beat(intensity = 1) {
    if (!this.ctx || this.paused) return;
    this.tone({ freq: 58, endFreq: 34, dur: 0.17, vol: 0.13 * intensity, type: 'sine' });
    this.tone({ freq: 45, endFreq: 26, dur: 0.2, vol: 0.09 * intensity, type: 'sine', delay: 0.16 });
  }

  growl() {
    if (!this.ctx || this.paused) return;
    const ctx = this.ctx;
    const t = ctx.currentTime;
    const o = ctx.createOscillator();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(64, t);
    o.frequency.exponentialRampToValueAtTime(33, t + 1.1);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 220;
    filter.Q.value = 3;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.15, t + 0.18);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 1.2);
    o.connect(filter).connect(g).connect(this.master);
    o.start(t);
    o.stop(t + 1.3);
    this.noise({ dur: 1.0, vol: 0.035, type: 'lowpass', freq: 500 });
  }

  hiss() {
    this.noise({ dur: 0.55, vol: 0.12, type: 'highpass', freq: 1700, q: 0.6 });
    this.tone({ freq: 240, endFreq: 95, dur: 0.4, vol: 0.05, type: 'sawtooth' });
  }

  screech() {
    this.tone({ freq: 980, endFreq: 320, dur: 0.55, vol: 0.09, type: 'sawtooth' });
    this.noise({ dur: 0.5, vol: 0.07, type: 'bandpass', freq: 2200, q: 1.4 });
  }

  pickup() {
    this.tone({ freq: 880, dur: 0.45, vol: 0.055, type: 'sine' });
    this.tone({ freq: 1174.7, dur: 0.5, vol: 0.045, type: 'sine', delay: 0.08 });
    this.tone({ freq: 1568, dur: 0.6, vol: 0.035, type: 'sine', delay: 0.16 });
    this.noise({ dur: 0.35, vol: 0.02, type: 'highpass', freq: 3000 });
  }

  hurt() {
    this.tone({ freq: 120, endFreq: 46, dur: 0.42, vol: 0.16, type: 'sawtooth' });
    this.noise({ dur: 0.25, vol: 0.11, type: 'lowpass', freq: 600 });
  }

  gateOpen() {
    [261.6, 329.6, 392.0, 523.2].forEach((f, i) =>
      this.tone({ freq: f, dur: 2.6, vol: 0.04, type: 'sine', delay: i * 0.14, attack: 0.4 })
    );
    this.noise({ dur: 1.4, vol: 0.03, type: 'highpass', freq: 1800 });
  }

  win() {
    [261.6, 329.6, 392.0, 523.2, 659.2].forEach((f, i) =>
      this.tone({ freq: f, dur: 3.5, vol: 0.05, type: 'sine', delay: i * 0.18, attack: 0.6 })
    );
  }

  lose() {
    this.tone({ freq: 196, endFreq: 49, dur: 2.6, vol: 0.11, type: 'sawtooth' });
    this.tone({ freq: 98, endFreq: 30, dur: 3.0, vol: 0.12, type: 'sine', delay: 0.1 });
    this.noise({ dur: 2.0, vol: 0.05, type: 'lowpass', freq: 420 });
  }

  deplete() {
    this.noise({ dur: 0.4, vol: 0.07, type: 'bandpass', freq: 1400, q: 2 });
    this.tone({ freq: 160, endFreq: 60, dur: 0.35, vol: 0.06, type: 'square' });
  }
}

const audio = new AudioEngine();

/* =========================================================================
   INPUT
   ========================================================================= */
const keys = {
  up: false,
  down: false,
  left: false,
  right: false,
  beam: false,
};

let state = 'menu';
let gameTime = 0;
let collected = 0;
let damageFlash = 0;
let trauma = 0;
let edgeTimer = 0;
let deathTimer = 0;
let lastBeamAudio = false;
let lastBeamHitAudio = false;
let menuTime = 0;
const devPreview = new URLSearchParams(location.search).has('play');
function resetKeys() {
  keys.up = keys.down = keys.left = keys.right = keys.beam = false;
  touchMove.active = false;
  touchMove.x = 0;
  touchMove.y = 0;
  if (ui.joystickKnob) ui.joystickKnob.style.transform = 'translate(0px, 0px)';
  if (ui.joystick) ui.joystick.classList.remove('active');
  if (ui.touchBeam) ui.touchBeam.classList.remove('active');
}

window.addEventListener('keydown', (e) => {
  const code = e.code;

  if (code === 'ArrowUp' || code === 'ArrowDown' || code === 'ArrowLeft' || code === 'ArrowRight' || code === 'Space' || code === 'Numpad0') {
    e.preventDefault();
  }

  if (profileOpen) {
    if (code === 'Escape') {
      e.preventDefault();
      closeProfile();
    }
    return;
  }

  if ((code === 'Escape' || code === 'KeyP') && (state === 'playing' || state === 'paused')) {
    togglePause();
    return;
  }

  if (code === 'Enter' && state === 'menu') {
    startGame();
    return;
  }

  if (code === 'KeyR' && (state === 'dead' || state === 'win')) {
    startGame();
    return;
  }

  if (state === 'menu' && code === 'Space') {
    startGame();
    return;
  }

  switch (code) {
    case 'ArrowUp':
    case 'KeyW':
      keys.up = true;
      break;
    case 'ArrowDown':
    case 'KeyS':
      keys.down = true;
      break;
    case 'ArrowLeft':
    case 'KeyA':
      keys.left = true;
      break;
    case 'ArrowRight':
    case 'KeyD':
      keys.right = true;
      break;
    case 'Numpad0':
    case 'Space':
      keys.beam = true;
      break;
  }
});

window.addEventListener('keyup', (e) => {
  switch (e.code) {
    case 'ArrowUp':
    case 'KeyW':
      keys.up = false;
      break;
    case 'ArrowDown':
    case 'KeyS':
      keys.down = false;
      break;
    case 'ArrowLeft':
    case 'KeyA':
      keys.left = false;
      break;
    case 'ArrowRight':
    case 'KeyD':
      keys.right = false;
      break;
    case 'Numpad0':
    case 'Space':
      keys.beam = false;
      break;
  }
});

window.addEventListener('blur', () => {
  resetKeys();
  if (state === 'playing' && !devPreview) togglePause();
});

document.addEventListener('visibilitychange', () => {
  if (document.hidden && state === 'playing' && !devPreview) togglePause();
});

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
  renderer.setSize(window.innerWidth, window.innerHeight);
});

/* =========================================================================
   COLLISIONS / MOVEMENT HELPERS
   ========================================================================= */
function resolveTreeCollisions(pos, radius) {
  for (const t of treeColliders) {
    const dx = pos.x - t.x;
    const dz = pos.z - t.z;
    const min = t.r + radius;
    const d2 = dx * dx + dz * dz;
    if (d2 < min * min && d2 > 0.000001) {
      const d = Math.sqrt(d2);
      const push = (min - d) / d;
      pos.x += dx * push;
      pos.z += dz * push;
    }
  }
}

function clampToWorld(pos, radius) {
  const d = Math.hypot(pos.x, pos.z);
  if (d > radius) {
    pos.x = (pos.x / d) * radius;
    pos.z = (pos.z / d) * radius;
    return true;
  }
  return false;
}

const fadeTmp = new THREE.Matrix4();
const fadeScale = new THREE.Matrix4();

// Pines close to the survivor lose their crowns so the top-down camera
// always keeps the action readable.
function updateTreeFade(dt) {
  const lower = pineFade.lower;
  const upper = pineFade.upper;
  if (!lower || !upper) return;
  const px = player.pos.x;
  const pz = player.pos.z;
  let changed = false;

  for (let i = 0; i < pineFade.data.length; i++) {
    const tree = pineFade.data[i];
    const dx = tree.x - px;
    const dz = tree.z - pz;
    const d = Math.hypot(dx, dz);

    let target = 1;
    if (d < 5.8) {
      target = d <= 3.0 ? 0 : (d - 3.0) / 2.8;
      target = target * target * (3 - 2 * target);
    }

    let st = pineFade.states[i];
    if (Math.abs(st - target) < 0.002) continue;

    st += (target - st) * (1 - Math.exp(-dt * 9));
    if (Math.abs(st - target) < 0.01) st = target;
    pineFade.states[i] = st;

    fadeScale.makeScale(st, st, st);
    fadeTmp.multiplyMatrices(pineFade.base[i], fadeScale);
    lower.setMatrixAt(i, fadeTmp);
    upper.setMatrixAt(i, fadeTmp);
    changed = true;
  }

  if (changed) {
    lower.instanceMatrix.needsUpdate = true;
    upper.instanceMatrix.needsUpdate = true;
  }
}

function movePlayer(dt) {
  let ix = 0;
  let iz = 0;
  if (keys.up) iz -= 1;
  if (keys.down) iz += 1;
  if (keys.left) ix -= 1;
  if (keys.right) ix += 1;
  ix += touchMove.x;
  iz += touchMove.y;

  const len = Math.hypot(ix, iz);
  if (len > 0) {
    ix /= len;
    iz /= len;
  }

  const speed = player.beaming ? PLAYER_SPEED * 0.74 : PLAYER_SPEED;
  const targetVX = ix * speed;
  const targetVZ = iz * speed;
  const smooth = 1 - Math.exp(-dt * 12);
  player.vel.x = lerp(player.vel.x, targetVX, smooth);
  player.vel.z = lerp(player.vel.z, targetVZ, smooth);

  const oldX = player.pos.x;
  const oldZ = player.pos.z;
  player.pos.x += player.vel.x * dt;
  player.pos.z += player.vel.z * dt;
  resolveTreeCollisions(player.pos, 0.48);
  const hitEdge = clampToWorld(player.pos, WORLD_RADIUS);
  if (hitEdge) edgeTimer = 2.2;

  const moved = Math.hypot(player.pos.x - oldX, player.pos.z - oldZ);
  player.walkPhase += moved * 2.6;

  player.group.position.set(player.pos.x, 0, player.pos.z);

  // face movement direction (unless aiming the beam at the monster)
  const moving = len > 0.01;
  if (moving) {
    const desired = Math.atan2(ix, iz);
    player.facing = lerpAngle(player.facing, desired, 1 - Math.exp(-dt * 11));
  }

  const walkAmp = clamp(Math.hypot(player.vel.x, player.vel.z) / PLAYER_SPEED, 0, 1);
  const swing = Math.sin(player.walkPhase * 2.1) * 0.72 * walkAmp;
  player.legs[0].rotation.x = swing;
  player.legs[1].rotation.x = -swing;
  player.arms[0].rotation.x = -swing * 0.65;
  player.arms[1].rotation.x = swing * 0.65;
  player.bodyVisual.position.y = Math.abs(Math.sin(player.walkPhase * 2.1)) * 0.045 * walkAmp;

  if (player.lantern) {
    player.lantern.rotation.x = Math.sin(player.walkPhase * 2.1) * 0.16 * walkAmp;
    player.lantern.rotation.z = Math.cos(player.walkPhase * 1.5) * 0.1 * walkAmp;
  }
}

/* =========================================================================
   BEAM LOGIC
   ========================================================================= */
function updateBeam(dt) {
  const wants = keys.beam && !player.beamDepleted && player.alive;
  player.beaming = wants && player.energy > 0.5;

  if (player.beaming) {
    player.energy = Math.max(0, player.energy - BEAM_DRAIN * dt);
    if (player.energy <= 0) {
      player.beaming = false;
      player.beamDepleted = true;
      audio.deplete();
    }
  } else {
    player.energy = Math.min(100, player.energy + BEAM_RECHARGE * dt);
    if (player.beamDepleted && player.energy > 24) player.beamDepleted = false;
  }

  const distToMonster = dist2D(player.pos.x, player.pos.z, monster.pos.x, monster.pos.z);
  const canHit = player.beaming && monster.group.visible && distToMonster < BEAM_RANGE && monster.state !== 'flee';
  const canPushWhileFleeing = player.beaming && monster.group.visible && distToMonster < BEAM_RANGE;
  monster.beamed = player.beaming && canPushWhileFleeing;

  beamOrigin.set(player.pos.x, 1.35, player.pos.z);
  let aimYaw = player.facing;

  if (monster.group.visible && distToMonster < BEAM_RANGE + 2) {
    const dx = monster.pos.x - player.pos.x;
    const dz = monster.pos.z - player.pos.z;
    aimYaw = Math.atan2(dx, dz);

    if (player.beaming) {
      // the character turns toward his prey while channeling the light
      player.facing = lerpAngle(player.facing, aimYaw, 1 - Math.exp(-dt * 9));
      player.group.rotation.y = player.facing;
    }
  }

  if (player.beaming) {
    if (monster.group.visible && distToMonster < BEAM_RANGE) {
      beamTargetPoint.set(monster.pos.x, 2.25, monster.pos.z);
    } else {
      const dirX = Math.sin(player.facing);
      const dirZ = Math.cos(player.facing);
      beamTargetPoint.set(player.pos.x + dirX * 16, 0.15, player.pos.z + dirZ * 16);
    }

    beamDir.copy(beamTargetPoint).sub(beamOrigin);
    const length = beamDir.length();
    beamDir.normalize();

    const flicker = player.energy < 22 ? rand(0.72, 1) : rand(0.92, 1);
    const intensity = (canHit ? 1050 : 720) * flicker * (player.energy < 12 ? 0.6 : 1);

    beamSpot.position.copy(beamOrigin);
    beamSpot.target.position.copy(beamTargetPoint);
    beamSpot.intensity = lerp(beamSpot.intensity, intensity, 1 - Math.exp(-dt * 18));
    beamSpot.angle = 0.19;

    beamMesh.visible = true;
    beamCore.visible = true;
    beamMesh.position.copy(beamOrigin);
    beamMesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), beamDir);
    beamMesh.scale.set(0.8 * flicker, 0.8 * flicker, length);
    beamMat.opacity = 0.12 * flicker;

    beamCore.position.copy(beamOrigin);
    beamCore.quaternion.copy(beamMesh.quaternion);
    beamCore.scale.set(0.2 * flicker, 0.2 * flicker, length);
    beamMatCore.opacity = 0.26 * flicker;

    beamLine.visible = true;
    beamLineGlow.visible = true;
    beamLine.position.copy(beamOrigin).add(beamTargetPoint).multiplyScalar(0.5);
    beamLine.quaternion.copy(beamMesh.quaternion);
    beamLine.scale.set(1, 1, length);
    beamLineGlow.position.copy(beamLine.position);
    beamLineGlow.quaternion.copy(beamMesh.quaternion);
    beamLineGlow.scale.set(1, 1, length);
    beamLineMat.opacity = (canHit ? 0.9 : 0.55) * flicker;
    beamLineGlowMat.opacity = (canHit ? 0.24 : 0.12) * flicker;

    beamEndGlow.position.copy(beamTargetPoint);
    const glowPulse = 0.75 + Math.sin(gameTime * 24) * 0.15;
    beamEndGlow.material.opacity = canHit ? 0.95 * glowPulse : 0.32;
    beamEndGlow.scale.setScalar(canHit ? 6.5 : 3.6);
    beamEndGlow.material.color.setHex(canHit ? 0xfff0c4 : 0xe8c98a);
  } else {
    beamSpot.intensity = lerp(beamSpot.intensity, 0, 1 - Math.exp(-dt * 20));
    beamMesh.visible = false;
    beamCore.visible = false;
    beamLine.visible = false;
    beamLineGlow.visible = false;
    beamEndGlow.material.opacity = lerp(beamEndGlow.material.opacity, 0, 1 - Math.exp(-dt * 16));
  }

  // fear & push
  if (player.beaming && monster.group.visible) {
    const d = dist2D(player.pos.x, player.pos.z, monster.pos.x, monster.pos.z);
    if (d < BEAM_RANGE) {
      const dx = monster.pos.x - player.pos.x;
      const dz = monster.pos.z - player.pos.z;
      const inv = 1 / Math.max(0.001, d);

      if (monster.state !== 'flee') {
        const resist = 0.82 + collected * 0.055;
        monster.fear += dt * resist;
        if (monster.fear >= 1) {
          monster.fear = 0;
          monster.state = 'flee';
          monster.fleeTimer = rand(3.0, 4.4);
          audio.screech();
          spawnBurst(new THREE.Vector3(monster.pos.x, 2.4, monster.pos.z), 0xfff0b0, 9, 0.9);
          trauma = Math.max(trauma, 0.28);
          run.repels++;
          profile.onMonsterRepelled();
        }
      }

      // beam physically holds him back
      monster.vel.x += (dx * inv) * 13 * dt;
      monster.vel.z += (dz * inv) * 13 * dt;

      // sparks on the cat
      if (Math.random() < dt * 22) {
        spawnBurst(
          new THREE.Vector3(monster.pos.x + rand(-0.7, 0.7), rand(1.4, 3.2), monster.pos.z + rand(-0.7, 0.7)),
          0xffe6a8,
          rand(1.4, 2.6),
          0.35
        );
      }

      audio.setBeam(true, true);
    } else {
      audio.setBeam(true, false);
    }
  } else {
    audio.setBeam(player.beaming, false);
  }
}

/* =========================================================================
   MONSTER LOGIC
   ========================================================================= */
function updateMonster(dt) {
  if (!monster.group.visible) return;

  const dx = player.pos.x - monster.pos.x;
  const dz = player.pos.z - monster.pos.z;
  const dist = Math.hypot(dx, dz) || 0.001;
  const nx = dx / dist;
  const nz = dz / dist;

  monster.attackCooldown = Math.max(0, monster.attackCooldown - dt);
  monster.attackAnim = Math.max(0, monster.attackAnim - dt * 1.8);
  monster.spawnGrace = Math.max(0, monster.spawnGrace - dt);

  let desiredVX = 0;
  let desiredVZ = 0;
  let speed = 0;

  if (monster.state === 'flee') {
    monster.fleeTimer -= dt;
    speed = 8.4;
    desiredVX = -nx * speed;
    desiredVZ = -nz * speed;
    if (monster.fleeTimer <= 0) {
      monster.state = 'hunt';
      monster.fear = 0;
      audio.growl();
    }
  } else {
    const base = 2.95 + collected * 0.21 + Math.min(1.25, gameTime * 0.009);
    speed = Math.min(5.45, base);
    if (dist > 26) speed = Math.max(speed + 1.7, 5.9);
    if (dist < 12) speed *= 1.1;

    let dirX = nx;
    let dirZ = nz;

    // predatory sideways drift
    const strafe = Math.sin(gameTime * 1.25 + 1.7) * (dist < 18 ? 0.3 : 0.12);
    dirX += -nz * strafe;
    dirZ += nx * strafe;

    const dl = Math.hypot(dirX, dirZ) || 1;
    dirX /= dl;
    dirZ /= dl;

    desiredVX = dirX * speed;
    desiredVZ = dirZ * speed;

    if (monster.beamed) {
      desiredVX *= 0.18;
      desiredVZ *= 0.18;
    }
  }

  const damping = 1 - Math.exp(-dt * 5.2);
  monster.vel.x = lerp(monster.vel.x, desiredVX, damping);
  monster.vel.z = lerp(monster.vel.z, desiredVZ, damping);

  // beam push is already added in updateBeam, but clamp absurd speeds
  const vlen = Math.hypot(monster.vel.x, monster.vel.z);
  if (vlen > 15) {
    monster.vel.x = (monster.vel.x / vlen) * 15;
    monster.vel.z = (monster.vel.z / vlen) * 15;
  }

  monster.pos.x += monster.vel.x * dt;
  monster.pos.z += monster.vel.z * dt;
  resolveTreeCollisions(monster.pos, 1.1);
  clampToWorld(monster.pos, 74);

  monster.group.position.set(monster.pos.x, 0, monster.pos.z);

  // facing
  let faceX = monster.vel.x;
  let faceZ = monster.vel.z;
  if (vlen < 0.2 || monster.beamed) {
    faceX = dx;
    faceZ = dz;
  }
  if (monster.state === 'flee') {
    faceX = -nx;
    faceZ = -nz;
  }
  if (Math.hypot(faceX, faceZ) > 0.05) {
    const targetFace = Math.atan2(faceX, faceZ);
    monster.facing = lerpAngle(monster.facing, targetFace, 1 - Math.exp(-dt * 7));
  }
  monster.group.rotation.y = monster.facing;

  // fear decay when not under beam
  if (!monster.beamed) monster.fear = Math.max(0, monster.fear - dt * 0.35);

  // attack
  if (
    monster.state !== 'flee' &&
    !monster.beamed &&
    dist < 2.9 &&
    monster.attackCooldown <= 0 &&
    player.alive &&
    monster.spawnGrace <= 0
  ) {
    monster.attackCooldown = 1.35;
    monster.attackAnim = 1;
    damagePlayer(21, nx, nz);
    audio.hiss();
  }

  animateMonster(dt, speed);
}

function animateMonster(dt, speed) {
  monster.animTime += dt * (1.4 + speed * 0.5);
  const amp = clamp(speed / 5, 0.25, 1.25);
  const t = monster.animTime;

  for (let i = 0; i < monster.legs.length; i++) {
    const leg = monster.legs[i];
    const swing = Math.sin(t * 2.2 + leg.phase) * 0.5 * amp;
    leg.group.rotation.x = swing;
    leg.group.rotation.z = leg.baseX > 0 ? -0.04 : 0.04;
  }

  monster.visual.position.y = Math.abs(Math.sin(t * 2.2)) * 0.07 * amp;

  let headTiltX = 0.02 + Math.sin(t * 0.8) * 0.02;
  let headTiltY = Math.sin(t * 0.55) * 0.06;
  let jawOpen = 0;

  if (monster.beamed) {
    headTiltX = 0.4;
    headTiltY = Math.sin(t * 9) * 0.12 + 0.3;
    monster.visual.position.x = Math.sin(t * 34) * 0.035;
  } else {
    monster.visual.position.x = lerp(monster.visual.position.x, 0, 1 - Math.exp(-dt * 8));
  }

  if (monster.state === 'flee') {
    headTiltX = 0.3;
    headTiltY = 0;
  }

  if (monster.attackAnim > 0) {
    const a = Math.sin(monster.attackAnim * Math.PI);
    jawOpen = a * 0.65;
    headTiltX = -0.15 - a * 0.25;
    monster.visual.position.z = -a * 0.35;
  } else {
    monster.visual.position.z = lerp(monster.visual.position.z, 0, 1 - Math.exp(-dt * 8));
  }

  monster.head.rotation.x = lerp(monster.head.rotation.x, headTiltX, 1 - Math.exp(-dt * 10));
  monster.head.rotation.y = lerp(monster.head.rotation.y, headTiltY, 1 - Math.exp(-dt * 10));
  monster.jaw.rotation.x = lerp(monster.jaw.rotation.x, jawOpen, 1 - Math.exp(-dt * 16));

  if (monster.tail) {
    monster.tail.rotation.z = Math.sin(t * 1.3) * 0.09;
    monster.tail.rotation.y = Math.sin(t * 0.8) * 0.07;
  }

  const eyePulse = 0.8 + Math.sin(gameTime * 3.2) * 0.12;
  const eyeVisible = monster.beamed ? 0.35 : 1;
  for (const eye of monster.eyes) {
    eye.material.opacity = eyePulse * eyeVisible;
    eye.scale.setScalar(monster.beamed ? 1.2 : 1.9 + Math.sin(gameTime * 3.2) * 0.15);
  }
  monster.eyeLight.intensity = (monster.beamed ? 0.8 : 3.4) * eyePulse;
}

/* =========================================================================
   DAMAGE / DEATH
   ========================================================================= */
function damagePlayer(amount, nx, nz) {
  if (!player.alive) return;

  const actualDamage = Math.min(player.hp, amount);
  player.hp = Math.max(0, player.hp - amount);
  run.damageTaken += actualDamage;
  damageFlash = 1;
  trauma = Math.min(1, trauma + 0.6);

  const awayX = -nx;
  const awayZ = -nz;
  player.pos.x += awayX * 2.1;
  player.pos.z += awayZ * 2.1;
  resolveTreeCollisions(player.pos, 0.48);
  clampToWorld(player.pos, WORLD_RADIUS);
  player.group.position.set(player.pos.x, 0, player.pos.z);

  audio.hurt();

  if (player.hp <= 0) {
    player.alive = false;
    player.beaming = false;
    audio.setBeam(false, false);
    state = 'dead';
    deathTimer = 0.9;
    resetKeys();
    audio.lose();
    monster.state = 'hunt';
    monster.attackAnim = 1;
    profile.finishRun(false, 0);
  }
}

function showDeath() {
  ui.overSouls.textContent = `${collected} / ${SOUL_TOTAL}`;
  ui.overTime.textContent = formatTime(gameTime);
  renderRunRewards(ui.overRewards);
  ui.gameover.classList.remove('hidden');
  ui.hud.classList.add('hidden');
}

function winGame() {
  if (state !== 'playing') return;
  state = 'win';
  resetKeys();
  player.beaming = false;
  audio.setBeam(false, false);
  audio.win();
  profile.finishRun(true, player.hp);
  ui.winSouls.textContent = `${collected} / ${SOUL_TOTAL}`;
  ui.winTime.textContent = formatTime(gameTime);
  renderRunRewards(ui.winRewards);
  ui.win.classList.remove('hidden');
  ui.hud.classList.add('hidden');
  spawnBurst(new THREE.Vector3(player.pos.x, 2, player.pos.z), 0xa5ffc0, 14, 1.4);
}

/* =========================================================================
   SOULS / GATE LOGIC
   ========================================================================= */
let lastSoulLight = null;

function updateSouls(dt) {
  let nearest = null;
  let nearestDist = Infinity;

  for (const s of souls) {
    if (s.collected) continue;

    s.phase += dt;
    const bob = Math.sin(s.phase * 1.8) * 0.14;
    s.core.position.y = 1.05 + bob;
    s.glow.position.y = 1.05 + bob;
    s.glow.material.opacity = 0.72 + Math.sin(s.phase * 2.6) * 0.2;
    s.core.rotation.y += dt * 0.9;
    s.shaft.material.opacity = 0.05 + Math.sin(s.phase * 1.4) * 0.02;
    s.ring.scale.setScalar(1 + Math.sin(s.phase * 1.7) * 0.06);

    const d = dist2D(player.pos.x, player.pos.z, s.pos.x, s.pos.z);
    if (d < nearestDist) {
      nearestDist = d;
      nearest = s;
    }

    if (d < 1.9) {
      s.collected = true;
      soulGroup.remove(s.group);
      collected++;
      run.souls = collected;
      player.hp = Math.min(100, player.hp + 9);
      player.energy = Math.min(100, player.energy + 30);
      audio.pickup();
      spawnBurst(new THREE.Vector3(s.pos.x, 1.2, s.pos.z), 0x9dffbe, 8, 0.9);
      trauma = Math.max(trauma, 0.12);
      profile.onSoulCollected();

      if (collected >= SOUL_TOTAL) {
        gate.unlocked = true;
        gate.group.visible = true;
        audio.gateOpen();
        spawnBurst(new THREE.Vector3(gatePos.x, 3, gatePos.z), 0x9dffbe, 16, 1.6);
        monster.fear = 0;
        monster.state = 'flee';
        monster.fleeTimer = 2.4;
        audio.screech();
      } else {
        audio.growl();
      }
    }
  }

  // one moving soul light for performance
  if (nearest) {
    if (lastSoulLight !== nearest) {
      lastSoulLight = nearest;
    }
    const d = dist2D(player.pos.x, player.pos.z, nearest.pos.x, nearest.pos.z);
    soulLight.position.set(nearest.pos.x, 1.4, nearest.pos.z);
    soulLight.intensity = clamp(1 - (d - 4) / 12, 0, 1) * 7;
  } else {
    soulLight.intensity = 0;
  }
}

function updateGate(dt) {
  if (!gate.unlocked) return;
  gate.ring.rotation.z += dt * 0.35;
  gate.portal.material.opacity = 0.12 + Math.sin(gameTime * 2.1) * 0.05;
  gate.light.intensity = 22 + Math.sin(gameTime * 1.7) * 6;
  const s = 1 + Math.sin(gameTime * 1.3) * 0.04;
  gate.shaft.scale.set(s, 1, s);

  if (state === 'playing') {
    const d = dist2D(player.pos.x, player.pos.z, gatePos.x, gatePos.z);
    if (d < GATE_TRIGGER) {
      winGame();
    }
  }
}

/* =========================================================================
   HUD
   ========================================================================= */
function formatTime(t) {
  const m = Math.floor(t / 60);
  const s = Math.floor(t % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

let lastHpShown = -1;
let lastEnergyShown = -1;

function updateHUD() {
  const hpRounded = Math.round(player.hp);
  if (hpRounded !== lastHpShown) {
    lastHpShown = hpRounded;
    ui.hpFill.style.width = `${Math.max(0, hpRounded)}%`;
    ui.hpValue.textContent = String(hpRounded);
    // low health vignette
    if (hpRounded < 35) ui.lowlight.classList.add('show');
    else ui.lowlight.classList.remove('show');
  }

  const enRounded = Math.round(player.energy);
  if (enRounded !== lastEnergyShown) {
    lastEnergyShown = enRounded;
    ui.lightFill.style.width = `${Math.max(0, enRounded)}%`;
    ui.lightValue.textContent = String(enRounded);
    ui.lightFill.classList.toggle('low', player.energy < 24);
  }

  ui.timer.textContent = formatTime(gameTime);
  ui.soulsCount.textContent = `${collected} / ${SOUL_TOTAL}`;

  if (gate.unlocked) {
    ui.objectiveKicker.textContent = 'ВРАТА ОТКРЫТЫ';
    ui.objectiveText.textContent = 'Бегите к вратам';
  } else {
    ui.objectiveKicker.textContent = 'ЛЕС НЕ ОТПУСТИТ';
    ui.objectiveText.textContent = 'Соберите угасшие души';
  }

  // compass to nearest objective
  let targetX = 0;
  let targetZ = 0;
  let hasTarget = false;
  if (gate.unlocked) {
    targetX = gatePos.x;
    targetZ = gatePos.z;
    hasTarget = true;
  } else {
    let best = Infinity;
    for (const s of souls) {
      if (s.collected) continue;
      const d = dist2D(player.pos.x, player.pos.z, s.pos.x, s.pos.z);
      if (d < best) {
        best = d;
        targetX = s.pos.x;
        targetZ = s.pos.z;
        hasTarget = true;
      }
    }
  }

  if (hasTarget) {
    const dx = targetX - player.pos.x;
    const dz = targetZ - player.pos.z;
    const d = Math.hypot(dx, dz);
    const deg = (Math.atan2(dx, -dz) * 180) / Math.PI;
    ui.compassArrow.style.transform = `rotate(${deg}deg)`;
    ui.compassDist.textContent = `${Math.round(d)} м`;
  }

  const md = dist2D(player.pos.x, player.pos.z, monster.pos.x, monster.pos.z);
  ui.threat.classList.remove('close', 'attack');
  if (md < 8) {
    ui.threat.textContent = 'БЕГИ';
    ui.threat.classList.add('attack');
  } else if (md < 17) {
    ui.threat.textContent = 'ОН БЛИЗКО';
    ui.threat.classList.add('close');
  } else if (md < 28) {
    ui.threat.textContent = 'ОН ГДЕ-ТО РЯДОМ';
  } else {
    ui.threat.textContent = 'ТИХО';
  }

  ui.proximity.classList.toggle('show', md < 9 && monster.state !== 'flee' && player.alive);

  ui.beamStatus.classList.toggle('show', player.beaming);
  ui.beamStatus.classList.toggle('exhausted', player.beamDepleted);
  ui.beamGlow.classList.toggle('active', player.beaming);

  ui.edgeWarning.classList.toggle('show', edgeTimer > 0);

  ui.damage.style.opacity = String(damageFlash * 0.85);
}

/* =========================================================================
   GAME FLOW
   ========================================================================= */
function resetGame() {
  player.pos.set(0, 0, 0);
  player.vel.set(0, 0, 0);
  player.facing = Math.PI;
  player.group.position.set(player.pos.x, 0, player.pos.z);
  player.group.rotation.y = player.facing;
  player.hp = 100;
  player.energy = 100;
  player.beamDepleted = false;
  player.beaming = false;
  player.alive = true;
  player.walkPhase = 0;

  monster.pos.set(0, 0, -30);
  monster.vel.set(0, 0, 0);
  monster.facing = 0;
  monster.state = 'hunt';
  monster.fear = 0;
  monster.fleeTimer = 0;
  monster.attackCooldown = 1.5;
  monster.attackAnim = 0;
  monster.beamed = false;
  monster.group.position.copy(monster.pos);
  monster.group.visible = true;
  monster.spawnGrace = 2.5;

  collected = 0;
  gameTime = 0;
  damageFlash = 0;
  trauma = 0;
  edgeTimer = 0;
  lastHpShown = -1;
  lastEnergyShown = -1;
  gate.unlocked = false;
  gate.group.visible = false;
  lastSoulLight = null;
  beginRun();

  spawnSouls();

  // snap camera
  camera.position.set(player.pos.x, CAMERA_OFFSET.y, player.pos.z + CAMERA_OFFSET.z);
  camera.lookAt(player.pos.x, 1, player.pos.z);

  updateHUD();
  audio.setBeam(false, false);
}

const aura = {};

function startGame() {
  audio.init();
  audio.setDuck(false);
  resetGame();
  state = 'playing';
  ui.menu.classList.add('hidden');
  ui.gameover.classList.add('hidden');
  ui.win.classList.add('hidden');
  ui.pause.classList.add('hidden');
  ui.hud.classList.remove('hidden');
  ui.proximity.classList.remove('show');
  ui.edgeWarning.classList.remove('show');
  ui.damage.style.opacity = '0';
  spawnBurst(new THREE.Vector3(player.pos.x, 1.6, player.pos.z), 0xffc57a, 8, 1.0);
}

function togglePause() {
  if (state === 'playing') {
    state = 'paused';
    resetKeys();
    audio.setDuck(true);
    audio.setBeam(false, false);
    ui.pause.classList.remove('hidden');
  } else if (state === 'paused') {
    state = 'playing';
    audio.setDuck(false);
    ui.pause.classList.add('hidden');
  }
}

$('start-btn').addEventListener('click', startGame);
$('restart-btn').addEventListener('click', startGame);
$('again-btn').addEventListener('click', startGame);
$('resume-btn').addEventListener('click', togglePause);

/* =========================================================================
   CAMERA
   ========================================================================= */
let camShakeX = 0;
let camShakeZ = 0;

function updateCamera(dt) {
  if (state === 'menu') {
    menuTime += dt;
    const px = Math.sin(menuTime * 0.13) * 1.6;
    const pz = 4 + Math.cos(menuTime * 0.11) * 1.4;
    camera.position.x = lerp(camera.position.x, px, 1 - Math.exp(-dt * 1.5));
    camera.position.y = lerp(camera.position.y, 24, 1 - Math.exp(-dt * 1.5));
    camera.position.z = lerp(camera.position.z, pz + CAMERA_OFFSET.z, 1 - Math.exp(-dt * 1.5));
    camera.lookAt(0, 1.1, 0);
    return;
  }

  if (state === 'dead') {
    deathTimer -= dt;
    trauma = Math.max(0, trauma - dt * 0.5);
    if (deathTimer <= 0 && ui.gameover.classList.contains('hidden')) {
      showDeath();
    }
  } else {
    trauma = Math.max(0, trauma - dt * 1.75);
  }

  const desiredX = player.pos.x + player.vel.x * 0.12;
  const desiredZ = player.pos.z + CAMERA_OFFSET.z + player.vel.z * 0.12;
  const follow = 1 - Math.exp(-dt * (state === 'dead' ? 2 : 4.5));
  camera.position.x = lerp(camera.position.x, desiredX, follow);
  camera.position.y = lerp(camera.position.y, CAMERA_OFFSET.y, follow);
  camera.position.z = lerp(camera.position.z, desiredZ, follow);

  const shake = trauma * trauma;
  if (shake > 0.001) {
    camShakeX = (Math.random() - 0.5) * shake * 2.2;
    camShakeZ = (Math.random() - 0.5) * shake * 2.2;
    camera.position.x += camShakeX;
    camera.position.z += camShakeZ;
  }

  camera.lookAt(
    player.pos.x + player.vel.x * 0.16,
    0.9 + (state === 'dead' ? 0.4 : 0),
    player.pos.z + player.vel.z * 0.16
  );
}

/* =========================================================================
   MAIN LOOP
   ========================================================================= */
const clock = new THREE.Clock();

function updatePlaying(dt) {
  gameTime += dt;
  edgeTimer = Math.max(0, edgeTimer - dt);
  damageFlash = Math.max(0, damageFlash - dt * 2.2);
  profile.onSurvivalTick(gameTime);

  movePlayer(dt);
  updateBeam(dt);
  updateMonster(dt);
  updateSouls(dt);
  updateGate(dt);
  updateTreeFade(dt);
  updateEffects(dt);
  updateCamera(dt);
  updateHUD();

  // fireflies
  fireflies.rotation.y += dt * 0.008;
  fireflies.position.y = Math.sin(gameTime * 0.35) * 0.18;

  // soul / gate light pulsing
  gate.ring.material.opacity = gate.unlocked ? 0.45 + Math.sin(gameTime * 2.2) * 0.2 : 0;
  gate.portal.material.opacity = gate.unlocked ? 0.13 + Math.sin(gameTime * 2.1) * 0.04 : 0;

  // lantern flicker
  const flick = 0.92 + Math.sin(gameTime * 17) * 0.03 + Math.sin(gameTime * 41) * 0.02 + rand(-0.02, 0.02);
  player.lanternLight.intensity = 120 * flick;
  player.lanternGlow.material.opacity = 0.45 + flick * 0.18;

  // player body idle
  if (state === 'playing') {
    player.group.rotation.y = player.facing;
  }

  // audio proximity heartbeat
  if (monster.group.visible) {
    const md = dist2D(player.pos.x, player.pos.z, monster.pos.x, monster.pos.z);
    audio.heartTimer -= dt;
    if (md < 24 && audio.heartTimer <= 0 && state === 'playing') {
      const closeness = clamp(1 - (md - 3) / 21, 0, 1);
      audio.beat(0.35 + closeness * 0.9);
      audio.heartTimer = lerp(1.35, 0.42, closeness);
    }

    audio.growlTimer -= dt;
    if (md < 20 && audio.growlTimer <= 0) {
      audio.growl();
      audio.growlTimer = rand(5, 11);
    }
  }
}

function updateMenu(dt) {
  updateCamera(dt);
  updateEffects(dt);
  menuTime += 0;
  player.facing = Math.PI;
  player.group.rotation.y = player.facing;

  // gentle idle breathing
  const t = performance.now() * 0.001;
  player.bodyVisual.position.y = 0;
  player.legs[0].rotation.x = 0;
  player.legs[1].rotation.x = 0;
  player.arms[0].rotation.x = 0;
  player.arms[1].rotation.x = 0;
  player.lanternLight.intensity = 120 * (0.9 + Math.sin(t * 13) * 0.03 + rand(-0.03, 0.03));
  player.lanternGlow.material.opacity = 0.5 + Math.sin(t * 8) * 0.07;
  player.lantern.rotation.z = Math.sin(t * 0.8) * 0.035;

  fireflies.rotation.y += dt * 0.004;
  fireflies.position.y = Math.sin(t * 0.4) * 0.15;
}

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);

  if (state === 'playing') {
    updatePlaying(dt);
  } else if (state === 'paused') {
    // keep the world breathing quietly, but freeze gameplay
    fireflies.rotation.y += dt * 0.003;
  } else if (state === 'menu') {
    updateMenu(dt);
  } else if (state === 'dead') {
    updateCamera(dt);
    updateEffects(dt);
    // monster looms over the player
    if (monster.group.visible) {
      animateMonster(dt, 1);
      monster.head.rotation.x = lerp(monster.head.rotation.x, -0.25, 1 - Math.exp(-dt * 3));
      const lookX = player.pos.x;
      const lookZ = player.pos.z;
      const a = Math.atan2(lookX - monster.pos.x, lookZ - monster.pos.z);
      monster.facing = lerpAngle(monster.facing, a, 1 - Math.exp(-dt * 2));
      monster.group.rotation.y = monster.facing;
    }
    updateHUD();
  } else if (state === 'win') {
    updateCamera(dt);
    updateEffects(dt);
    updateGate(dt);
  }

  // constant small render-side life
  if (state !== 'menu') {
    fireflies.rotation.y += 0.00002;
  }

  renderer.render(scene, camera);
}

// initial state
bindProfileUI();
bindTouchControls();
detectTouchMode();
profile.loadLocal();
profile.attachTelegramFallback();
refreshProfileUI();
profile.initTelegram();
updateHUD();
ui.hud.classList.add('hidden');
window.addEventListener('online', () => {
  if (profile.canServerSync()) profile.syncServer();
  if (profileOpen) profile.loadLeaderboard();
});
animate();

/* dev preview: ?play=1&near=1&beam=1 | ?touch=1 | ?profile=1 */
{
  const qp = new URLSearchParams(location.search);
  if (qp.has('touch')) enableTouchMode();
  if (qp.has('profile')) {
    setTimeout(() => openProfile(), qp.has('play') ? 600 : 80);
  }
  if (qp.has('play')) {
    setTimeout(() => {
      startGame();
      if (qp.has('near')) {
        monster.pos.set(player.pos.x, 0, player.pos.z - 7.5);
        monster.group.position.copy(monster.pos);
        monster.attackCooldown = 3;
        monster.spawnGrace = 3;
      }
      if (qp.has('beam')) keys.beam = true;
      if (qp.has('up')) keys.up = true;
      if (qp.has('down')) keys.down = true;
      if (qp.has('left')) keys.left = true;
      if (qp.has('right')) keys.right = true;
      if (qp.has('soul')) {
        for (const s of souls) {
          const d = dist2D(s.pos.x, s.pos.z, player.pos.x, player.pos.z);
          if (d < 60) {
            s.pos.x = player.pos.x + 3.5;
            s.pos.z = player.pos.z - 3;
            s.group.position.copy(s.pos);
            break;
          }
        }
      }
    }, 150);
  }
}

/* expose some internals for debugging (safe, non-breaking) */
window.__forestGame = {
  scene, camera, player, monster, souls, gate, keys, startGame,
  profile, run, ACHIEVEMENTS, levelInfo, openProfile, closeProfile,
  getState: () => state,
  getGameTime: () => gameTime,
  getApiBase: () => API_BASE,
};
