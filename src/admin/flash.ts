import { create } from 'zustand'

type FlashState = {
  message: string
  setFlash: (message: string) => void
  clearFlash: () => void
}

export const useFlash = create<FlashState>((set) => ({
  message: '',
  setFlash: (message) => set({ message }),
  clearFlash: () => set({ message: '' }),
}))
