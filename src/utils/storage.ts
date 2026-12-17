export function readStored<T>(
  key: string,
  fallback: T,
  isValid: (value: unknown) => value is T,
): T {
  try {
    const stored = localStorage.getItem(key)
    if (stored === null) return fallback

    const parsed: unknown = JSON.parse(stored)
    if (isValid(parsed)) return parsed

    console.error(`Stored data for "${key}" has an invalid shape.`)
  } catch (error) {
    console.error(`Unable to read stored data for "${key}".`, error)
  }
  return fallback
}

export function writeStored(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch (error) {
    console.error(`Unable to save data for "${key}".`, error)
  }
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}
