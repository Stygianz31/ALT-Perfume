import { createContext, useContext } from 'react'
import type { ProductsContextType } from '../context/ProductsContext'
export const ProductsContext = createContext<ProductsContextType | null>(null)
export function useProducts() {
  const context = useContext(ProductsContext)

  if (!context) {
    throw new Error('useProducts must be used within ProductsProvider')
  }

  return context
}
