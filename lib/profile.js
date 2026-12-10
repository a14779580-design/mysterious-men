// Guest profile + starter wallet, stored on this phone.
// Uses the same mm_profile key as app/room/[id]/page.js (id, name, avatar stay the same).

export const PROFILE_KEY = 'mm_profile';
export const WALLET_KEY = 'mm_wallet';

export const AVATARS = ['🕵🏻', '🎩', '🦉', '🐺', '🦊', '🐈‍⬛', '🎭', '🌙', '🗝️', '🔦', '🃏', '🦇'];

export const STARTER_WALLET = { diamonds: 100, coins: 500 };

export const DAILY_TASKS = [
  { id: 'checkin', title: 'Daily check-in', hint: 'Open the app today', coins: 50, diamonds: 0 },
  { id: 'join_room', title: 'Join a voice room', hint: 'Enter any live room', coins: 30, diamonds: 0 },
  { id: 'start_room', title: 'Start your own room', hint: 'Host a room for others', coins: 0, diamonds: 10 },
];

const isBrowser = () => typeof window !== 'undefined';

function read(key) {
  if (!isBrowser()) return null;
  try {
    return JSON.parse(localStorage.getItem(key) || 'null');
  } catch {
    return null;
  }
}

function write(key, value) {
  if (!isBrowser()) return;
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {}
}

export function makeId() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID();
  return 'g-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
}

// 8-digit public ID shown on the Mine tab, e.g. 10048291
function makeUid() {
  return String(Math.floor(10000000 + Math.random() * 90000000));
}

export function todayKey() {
  const d = new Date();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${mm}-${dd}`;
}

/* ---------------- Profile ---------------- */

export function loadProfile() {
  const p = read(PROFILE_KEY);
  if (!p || !p.id || !p.name || !p.avatar) return null;
  if (!p.uid || !p.level) {
    const fixed = { ...p, uid: p.uid || makeUid(), level: p.level || 1 };
    write(PROFILE_KEY, fixed);
    return fixed;
  }
  return p;
}

export function saveProfile(name, avatar, existing) {
  const next = {
    id: existing?.id || makeId(),
    uid: existing?.uid || makeUid(),
    level: existing?.level || 1,
    name: name.trim(),
    avatar,
  };
  write(PROFILE_KEY, next);
  return next;
}

/* ---------------- Wallet + daily tasks ---------------- */

function normalizeWallet(w) {
  const today = todayKey();
  const base =
    w && typeof w.coins === 'number' && typeof w.diamonds === 'number'
      ? w
      : { ...STARTER_WALLET, day: today, done: [], claimed: [] };

  const fresh = base.day !== today;
  const done = fresh || !Array.isArray(base.done) ? [] : base.done;
  const claimed = fresh || !Array.isArray(base.claimed) ? [] : base.claimed;

  // Opening the app today completes the check-in task
  return {
    ...base,
    day: today,
    done: done.includes('checkin') ? done : [...done, 'checkin'],
    claimed,
  };
}

export function loadWallet() {
  const w = normalizeWallet(read(WALLET_KEY));
  write(WALLET_KEY, w);
  return w;
}

export function markTaskDone(taskId) {
  const w = loadWallet();
  if (w.done.includes(taskId)) return w;
  const next = { ...w, done: [...w.done, taskId] };
  write(WALLET_KEY, next);
  return next;
}

export function claimTask(taskId) {
  const w = loadWallet();
  const task = DAILY_TASKS.find((t) => t.id === taskId);
  if (!task || !w.done.includes(taskId) || w.claimed.includes(taskId)) return w;
  const next = {
    ...w,
    coins: w.coins + task.coins,
    diamonds: w.diamonds + task.diamonds,
    claimed: [...w.claimed, taskId],
  };
  write(WALLET_KEY, next);
  return next;
}

export function countUnclaimed(w) {
  if (!w) return 0;
  return DAILY_TASKS.filter((t) => w.done.includes(t.id) && !w.claimed.includes(t.id)).length;
}
