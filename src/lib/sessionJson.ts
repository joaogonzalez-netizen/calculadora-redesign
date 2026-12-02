// Leitura/escrita JSON em sessionStorage, no mesmo molde de readJson/writeJson (storage.ts).
export function readSession<T>(key: string, fallback: T): T {
  try {
    const raw = sessionStorage.getItem(key);
    return raw === null ? fallback : (JSON.parse(raw) ?? fallback);
  } catch {
    return fallback;
  }
}
export function writeSession<T>(key: string, value: T): void {
  sessionStorage.setItem(key, JSON.stringify(value));
}
export function removeSession(key: string): void {
  sessionStorage.removeItem(key);
}
