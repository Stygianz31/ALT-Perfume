// This runs in Vite before any app code reaches the browser.
export function browserPolicy(env: Record<string, unknown>) {
  const key = env.VITE_SUPABASE_PUBLISHABLE_KEY
  const url = env.VITE_SUPABASE_URL
  if (key && (typeof key !== 'string' || !/^sb_publishable_[a-zA-Z0-9_-]+$/.test(key))) {
    throw new Error('Use the Supabase publishable key in VITE_SUPABASE_PUBLISHABLE_KEY.')
  }
  const connections = ["'self'"]
  if (url) {
    const endpoint = typeof url === 'string' && URL.canParse(url) ? new URL(url) : null
    const local = endpoint && ['localhost', '127.0.0.1', '[::1]'].includes(endpoint.hostname)
    if (
      !endpoint ||
      endpoint.username ||
      endpoint.password ||
      endpoint.pathname !== '/' ||
      endpoint.hash ||
      endpoint.search ||
      (endpoint.protocol !== 'https:' && !(local && endpoint.protocol === 'http:'))
    ) {
      throw new Error('Use a Supabase project URL with HTTPS or a local development origin.')
    }
    connections.push(endpoint.origin, endpoint.origin.replace(/^http/, 'ws'))
  }
  return [
    "default-src 'self'",
    "base-uri 'none'",
    "object-src 'none'",
    "form-action 'self'",
    "frame-src 'none'",
    "script-src 'self'",
    "style-src 'self'",
    "img-src 'self' data: https:",
    'connect-src ' + connections.join(' '),
  ].join('; ')
}
