import { BrowserRouter, NavLink, useLocation } from 'react-router-dom'
import { AuthContext } from './hooks/useAuth'
import { CartContext } from './hooks/useCart'
import { ProductsContext } from './hooks/useProducts'
import { products } from './data/products'
import AppRoutes from './layouts/AppRoutes'

// Local catalog only. Never create an Auth session, access live carts or send orders.
function unavailable(): never {
  throw new Error('This action requires a connected store.')
}
const guest = {
  user: null,
  authLoading: false,
  authError: null,
  profileError: null,
  login: unavailable,
  register: unavailable,
  updateProfile: unavailable,
  updateEmail: unavailable,
  logout: unavailable,
  retrySession: unavailable,
  retryProfile: unavailable,
}
const emptyCart = {
  items: [],
  count: 0,
  subtotal: 0,
  add: unavailable,
  remove: unavailable,
  updateQuantity: unavailable,
  clear: unavailable,
}
const catalog = {
  products: products.map((product) => ({ ...product, stock_quantity: 0 })),
  loading: false,
  error: null,
  refresh: async () => null,
}

function PreviewRoutes() {
  const { pathname } = useLocation()
  if (/^\/(?:shop|about|quiz|product\/[a-z0-9-]+)?$/.test(pathname)) return <AppRoutes />
  return (
    <main className="empty-state">
      <h1>Catalog preview</h1>
      <p>Accounts and orders are available only in the connected store.</p>
      <NavLink className="primary-button" to="/shop">
        Return to the shop
      </NavLink>
    </main>
  )
}

export default function CatalogPreview() {
  return (
    <AuthContext.Provider value={guest}>
      <ProductsContext.Provider value={catalog}>
        <CartContext.Provider value={emptyCart}>
          <BrowserRouter>
            <p className="bg-[#41282a] text-white text-center text-xs py-2 px-3">
              Catalog preview · Sign-in and orders are off
            </p>
            <PreviewRoutes />
          </BrowserRouter>
        </CartContext.Provider>
      </ProductsContext.Provider>
    </AuthContext.Provider>
  )
}
