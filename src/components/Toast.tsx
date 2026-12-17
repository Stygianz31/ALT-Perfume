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
        {toast.message}
        <button onClick={() => setToast(undefined)} aria-label="Dismiss">
          ×
        </button>
      </div>
    )
  )
}
