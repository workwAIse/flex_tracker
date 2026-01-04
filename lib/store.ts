import { create } from 'zustand'
import type { Exercise, Session } from '@/types/database'

interface AppState {
  currentExerciseIndex: number
  exercises: Exercise[]
  currentSession: Session | null
  isPlaying: boolean
  currentTime: number
  restTimeRemaining: number | null
  setExercises: (exercises: Exercise[]) => void
  setCurrentExerciseIndex: (index: number) => void
  setCurrentSession: (session: Session | null) => void
  setIsPlaying: (playing: boolean) => void
  setCurrentTime: (time: number) => void
  setRestTimeRemaining: (time: number | null | ((prev: number | null) => number | null)) => void
  nextExercise: () => void
  reset: () => void
}

export const useAppStore = create<AppState>((set) => ({
  currentExerciseIndex: 0,
  exercises: [],
  currentSession: null,
  isPlaying: false,
  currentTime: 0,
  restTimeRemaining: null,
  setExercises: (exercises) => set({ exercises }),
  setCurrentExerciseIndex: (index) => set({ currentExerciseIndex: index }),
  setCurrentSession: (session) => set({ currentSession: session }),
  setIsPlaying: (playing) => set({ isPlaying: playing }),
  setCurrentTime: (time) => set({ currentTime: time }),
  setRestTimeRemaining: (time) => 
    set((state) => ({ 
      restTimeRemaining: typeof time === 'function' ? time(state.restTimeRemaining) : time 
    })),
  nextExercise: () =>
    set((state) => ({
      currentExerciseIndex: Math.min(
        state.currentExerciseIndex + 1,
        state.exercises.length - 1
      ),
    })),
  reset: () =>
    set({
      currentExerciseIndex: 0,
      isPlaying: false,
      currentTime: 0,
      restTimeRemaining: null,
    }),
}))

