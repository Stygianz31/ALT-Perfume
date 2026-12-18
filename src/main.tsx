import { lazy, StrictMode, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import ErrorBoundary from './components/ErrorBoundary'
import App from './App'
import { initializeSupabase } from './utils/supabase'

const CatalogPreview =
  import.meta.env.DEV && import.meta.env.MODE === 'catalog'
    ? lazy(() => import('./CatalogPreview'))
    : null
const configured = !CatalogPreview && initializeSupabase()
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      {CatalogPreview ? (
        <Suspense fallback={<p role="status">Loading catalog…</p>}>
          <CatalogPreview />
        </Suspense>
      ) : configured ? (
        <App />
      ) : (
        <main className="empty-state">
          <h1>Store setup incomplete</h1>
          <p>Configure the Supabase URL and publishable key, then restart the store.</p>
        </main>
      )}
    </ErrorBoundary>
  </StrictMode>,
)
