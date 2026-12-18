import type { SupabaseClient } from '@supabase/supabase-js'

type ProductVersion = {
  id: string
  stock_quantity: number | null
  updated_at: string
}

// The database assigns a new timestamp on every update, including stock-only saves.
export async function updateProduct(
  client: SupabaseClient,
  original: ProductVersion,
  changes: { stock_quantity: number } & Record<string, unknown>,
) {
  const query = client
    .from('products')
    .update(changes)
    .eq('id', original.id)
    .eq('updated_at', original.updated_at)

  if (original.stock_quantity === null) query.is('stock_quantity', null)
  else query.eq('stock_quantity', original.stock_quantity)

  const { data, error } = await query.select('id, stock_quantity, updated_at').maybeSingle<ProductVersion>()
  if (error) throw new Error('Could not save this product. Refresh and try again.')
  if (!data) throw new Error('Product changed or access denied. Refresh before saving.')
  return data
}
