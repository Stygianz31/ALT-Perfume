import test from 'node:test'
import assert from 'node:assert/strict'
import { browserPolicy } from '../scripts/browserConfig.ts'
import { safeImageUrl, signInDestination } from '../src/utils/safeLinks.ts'

test('login accepts only the return paths used by protected routes', () => {
  for (const path of ['/account', '/admin', '/cart', '/history']) {
    assert.equal(signInDestination(path), path)
  }
  for (const path of ['//example.org', '/\\example.org', '/login', '/admin?to=other', {}, null]) {
    assert.equal(signInDestination(path), null)
  }
})

test('image links require a site path or an HTTPS URL without credentials', () => {
  assert.equal(safeImageUrl('/images/products/1M.jpg'), '/images/products/1M.jpg')
  assert.equal(safeImageUrl('https://example.org/a.jpg'), 'https://example.org/a.jpg')
  for (const source of [
    '//example.org',
    '/\\example.org',
    'http://example.org',
    'https://user@example.org',
    'data:,x',
    'https://',
    '/\n/example.org',
    42,
  ]) {
    assert.equal(safeImageUrl(source), undefined)
  }
})

test('browser builds reject non-publishable keys and unsafe project URLs', () => {
  for (const key of ['private', 'sb_secret_test', 'opaque.token.value']) {
    assert.throws(() => browserPolicy({ VITE_SUPABASE_PUBLISHABLE_KEY: key }), /publishable key/)
  }
  for (const url of [
    'http://example.org',
    'https://user@example.org',
    'https://example.org/path',
    'invalid',
  ]) {
    assert.throws(() => browserPolicy({ VITE_SUPABASE_URL: url }))
  }
})

test('production connections include only the site and the configured API and Realtime origins', () => {
  const policy = browserPolicy({ VITE_SUPABASE_URL: 'https://store.example.org/' })
  assert.ok(policy.endsWith("connect-src 'self' https://store.example.org wss://store.example.org"))
  assert.ok(browserPolicy({}).endsWith("connect-src 'self'"))
  assert.ok(
    browserPolicy({ VITE_SUPABASE_URL: 'http://127.0.0.1:54321' }).includes('ws://127.0.0.1:54321'),
  )
})
