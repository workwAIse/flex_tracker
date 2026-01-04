import { renderHook, act } from '@testing-library/react'
import { useAppStore } from '@/lib/store'
import type { Exercise } from '@/types/database'

describe('App Store', () => {
  beforeEach(() => {
    // Reset store before each test
    const { result } = renderHook(() => useAppStore())
    act(() => {
      result.current.reset()
    })
  })

  it('should initialize with default values', () => {
    const { result } = renderHook(() => useAppStore())
    expect(result.current.currentExerciseIndex).toBe(0)
    expect(result.current.exercises).toEqual([])
    expect(result.current.isPlaying).toBe(false)
    expect(result.current.currentTime).toBe(0)
    expect(result.current.restTimeRemaining).toBe(null)
  })

  it('should set exercises', () => {
    const { result } = renderHook(() => useAppStore())
    const exercises: Exercise[] = [
      {
        id: '1',
        name: 'Test Exercise',
        description: 'Test',
        start_time: 0,
        end_time: 10,
        order_index: 0,
        video_url: null,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
    ]

    act(() => {
      result.current.setExercises(exercises)
    })

    expect(result.current.exercises).toEqual(exercises)
  })

  it('should move to next exercise', () => {
    const { result } = renderHook(() => useAppStore())
    const exercises: Exercise[] = [
      {
        id: '1',
        name: 'Exercise 1',
        description: '',
        start_time: 0,
        end_time: 10,
        order_index: 0,
        video_url: null,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
      {
        id: '2',
        name: 'Exercise 2',
        description: '',
        start_time: 10,
        end_time: 20,
        order_index: 1,
        video_url: null,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
    ]

    act(() => {
      result.current.setExercises(exercises)
      result.current.nextExercise()
    })

    expect(result.current.currentExerciseIndex).toBe(1)
  })

  it('should not exceed exercise array length when moving next', () => {
    const { result } = renderHook(() => useAppStore())
    const exercises: Exercise[] = [
      {
        id: '1',
        name: 'Exercise 1',
        description: '',
        start_time: 0,
        end_time: 10,
        order_index: 0,
        video_url: null,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
    ]

    act(() => {
      result.current.setExercises(exercises)
      result.current.nextExercise()
      result.current.nextExercise()
    })

    expect(result.current.currentExerciseIndex).toBe(0) // Should not exceed
  })

  it('should reset state', () => {
    const { result } = renderHook(() => useAppStore())

    act(() => {
      result.current.setCurrentExerciseIndex(5)
      result.current.setIsPlaying(true)
      result.current.setCurrentTime(100)
      result.current.setRestTimeRemaining(10)
      result.current.reset()
    })

    expect(result.current.currentExerciseIndex).toBe(0)
    expect(result.current.isPlaying).toBe(false)
    expect(result.current.currentTime).toBe(0)
    expect(result.current.restTimeRemaining).toBe(null)
  })
})

