import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import { lazy, Suspense } from 'react'
export const App = lazy(() => import('./App.tsx'))

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY && /^https?:\/\/[^/\s]+/.test(import.meta.env.VITE_SUPABASE_URL ?? '')
      ? <Suspense fallback={<main role="status">Opening the store…</main>}><App /></Suspense>
      : <main className="empty-state"><h1>Store setup incomplete</h1><p>Configure the Supabase URL and publishable key, then restart the store.</p></main>}
  </StrictMode>,
)