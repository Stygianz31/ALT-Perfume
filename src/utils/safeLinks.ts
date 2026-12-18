const signInDestinations = new Set(['/account', '/admin', '/cart', '/history'])

export function signInDestination(value: unknown) {
  return typeof value === 'string' && signInDestinations.has(value) ? value : null
}

// Product images can be local paths or HTTPS links. Profile images come from user metadata.
export function safeImageUrl(value: unknown): string | undefined {
  if (typeof value !== 'string' || !value || value.includes('\\')) return
  for (const character of value) {
    if (character.charCodeAt(0) < 32 || character.charCodeAt(0) === 127) return
  }
  if (value.startsWith('/') && !value.startsWith('//')) return value
  if (!/^https:\/\/[^/\s]/i.test(value)) return
  try {
    const parsed = new URL(value)
    if (!parsed.username && !parsed.password) return parsed.href
  } catch {
    return
  }
}
