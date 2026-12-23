// Browser storage with an in-memory fallback for when the browser blocks it.
// Only the other services import this file, for preferences.

/** "local" lasts until cleared; "session" ends when the tab is closed. */
type StorageArea = "local" | "session";

const inMemoryValues = new Map<string, string>();

const getStorage = (area: StorageArea) =>
  area === "local" ? localStorage : sessionStorage;
const getInMemoryKey = (key: string, area: StorageArea) => `${area}:${key}`;

export function readStoredValue<Value>(
  key: string,
  area: StorageArea = "local",
): Value | null {
  let serializedValue: string | null = null;
  try {
    serializedValue = getStorage(area).getItem(key);
  } catch {
    // Storage is blocked: rely on the in-memory copy.
  }
  serializedValue ??= inMemoryValues.get(getInMemoryKey(key, area)) ?? null;
  if (serializedValue === null) return null;
  try {
    return JSON.parse(serializedValue) as Value;
  } catch {
    return null;
  }
}

export function writeStoredValue(
  key: string,
  value: unknown,
  area: StorageArea = "local",
) {
  const serializedValue = JSON.stringify(value);
  inMemoryValues.set(getInMemoryKey(key, area), serializedValue);
  try {
    getStorage(area).setItem(key, serializedValue);
  } catch {
    // Storage is blocked: the in-memory copy is enough for this visit.
  }
}
