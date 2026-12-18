import { CircleCheck, CircleAlert, X } from 'lucide-react'
import { NavLink } from 'react-router-dom'
import { useEffect, useState } from 'react'
export default function Toast() {
  const [toast, setToast] = useState<{ message: string; error: boolean }>()
  useEffect(() => {
    let timeout: number
    function show(event: Event) {
      setToast((event as CustomEvent).detail)
      window.clearTimeout(timeout)
      timeout = window.setTimeout(() => setToast(undefined), 3200)
    }
    window.addEventListener('alt-toast', show)
    return () => {
      window.clearTimeout(timeout)
      window.removeEventListener('alt-toast', show)
    }
  }, [])
  return (
    toast && (
      <div className="store-toast" role={toast.error ? 'alert' : 'status'}>
        {toast.error ? <CircleAlert aria-hidden="true" /> : <CircleCheck aria-hidden="true" />}
        <span>{toast.message}</span>
        {!toast.error && (
          <NavLink to="/cart" onClick={() => setToast(undefined)}>
            View cart
          </NavLink>
        )}
        <button onClick={() => setToast(undefined)} aria-label="Dismiss">
          <X />
        </button>
      </div>
    )
  )
}
