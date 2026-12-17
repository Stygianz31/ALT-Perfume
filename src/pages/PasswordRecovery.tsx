import { useState } from 'react'
import { NavLink } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { supabase } from '../utils/supabase'

export default function PasswordRecovery({ reset = false }: { reset?: boolean }) {
  const { user, authLoading } = useAuth()
  const [value, setValue] = useState('')
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(false)
  const [error, setError] = useState('')
  const expired = reset && !user && !authLoading
  async function submit(event: React.FormEvent) {
    event.preventDefault()
    if (busy) return
    setBusy(true)
    setError('')
    try {
      const result = reset
        ? await supabase.auth.updateUser({ password: value })
        : await supabase.auth.resetPasswordForEmail(value.trim(), {
            redirectTo: window.location.origin + '/reset-password',
          })
      if (result.error) throw result.error
      setDone(true)
      setValue('')
    } catch {
      setError(
        reset
          ? 'Use a new password or request another recovery link.'
          : 'Unable to send a recovery email. Please try again.',
      )
    } finally {
      setBusy(false)
    }
  }
  return (
    <main className="auth-page">
      <section className="auth-card">
        <h1>{reset ? 'Set a new password' : 'Forgot your password?'}</h1>
        {done ? (
          <p role="status">
            {reset
              ? 'Your password has been updated.'
              : 'If your email is registered, check your inbox for a recovery link.'}
          </p>
        ) : expired ? (
          <p role="alert">
            This link is invalid or expired.{' '}
            <NavLink to="/forgot-password">Request another link</NavLink>
          </p>
        ) : (
          <form onSubmit={submit}>
            <label>
              {reset ? 'New password (at least 6 characters)' : 'Email address'}
              <input
                type={reset ? 'password' : 'email'}
                autoComplete={reset ? 'new-password' : 'email'}
                minLength={reset ? 6 : undefined}
                value={value}
                onChange={(e) => setValue(e.target.value)}
                required
              />
            </label>
            {error && (
              <p role="alert" className="form-error">
                {error}
              </p>
            )}
            <button className="primary-button" disabled={busy || authLoading}>
              {busy ? 'Please wait…' : reset ? 'Save password' : 'Send recovery link'}
            </button>
          </form>
        )}
        <NavLink className="back-button" to={user ? '/account' : '/login'}>
          {user ? 'My account' : 'Back to login'}
        </NavLink>
      </section>
    </main>
  )
}
