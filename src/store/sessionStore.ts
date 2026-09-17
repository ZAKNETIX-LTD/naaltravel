import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export type SessionUser = {
  name: string
  email: string
}

type SessionState = {
  user: SessionUser | null
  login: (user: SessionUser) => void
  logout: () => void
}

export const useSessionStore = create<SessionState>()(
  persist(
    (set) => ({
      user: null,
      login: (user) => set({ user }),
      logout: () => set({ user: null }),
    }),
    { name: 'naall-session' },
  ),
)
