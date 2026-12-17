import { notify } from '../utils/notify'
import { CartContext } from '../hooks/useCart'

import {

  useEffect, useMemo,
  useState,
  type ReactNode,
} from 'react'
import type { Product } from '../data/products'
import { useProducts } from '../hooks/useProducts'
import { isRecord, readStored, writeStored } from '../utils/storage'

export type CartItem = Product & { quantity: number }

export type CartContextType = {
  items: CartItem[]
  count: number
  add: (product: Product) => void
  remove: (id: string) => void
  updateQuantity: (id: string, quantity: number) => void
  clear: () => void
  subtotal: number
}


function isCartItem(value: unknown): value is CartItem {
  return isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.name === 'string' &&
    typeof value.description === 'string' &&
    typeof value.price === 'number' &&
    Number.isFinite(value.price) &&
    value.price >= 0 &&
    typeof value.category === 'string' &&
    Array.isArray(value.notes) &&
    value.notes.every((note) => typeof note === 'string') &&
    ['rose', 'amber', 'sage', 'lilac', 'sand', 'blush'].includes(String(value.tone)) &&
    (value.stock_quantity === undefined ||
      value.stock_quantity === null ||
      (typeof value.stock_quantity === 'number' &&
        Number.isSafeInteger(value.stock_quantity) &&
        value.stock_quantity >= 0)) &&
    typeof value.quantity === 'number' &&
    Number.isSafeInteger(value.quantity) &&
    value.quantity > 0
}

function isCart(value: unknown): value is CartItem[] {
  return Array.isArray(value) && value.every(isCartItem) && new Set(value.map(item => item.id)).size === value.length
}

export function CartProvider({ children }: { children: ReactNode }) {
  const { products, loading: productsLoading } = useProducts()

  const [stored, setItems] = useState<CartItem[]>(() =>
    readStored<CartItem[]>('alt-cart', [], isCart)
  )

  const items = useMemo(() => stored.map(item => {
    if (productsLoading) return item
    const latest = products.find(product => product.id === item.id)
    return latest ? { ...latest, quantity: item.quantity } : { ...item, stock_quantity: 0 }
  }), [stored, products, productsLoading])

  useEffect(() => {
    writeStored('alt-cart', items)
  }, [items])

  const add = (product: Product) => {
    const latestProduct = products.find(
      (item) => item.id === product.id
    )
    if (!latestProduct) return notify('This fragrance is no longer available.',true)

    const availableStock = latestProduct.stock_quantity ?? 0

    if (!Number.isFinite(latestProduct.price) ||
        latestProduct.price < 0 ||
        availableStock <= 0) {
      return notify('This fragrance is unavailable.',true)
    }

    if ((items.find(item => item.id === product.id)?.quantity ?? 0) >= availableStock) {
      notify('You already have all available units in your cart.',true)
      return
    }
    notify(product.name + ' added to your cart')
    setItems((current) => {
      const existing = current.find((item) => item.id === product.id)

      if (existing && existing.quantity >= availableStock) {
        return current
      }

      return existing
        ? current.map((item) =>
            item.id === product.id
              ? {
                  ...item,
                  ...latestProduct,
                  quantity: item.quantity + 1,
                }
              : item
          )
        : [...current, { ...latestProduct, quantity: 1 }]
    })
  }

  const remove = (id: string) => {
    setItems((current) =>
      current.filter((item) => item.id !== id)
    )
  }

  const updateQuantity = (id: string, quantity: number) => {
    if (!Number.isSafeInteger(quantity) || quantity < 0) {
      console.error(`Cannot set cart quantity for "${id}" to an invalid value.`)
      return
    }

    if (quantity === 0) {
      remove(id)
      return
    }

    const latestProduct = products.find(
      (product) => product.id === id
    )
    const availableStock = latestProduct?.stock_quantity ?? 0

    if (availableStock <= 0) return

    const safeQuantity = Math.min(quantity, availableStock)

    setItems((current) =>
      current.map((item) =>
        item.id === id
          ? {
              ...item,
              ...(latestProduct ?? {}),
              quantity: safeQuantity,
            }
          : item
      )
    )
  }

  const clear = () => setItems([])

  const count = items.reduce(
    (sum, item) => sum + item.quantity,
    0
  )

  const subtotal = items.reduce(
    (sum, item) => sum + Math.round(item.price * 100) * item.quantity,
    0
  ) / 100

  return (
    <CartContext.Provider
      value={{ items, count, add, remove, updateQuantity, clear, subtotal }}
    >
      {children}
    </CartContext.Provider>
  )
}

