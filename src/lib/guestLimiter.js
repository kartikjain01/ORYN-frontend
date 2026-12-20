const LIMITS = {
  tts: 3,
  stt: 3,
  clone: 2,
  editor: 3,
  caption: 2,
};

const STORAGE_KEY = 'oryn_guest_usage';
const BACKUP_KEY = 'oryn_gu_b';
const COOKIE_KEY = 'oryn_gu';

function getToday() {
  return new Date().toISOString().slice(0, 10);
}

function readStore(key, storage = localStorage) {
  try {
    const raw = storage.getItem(key);
    if (!raw) return null;
    const data = JSON.parse(raw);
    if (data._date !== getToday()) return null;
    return data;
  } catch {
    return null;
  }
}

function readCookie() {
  try {
    const match = document.cookie.match(new RegExp(`(?:^|; )${COOKIE_KEY}=([^;]*)`));
    if (!match) return null;
    const data = JSON.parse(decodeURIComponent(match[1]));
    if (data._date !== getToday()) return null;
    return data;
  } catch {
    return null;
  }
}

function getUsage() {
  const primary = readStore(STORAGE_KEY);
  const backup = readStore(BACKUP_KEY);
  const cookie = readCookie();
  const session = readStore(STORAGE_KEY, sessionStorage);

  const sources = [primary, backup, cookie, session].filter(Boolean);
  if (sources.length === 0) return {};

  const merged = {};
  for (const src of sources) {
    for (const key of Object.keys(LIMITS)) {
      merged[key] = Math.max(merged[key] || 0, src[key] || 0);
    }
  }
  return merged;
}

function saveUsage(data) {
  const payload = { ...data, _date: getToday() };
  const json = JSON.stringify(payload);

  localStorage.setItem(STORAGE_KEY, json);
  localStorage.setItem(BACKUP_KEY, json);

  try {
    document.cookie = `${COOKIE_KEY}=${encodeURIComponent(json)}; path=/; max-age=86400; SameSite=Strict`;
  } catch {}

  try {
    sessionStorage.setItem(STORAGE_KEY, json);
  } catch {}
}

export function canUseGuest(tool) {
  const limit = LIMITS[tool];
  if (!limit) return false;
  const usage = getUsage();
  return (usage[tool] || 0) < limit;
}

export function recordGuestUse(tool) {
  const usage = getUsage();
  usage[tool] = (usage[tool] || 0) + 1;
  saveUsage(usage);
}

export function guestUsageLeft(tool) {
  const limit = LIMITS[tool] || 0;
  const usage = getUsage();
  return Math.max(0, limit - (usage[tool] || 0));
}

export function getGuestLimit(tool) {
  return LIMITS[tool] || 0;
}
