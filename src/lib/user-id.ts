const USER_ID_MAP_KEY = 'loopclaim_user_ids';

function readUserIdMap(): Record<string, string> {
  if (typeof window === 'undefined') return {};

  try {
    const raw = localStorage.getItem(USER_ID_MAP_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, string>;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeUserIdMap(map: Record<string, string>): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(USER_ID_MAP_KEY, JSON.stringify(map));
}

function generateId(): string {
  return (
    crypto.randomUUID?.() ??
    Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15)
  );
}

/** Same username always gets the same id on this device (survives logout). */
export function getStableUserId(username: string): string {
  const normalized = username.trim().toLowerCase();
  const map = readUserIdMap();

  if (map[normalized]) {
    return map[normalized];
  }

  const id = generateId();
  map[normalized] = id;
  writeUserIdMap(map);
  return id;
}

export function rememberUserId(username: string, userId: string): void {
  const normalized = username.trim().toLowerCase();
  const map = readUserIdMap();
  map[normalized] = userId;
  writeUserIdMap(map);
}

export function lookupUserId(username: string): string | null {
  const normalized = username.trim().toLowerCase();
  return readUserIdMap()[normalized] ?? null;
}
