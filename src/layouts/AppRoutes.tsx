import { usePageMotion } from '../hooks/usePageMotion'
import { NavLink, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { BackButton, InternalNavigationProvider } from '../components/BackButton'
import Skeleton from '../components/Skeleton'
import { lazy, Suspense, useEffect } from 'react'
import Navbar from '../components/Navbar'
import Home from '../pages/Home'
const LoginPage = lazy(() => import('../pages/Login'))
const ScentQuiz = lazy(() => import('../pages/ScentQuiz'))
const Shop = lazy(() => import('../pages/Shop'))
const ProductPage = lazy(() => import('../pages/ProductPage'))
const CartPage = lazy(() => import('../pages/Cart'))
const PurchaseHistory = lazy(() => import('../pages/PurchaseHistory'))
const About = lazy(() => import('../pages/About'))
const Account = lazy(() => import('../pages/Account'))
import Footer from '../components/Footer'
import ProfileErrorNotice from '../components/ProfileErrorNotice'
const PasswordRecovery = lazy(() => import('../pages/PasswordRecovery'))
const AdminDashboard = lazy(() => import('../admin/AdminDashboard'))

export default function AppRoutes() {
  usePageMotion()
  const location = useLocation()
  useEffect(() => {
    const titles: Record<string, string> = {
      shop: 'Shop',
      account: 'My account',
      admin: 'Dashboard',
      login: 'Sign in',
      product: 'Fragrance',
      history: 'Purchase history',
      quiz: 'Scent quiz',
      cart: 'Shopping cart',
      about: 'About',
      'forgot-password': 'Account recovery',
      'reset-password': 'Reset password',
    }
    document.title =
      (titles[location.pathname.split('/')[1]] ?? 'Find your signature scent') + ' | ALT Perfume'
  }, [location.pathname])

  if (location.pathname === '/admin' || location.pathname === '/admin/') {
    return (
      <div key={location.pathname} className="route">
        <span className="route-progress" aria-hidden="true" />
        <Suspense fallback={<Skeleton />}>
          <Routes>
            <Route path="/admin" element={<AdminDashboard />} />
            <Route path="*" element={<Navigate to="/admin" replace />} />
          </Routes>
        </Suspense>
      </div>
    )
  }

  return (
    <InternalNavigationProvider>
      <Navbar key={'nav-' + location.pathname} />
      <ProfileErrorNotice />
      <div key={location.pathname} className="route">
        <span className="route-progress" aria-hidden="true" />
        <Suspense fallback={<Skeleton />}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/forgot-password" element={<PasswordRecovery key="request" />} />
            <Route path="/reset-password" element={<PasswordRecovery key="reset" reset />} />
            <Route path="/login" element={<LoginPage key={location.key} />} />
            <Route path="/shop" element={<Shop />} />
            <Route path="/product/:id" element={<ProductPage />} />
            <Route path="/quiz" element={<ScentQuiz />} />
            <Route path="/cart" element={<CartPage />} />
            <Route path="/history" element={<PurchaseHistory />} />
            <Route path="/about" element={<About />} />
            <Route path="/account" element={<Account />} />
            <Route
              path="*"
              element={
                <main className="empty-state not-found">
                  <BackButton />
                  <h1>Page not found</h1>
                  <p>The page you requested could not be found.</p>
                  <NavLink className="primary-button" to="/">
                    Return Home
                  </NavLink>
                </main>
              }
            />
          </Routes>
        </Suspense>
      </div>
      <Footer />
    </InternalNavigationProvider>
  )
}
