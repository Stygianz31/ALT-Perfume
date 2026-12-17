import { ProductsContext } from '../hooks/useProducts'
import { allRows } from '../utils/paginate'

import { useEffect, useRef, useCallback, useState, type ReactNode } from 'react'
import { supabase } from '../utils/supabase'
import type { Product } from '../data/products'

export type ProductsContextType = {
  products: Product[]
  loading: boolean
  error: string | null
  refresh: () => Promise<Product[] | null>
}

export function ProductsProvider({ children }: { children: ReactNode }) {
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const serial = useRef({ value: 0 })
  const refresh = useCallback(async () => {
    const n = ++serial.current.value
    try {
      const rows = await allRows((from, to) =>
        supabase
          .from('products')
          .select('id, name, description, price, category, notes, tone, image, stock_quantity')
          .eq('is_active', true)
          .order('name')
          .order('id')
          .range(from, to),
      )
      if (n !== serial.current.value) return null
      const next = rows.map((row) => {
        const price = Number(row.price)
        const stock = Number(row.stock_quantity ?? 0)
        if (
          !row.id ||
          !row.name ||
          !Number.isFinite(price) ||
          price < 0 ||
          row.price == null ||
          !Number.isSafeInteger(stock) ||
          stock < 0
        )
          throw Error('Invalid product')
        return {
          ...row,
          description: row.description ?? '',
          category: row.category ?? '',
          notes: Array.isArray(row.notes)
            ? [...new Set<string>(row.notes.filter((v: unknown) => typeof v === 'string'))]
            : [],
          image: row.image ?? undefined,
          price,
          stock_quantity: stock,
        } as Product
      })
      setProducts(next)
      setError(null)
      return next
    } catch {
      if (n === serial.current.value) setError('Unable to verify the latest fragrances and stock.')
      return null
    } finally {
      if (n === serial.current.value) setLoading(false)
    }
  }, [])
  useEffect(() => {
    let offline = false
    const reload = () => {
      if (!document.hidden) void refresh()
    }
    const counter = serial.current
    const initial = window.setTimeout(() => void refresh(), 0)
    const channel = supabase
      .channel('products-stock-changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'products' }, reload)
      .subscribe((status) => {
        if (status === 'SUBSCRIBED' && offline) reload()
        offline = status !== 'SUBSCRIBED'
      })
    const timer = window.setInterval(() => {
      if (offline) reload()
    }, 60000)
    window.addEventListener('online', reload)
    document.addEventListener('visibilitychange', reload)
    return () => {
      counter.value++
      window.clearTimeout(initial)
      window.clearInterval(timer)
      window.removeEventListener('online', reload)
      document.removeEventListener('visibilitychange', reload)
      void supabase.removeChannel(channel)
    }
  }, [refresh])

  return (
    <ProductsContext.Provider value={{ products, loading, error, refresh }}>
      {children}
    </ProductsContext.Provider>
  )
}
