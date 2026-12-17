import { createContext, useContext, useEffect, useRef, type ReactNode } from 'react'
import { ArrowLeft } from 'lucide-react'
import { useLocation, useNavigate, useNavigationType } from 'react-router-dom'

type RouteEntry = { key: string; path: string }
type NavigationHistory = {
  entries: RouteEntry[]
  index: number
}

const InternalNavigationContext = createContext<{
  goBack: (fallbackTo: string) => void
} | null>(null)

export function InternalNavigationProvider({ children }: { children: ReactNode }) {
  const location = useLocation()
  const navigate = useNavigate()
  const navigationType = useNavigationType()
  const historyRef = useRef<NavigationHistory>({ entries: [], index: -1 })

  useEffect(() => {
    const history = historyRef.current
    const entry = {
      key: location.key,
      path: `${location.pathname}${location.search}${location.hash}`,
    }

    if (navigationType === 'POP') {
      const knownIndex = history.entries.findIndex((item) => item.key === entry.key)
      if (knownIndex >= 0) {
        history.entries[knownIndex] = entry
        history.index = knownIndex
      } else {
        history.entries = [entry]
        history.index = 0
      }
    } else if (navigationType === 'REPLACE') {
      if (history.index < 0) {
        history.entries = [entry]
        history.index = 0
      } else {
        history.entries[history.index] = entry
      }
    } else {
      history.entries = history.entries.slice(0, history.index + 1)
      history.entries.push(entry)
      history.index = history.entries.length - 1
    }
  }, [location.hash, location.key, location.pathname, location.search, navigationType])

  const goBack = (fallbackTo: string) => {
    if (historyRef.current.index > 0) {
      navigate(-1)
      return
    }
    const safeFallback = fallbackTo.startsWith('/') && !fallbackTo.startsWith('//')
      ? fallbackTo
      : '/'
    navigate(safeFallback, { replace: true })
  }

  return <InternalNavigationContext.Provider value={{ goBack }}>{children}</InternalNavigationContext.Provider>
}

export function BackButton({
  fallbackTo = '/',
  className = '',
  label = 'Back',
  disabled = false,
  onBack,
}: {
  fallbackTo?: string
  className?: string
  label?: string
  disabled?: boolean
  onBack?: () => void
}) {
  const navigation = useContext(InternalNavigationContext)
  if (!navigation) throw new Error('BackButton must be used within InternalNavigationProvider')

  return <button
    className={`back-button page-back-button${className ? ` ${className}` : ''}`}
    type="button"
    disabled={disabled}
    onClick={() => onBack ? onBack() : navigation.goBack(fallbackTo)}
  >
    <ArrowLeft aria-hidden="true" />
    <span>{label}</span>
  </button>
}
