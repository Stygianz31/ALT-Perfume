import test from 'node:test'
import assert from 'node:assert/strict'
import { createClient } from '@supabase/supabase-js'
import { updateProduct } from '../src/admin/updateProduct.ts'

const original = { id: 'test', stock_quantity: 0, updated_at: '2026-12-01T00:00:00.000001+00:00' }

// Exercise the real Supabase query builder without making network requests.
function catalog() {
  let row = { ...original }
  const client = createClient('http://localhost:54321', 'test', {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      async fetch(url, options) {
        const { searchParams } = new URL(url)
        const matches = Object.entries(row).every(([field, value]) =>
          searchParams.get(field) === 'eq.' + value,
        )
        if (!matches) return Response.json([])
        row = {
          id: row.id,
          stock_quantity: JSON.parse(options.body).stock_quantity,
          updated_at: '2026-12-01T00:00:00.000002+00:00',
        }
        const fields = searchParams.get('select').split(',')
        return Response.json([Object.fromEntries(fields.map((field) => [field, row[field]]))])
      },
    },
  })
  return client
}

test('a stock save returns the version needed to edit the same product without refreshing', async () => {
  const client = catalog()
  const saved = await updateProduct(client, original, { stock_quantity: 4 })
  assert.equal(saved.stock_quantity, 4)
  assert.equal(saved.updated_at, '2026-12-01T00:00:00.000002+00:00')
  const edited = await updateProduct(client, saved, { name: 'Updated', stock_quantity: 4 })
  assert.equal(edited.id, original.id)
})

test('a competing detail edit blocks stale stock writes even when the quantity is unchanged', async () => {
  const client = catalog()
  await updateProduct(client, original, { name: 'Updated', stock_quantity: 0 })
  await assert.rejects(updateProduct(client, original, { stock_quantity: 4 }), /Refresh before saving/)
})
