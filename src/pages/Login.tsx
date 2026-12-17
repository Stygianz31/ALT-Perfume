import Skeleton from '../components/Skeleton'
import { useAuth } from '../hooks/useAuth'
import { useState } from 'react'
import { NavLink, Navigate, useLocation } from 'react-router-dom'
import { Eye, EyeOff } from 'lucide-react'
import { BackButton } from '../components/BackButton'
import Logo from '../components/Logo'

export default function LoginPage() {
  const { user, authLoading, authError, login, register, retrySession } = useAuth()
  const location = useLocation()
  const [mode, setMode] = useState<'login' | 'register'>(() =>
    location.state?.mode === 'register' ? 'register' : 'login',
  )
  const [showPassword, setShowPassword] = useState(false)
  const [form, setForm] = useState({ name: '', email: '', password: '' })
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [authenticatedDestination, setAuthenticatedDestination] = useState<string | null>(() =>
    user ? '/account' : null,
  )

  if (authLoading) {
    return (
      <main>
        <Skeleton />
      </main>
    )
  }

  if (authError) {
    return (
      <main className="auth-page">
        <div className="auth-card">
          <p className="form-error" role="alert">
            {authError}
          </p>
          <button className="primary-button full" type="button" onClick={retrySession}>
            Retry
          </button>
        </div>
      </main>
    )
  }

  if (user) return <Navigate to={authenticatedDestination ?? '/account'} replace />

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    setError('')
    setNotice('')
    if (!form.email || !form.password || (mode === 'register' && !form.name.trim())) {
      setError('Please complete all required fields.')
      return
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
      setError('Enter a valid email address.')
      return
    }
    if (form.password.length < 6) {
      setError('Password must be at least 6 characters.')
      return
    }
    const requestedReturnPath = location.state?.from
    const returnPath =
      typeof requestedReturnPath === 'string' &&
      requestedReturnPath.startsWith('/') &&
      !requestedReturnPath.startsWith('//')
        ? requestedReturnPath
        : null
    setAuthenticatedDestination(returnPath ?? (mode === 'register' ? '/quiz' : '/'))
    setIsSubmitting(true)
    try {
      if (mode === 'register') {
        const result = await register(form.name, form.email, form.password)
        if (result.requiresEmailConfirmation) {
          setAuthenticatedDestination(null)
          setNotice('If this email can be registered, check your inbox to confirm your account.')
          return
        }
        setAuthenticatedDestination(returnPath ?? '/quiz')
      } else {
        await login(form.email, form.password)
        setAuthenticatedDestination(returnPath ?? '/')
      }
    } catch (authError) {
      setAuthenticatedDestination(null)
      setError(
        authError instanceof Error ? authError.message : 'Unable to authenticate. Please try again.',
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <main className="auth-page">
      <BackButton />
      <div className="auth-card">
        <Logo />
        <div className="auth-tabs">
          <button
            type="button"
            disabled={isSubmitting}
            className={mode === 'login' ? 'active' : ''}
            onClick={() => {
              setMode('login')
              setError('')
              setNotice('')
            }}
          >
            Log In
          </button>
          <button
            type="button"
            disabled={isSubmitting}
            className={mode === 'register' ? 'active' : ''}
            onClick={() => {
              setMode('register')
              setError('')
              setNotice('')
            }}
          >
            Create Account
          </button>
        </div>
        <h1>{mode === 'login' ? 'Welcome back' : 'Create an account'}</h1>
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        {notice && (
          <p className="saved-message" role="status">
            {notice}
          </p>
        )}
        <form onSubmit={handleSubmit}>
          {mode === 'register' && (
            <label>
              Full Name
              <input
                required
                autoComplete="name"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Your name"
              />
            </label>
          )}
          <label>
            Email Address
            <input
              required
              autoComplete="email"
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="you@example.com"
            />
          </label>
          <label>
            Password
            <div className="password-field">
              <input
                required
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                minLength={6}
                type={showPassword ? 'text' : 'password'}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder="Minimum 6 characters"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff /> : <Eye />}
              </button>
            </div>
          </label>
          <button
            className="primary-button full"
            type="submit"
            disabled={isSubmitting}
            aria-busy={isSubmitting}
          >
            {isSubmitting ? 'Please wait...' : mode === 'login' ? 'Log In' : 'Create Account'}
          </button>
        </form>
        {mode === 'login' && (
          <NavLink className="back-button" to="/forgot-password">
            Forgot password?
          </NavLink>
        )}
        <p className="auth-disclaimer">For your security, choose a unique password for this account.</p>
      </div>
    </main>
  )
}
