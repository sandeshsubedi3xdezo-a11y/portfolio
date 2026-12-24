import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import type { User } from '@supabase/supabase-js'
import { supabase } from '@/lib/supabase'

interface AuthState {
  user: User | null
  isAdmin: boolean
  initializing: boolean
}

interface AuthContextValue extends AuthState {
  signIn: (email: string, password: string) => Promise<void>
  signOut: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

const ADMIN_DENIED = 'This account does not have administrator access.'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({ user: null, isAdmin: false, initializing: true })
  const sequence = useRef(0)

  const syncUser = useCallback(async (user: User | null) => {
    const seq = ++sequence.current
    if (!user) {
      setState({ user: null, isAdmin: false, initializing: false })
      return
    }
    try {
      // Authorization is decided by the database allow-list, never by the client.
      const { data, error } = await supabase.rpc('is_admin')
      if (seq !== sequence.current) return
      if (error) {
        // Keep the session on transient/network errors, but never treat as admin.
        setState({ user, isAdmin: false, initializing: false })
        return
      }
      if (data === true) {
        setState({ user, isAdmin: true, initializing: false })
        return
      }
      // Authenticated but not on the allow-list: end the session immediately.
      await supabase.auth.signOut()
      if (seq === sequence.current) {
        setState({ user: null, isAdmin: false, initializing: false })
      }
    } catch {
      if (seq === sequence.current) {
        setState({ user, isAdmin: false, initializing: false })
      }
    }
  }, [])

  useEffect(() => {
    let active = true

    void (async () => {
      const { data } = await supabase.auth.getSession()
      if (!active) return
      await syncUser(data.session?.user ?? null)
    })()

    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_OUT') {
        sequence.current += 1
        setState({ user: null, isAdmin: false, initializing: false })
        return
      }
      if (session?.user) {
        // Defer Supabase calls out of the auth callback to avoid client deadlocks.
        window.setTimeout(() => {
          if (active) void syncUser(session.user)
        }, 0)
      } else if (event === 'INITIAL_SESSION') {
        setState({ user: null, isAdmin: false, initializing: false })
      }
    })

    return () => {
      active = false
      data.subscription.unsubscribe()
    }
  }, [syncUser])

  const signIn = useCallback(
    async (email: string, password: string) => {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password,
      })
      if (error) throw error
      if (!data.user) throw new Error('Sign in failed. Please try again.')

      const { data: isAdminData, error: adminError } = await supabase.rpc('is_admin')
      if (adminError) {
        await supabase.auth.signOut()
        throw adminError
      }
      if (isAdminData !== true) {
        await supabase.auth.signOut()
        throw new Error(ADMIN_DENIED)
      }

      sequence.current += 1
      setState({ user: data.user, isAdmin: true, initializing: false })
    },
    [],
  )

  const signOut = useCallback(async () => {
    sequence.current += 1
    await supabase.auth.signOut()
    setState({ user: null, isAdmin: false, initializing: false })
  }, [])

  const value = useMemo<AuthContextValue>(
    () => ({ ...state, signIn, signOut }),
    [state, signIn, signOut],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>')
  return ctx
}
