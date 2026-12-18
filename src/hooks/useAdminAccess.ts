import { useEffect, useState } from 'react'
import { supabase } from '../utils/supabase'

type Access = 'checking' | 'denied' | 'granted' | 'failed'
export function useAdminAccess(id?: string) {
  const [result, setResult] = useState<{ id: string; access: Access }>()
  useEffect(() => {
    if (!id) return
    let active = true
    let request = 0
    async function verify() {
      const n = ++request
      try {
        const { data, error } = await supabase
          .from('user_roles')
          .select('role')
          .eq('user_id', id!)
          .maybeSingle()
        if (error) throw error
        if (active && request === n)
          setResult({ id: id!, access: data?.role === 'admin' ? 'granted' : 'denied' })
      } catch {
        if (active && request === n) setResult({ id: id!, access: 'failed' })
      }
    }
    void verify()
    const recheck = () => {
      if (!document.hidden) void verify()
    }
    const interval = window.setInterval(recheck, 60000)
    window.addEventListener('online', recheck)
    document.addEventListener('visibilitychange', recheck)
    window.addEventListener('focus', verify)
    return () => {
      active = false
      window.clearInterval(interval)
      window.removeEventListener('online', recheck)
      document.removeEventListener('visibilitychange', recheck)
      window.removeEventListener('focus', verify)
    }
  }, [id])
  return !id ? 'denied' : result?.id === id ? result.access : 'checking'
}
