import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export type SessionUser = {
  id?: string
  name: string
  email: string
  role: 'user' | 'admin'
}

type SessionState = {
  token: string | null
  user: SessionUser | null
  login: (session: { token: string; user: SessionUser }) => void
  logout: () => void
}

export const useSessionStore = create<SessionState>()(
  persist(
    (set) => ({
      token: null,
      user: null,
      login: ({ token, user }) => set({ token, user }),
      logout: () => set({ token: null, user: null }),
    }),
    {
      name: 'naall-session',
      merge: (persisted, current) => {
        const stored = persisted as Partial<SessionState> | undefined
        if (!stored?.token || !stored.user) return { ...current, token: null, user: null }
        return {
          ...current,
          token: stored.token,
          user: {
            ...stored.user,
            role: stored.user.role === 'admin' ? 'admin' : 'user',
          },
        }
      },
    },
  ),
)
