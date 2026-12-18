import { safeImageUrl } from '../utils/safeLinks'
import { AuthContext } from '../hooks/useAuth'
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from '../utils/supabase'

export type User = {
  id: string
  name: string
  email: string
  avatarUrl?: string
}

export type RegistrationResult = {
  requiresEmailConfirmation: boolean
}

export type EmailUpdateResult = {
  confirmationPending: boolean
  requestedEmail: string
}

type CustomerProfile = {
  id: string
  full_name: string
}

export type AuthContextType = {
  user: User | null
  authLoading: boolean
  authError: string | null
  profileError: string | null
  login: (email: string, password: string) => Promise<void>
  register: (name: string, email: string, password: string) => Promise<RegistrationResult>
  updateProfile: (name: string, expectedUserId: string) => Promise<void>
  updateEmail: (email: string, expectedUserId: string) => Promise<EmailUpdateResult>
  logout: () => Promise<boolean>
  retrySession: () => void
  retryProfile: () => void
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const sessionRef = useRef<Session | null>(null)
  const [sessionLoading, setSessionLoading] = useState(true)
  const [sessionError, setSessionError] = useState<string | null>(null)
  const [profile, setProfile] = useState<CustomerProfile | null>(null)
  const [profileLoading, setProfileLoading] = useState(false)
  const [profileError, setProfileError] = useState<string | null>(null)
  const [sessionRetry, setSessionRetry] = useState(0)
  const [profileRetry, setProfileRetry] = useState(0)
  const profileRequestId = useRef(0)

  const applySession = useCallback((nextSession: Session | null) => {
    const previousUserId = sessionRef.current?.user.id ?? null
    const nextUserId = nextSession?.user.id ?? null

    sessionRef.current = nextSession
    setSession(nextSession)

    if (previousUserId !== nextUserId) {
      setProfile(null)
      setProfileError(null)
      setProfileLoading(Boolean(nextUserId))
    }
  }, [])

  useEffect(() => {
    let active = true
    let authEventVersion = 0

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!active) return
      authEventVersion += 1
      applySession(nextSession)
      setSessionError(null)
      setSessionLoading(false)
    })
    const versionAtRestoreStart = authEventVersion

    const restoreSession = async () => {
      try {
        const { data, error } = await supabase.auth.getSession()
        if (!active || authEventVersion !== versionAtRestoreStart) return
        if (error) throw error

        applySession(data.session)
        setSessionLoading(false)
      } catch (error) {
        if (!active || authEventVersion !== versionAtRestoreStart) return
        console.error('Unable to restore the Supabase session.', error)
        setSessionError('We could not restore your sign-in session. Please retry.')
        setSessionLoading(false)
      }
    }

    void restoreSession()

    return () => {
      active = false
      subscription.unsubscribe()
    }
  }, [applySession, sessionRetry])

  const sessionUserId = session?.user.id ?? null

  useEffect(() => {
    let active = true
    const requestId = ++profileRequestId.current

    if (sessionLoading) {
      return () => {
        active = false
      }
    }

    if (!sessionUserId)
      return () => {
        active = false
      }

    const loadProfile = async () => {
      try {
        const { data, error } = await supabase
          .from('profiles')
          .select('id, full_name')
          .eq('id', sessionUserId)
          .maybeSingle()

        if (
          !active ||
          requestId !== profileRequestId.current ||
          sessionRef.current?.user.id !== sessionUserId
        )
          return
        if (error) throw error
        if (!data) {
          setProfile(null)
          setProfileError('Your session is active, but your customer profile was not found.')
          return
        }

        if (
          !active ||
          requestId !== profileRequestId.current ||
          sessionRef.current?.user.id !== sessionUserId
        )
          return

        setProfile({ id: data.id, full_name: data.full_name })
      } catch (error) {
        if (
          !active ||
          requestId !== profileRequestId.current ||
          sessionRef.current?.user.id !== sessionUserId
        )
          return
        console.error('Unable to load the customer profile.', error)
        setProfile(null)
        setProfileError(
          'Your session is active, but your customer profile could not be loaded. Please retry.',
        )
      } finally {
        if (
          active &&
          requestId === profileRequestId.current &&
          sessionRef.current?.user.id === sessionUserId
        ) {
          setProfileLoading(false)
        }
      }
    }

    void loadProfile()

    return () => {
      active = false
    }
  }, [sessionLoading, sessionUserId, profileRetry])

  const authUser = session?.user ?? null
  const user = useMemo<User | null>(() => {
    if (!authUser) return null

    const metadataName = authUser.user_metadata?.full_name
    const metadataAvatar = authUser.user_metadata?.avatar_url ?? authUser.user_metadata?.picture

    return {
      id: authUser.id,
      name: profile?.full_name ?? (typeof metadataName === 'string' ? metadataName : ''),
      email: authUser.email ?? '',
      avatarUrl: safeImageUrl(metadataAvatar),
    }
  }, [authUser, profile])

  const login = async (email: string, password: string) => {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    })

    if (error) throw error
    if (!data.session) throw new Error('Sign-in did not return an active session.')

    applySession(data.session)
    setSessionError(null)
    setSessionLoading(false)
  }

  const register = async (
    name: string,
    email: string,
    password: string,
  ): Promise<RegistrationResult> => {
    const { data, error } = await supabase.auth.signUp({
      email: email.trim().toLowerCase(),
      password,
      options: {
        emailRedirectTo: window.location.origin,
        data: {
          full_name: name.trim(),
        },
      },
    })

    if (error) throw error
    if (!data.user) throw new Error('Registration did not return a user.')

    if (data.session) {
      applySession(data.session)
      setSessionError(null)
      setSessionLoading(false)
    }

    return { requiresEmailConfirmation: data.session === null }
  }

  const updateProfile = async (name: string, expectedUserId: string) => {
    const currentSession = sessionRef.current
    if (!currentSession || currentSession.user.id !== expectedUserId) {
      throw new Error('Your sign-in session changed. Please retry the profile update.')
    }

    const fullName = name.trim()
    const { data, error } = await supabase
      .from('profiles')
      .update({ full_name: fullName })
      .eq('id', currentSession.user.id)
      .select('id, full_name')
      .maybeSingle()

    if (error) throw error
    if (!data) throw new Error('Your profile could not be updated because it was not found.')
    if (sessionRef.current?.user.id !== expectedUserId) {
      throw new Error('Your sign-in session changed while the profile was updating.')
    }

    setProfile({ id: data.id, full_name: data.full_name })
    setProfileError(null)
  }

  const updateEmail = async (email: string, expectedUserId: string): Promise<EmailUpdateResult> => {
    const currentUser = sessionRef.current?.user
    if (!currentUser || currentUser.id !== expectedUserId) {
      throw new Error('Your sign-in session changed. Please retry the email update.')
    }

    const requestedEmail = email.trim().toLowerCase()
    if (requestedEmail === currentUser.email?.trim().toLowerCase()) {
      return { confirmationPending: false, requestedEmail }
    }

    const { data, error } = await supabase.auth.updateUser({ email: requestedEmail })
    if (error) throw error
    if (!data.user) throw new Error('Supabase did not confirm the email update request.')
    if (sessionRef.current?.user.id !== expectedUserId) {
      throw new Error('Your sign-in session changed while the email was updating.')
    }

    const currentEmail = data.user.email?.trim().toLowerCase()
    const pendingEmail = data.user.new_email?.trim().toLowerCase()
    if (currentEmail !== requestedEmail && pendingEmail !== requestedEmail) {
      throw new Error('Supabase did not confirm the email update request.')
    }

    return {
      confirmationPending: currentEmail !== requestedEmail,
      requestedEmail,
    }
  }

  const logout = async (): Promise<boolean> => {
    try {
      const { error } = await supabase.auth.signOut()
      if (error) throw error

      applySession(null)
      setSessionError(null)
      setSessionLoading(false)
      return true
    } catch (error) {
      console.error('Unable to sign out of Supabase.', error)
      setSessionError('We could not sign you out. Your session is still active; please retry.')
      return false
    }
  }

  const retrySession = useCallback(() => {
    setSessionLoading(true)
    setSessionError(null)
    if (sessionRef.current?.user.id) {
      setProfileLoading(true)
      setProfileError(null)
      setProfileRetry((current) => current + 1)
    }
    setSessionRetry((current) => current + 1)
  }, [])

  const retryProfile = useCallback(() => {
    if (!sessionRef.current?.user.id) return
    setProfileLoading(true)
    setProfileError(null)
    setProfileRetry((current) => current + 1)
  }, [])

  return (
    <AuthContext.Provider
      value={{
        user,
        authLoading: sessionLoading || (Boolean(sessionUserId) && profileLoading),
        authError: sessionError,
        profileError,
        login,
        register,
        updateProfile,
        updateEmail,
        logout,
        retrySession,
        retryProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}
