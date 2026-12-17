import ErrorBoundary from './components/ErrorBoundary'
import Skeleton from './components/Skeleton'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import { lazy, Suspense } from 'react'
export const App = lazy(() => import('./App.tsx'))

createRoot(document.getElementById('root')!).render(
  <StrictMode><ErrorBoundary>
    {import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY && /^https?:\/\/[^/\s]+/.test(import.meta.env.VITE_SUPABASE_URL ?? '')
      ? <Suspense fallback={<Skeleton />}><App /></Suspense>
      : <main className="empty-state"><h1>Store setup incomplete</h1><p>Configure the Supabase URL and publishable key, then restart the store.</p></main>}
  </ErrorBoundary></StrictMode>,
)