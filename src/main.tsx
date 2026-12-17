import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import ErrorBoundary from './components/ErrorBoundary'
import App from './App'
import { initializeSupabase } from './utils/supabase'

const configured = initializeSupabase()
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      {configured ? (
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
