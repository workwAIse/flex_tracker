'use client'

import { useEffect, useRef, useState, useMemo } from 'react'
import { useAppStore } from '@/lib/store'
import type { Exercise } from '@/types/database'
import { announceExerciseComplete, announceNextExercise } from '@/lib/audio-notifications'

interface VideoPlayerProps {
  videoUrl: string
  exercises: Exercise[]
  onExerciseComplete: (exerciseId: string) => void
  onSessionComplete: () => void
}

export default function VideoPlayer({
  videoUrl,
  exercises,
  onExerciseComplete,
  onSessionComplete,
}: VideoPlayerProps) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const {
    currentExerciseIndex,
    isPlaying,
    currentTime,
    restTimeRemaining,
    setCurrentTime,
    setIsPlaying,
    setRestTimeRemaining,
    nextExercise,
  } = useAppStore()

  const [isResting, setIsResting] = useState(false)
  const [exerciseElapsedTime, setExerciseElapsedTime] = useState(0)
  const restIntervalRef = useRef<NodeJS.Timeout | null>(null)
  const exerciseStartTimeRef = useRef<number | null>(null)
  const exerciseIntervalRef = useRef<NodeJS.Timeout | null>(null)

  const currentExercise = exercises[currentExerciseIndex]
  
  // Get stable exercise ID for dependencies
  const currentExerciseId = useMemo(() => currentExercise?.id || '', [currentExercise?.id])
  
  // Exercise duration is always 40 seconds
  const EXERCISE_DURATION = 40

  // Reset exercise timer and seek to exercise start time when exercise changes
  useEffect(() => {
    if (!videoRef.current || !currentExercise) return

    const video = videoRef.current

    // Reset exercise tracking completely
    exerciseStartTimeRef.current = null
    setExerciseElapsedTime(0)
    
    // Clear any existing exercise interval
    if (exerciseIntervalRef.current) {
      clearInterval(exerciseIntervalRef.current)
      exerciseIntervalRef.current = null
    }

    // Seek to exercise start time
    video.currentTime = Number(currentExercise.start_time)
  }, [currentExerciseIndex, currentExerciseId]) // Use stable exercise ID
  
  // Handle video looping - always loop the exercise segment for the full 40 seconds
  useEffect(() => {
    if (!videoRef.current || !currentExercise) return

    const video = videoRef.current
    const startTime = Number(currentExercise.start_time)
    const endTime = Number(currentExercise.end_time)

    const handleTimeUpdate = () => {
      // Always keep video within the exercise segment and loop when it reaches the end
      const currentTime = video.currentTime
      
      if (currentTime < startTime) {
        // If somehow before start, go to start
        video.currentTime = startTime
      } else if (currentTime >= endTime - 0.1) {
        // If reached or passed end (with small buffer), loop back to start
        // Use a small buffer to prevent flickering
        video.currentTime = startTime
      }
    }

    const handleSeeked = () => {
      // Ensure video stays within bounds after any seek operation
      const currentTime = video.currentTime
      if (currentTime < startTime || currentTime >= endTime) {
        video.currentTime = startTime
      }
    }

    // Use 'timeupdate' event for smooth looping (fires frequently during playback)
    video.addEventListener('timeupdate', handleTimeUpdate)
    
    // Use 'seeked' event to catch any seeking that goes out of bounds
    video.addEventListener('seeked', handleSeeked)
    
    // Also use 'ended' event as a fallback (if video naturally ends)
    const handleEnded = () => {
      video.currentTime = startTime
      if (isPlaying && !isResting) {
        video.play().catch(() => {
          // Ignore play errors (might be paused by user)
        })
      }
    }
    video.addEventListener('ended', handleEnded)
    
    return () => {
      video.removeEventListener('timeupdate', handleTimeUpdate)
      video.removeEventListener('seeked', handleSeeked)
      video.removeEventListener('ended', handleEnded)
    }
  }, [currentExerciseIndex, currentExerciseId, currentExercise, isPlaying, isResting])
  
  // Track exercise elapsed time (40 seconds total)
  useEffect(() => {
    if (!isPlaying || isResting || !currentExercise) {
      // Clear interval when paused or resting
      if (exerciseIntervalRef.current) {
        clearInterval(exerciseIntervalRef.current)
        exerciseIntervalRef.current = null
      }
      return
    }

    // Always start fresh when exercise changes or when starting to play
    // Reset the start time to now (this ensures timer starts from 0)
    exerciseStartTimeRef.current = Date.now()
    setExerciseElapsedTime(0)

    // Update elapsed time every 100ms for smooth progress
    exerciseIntervalRef.current = setInterval(() => {
      if (exerciseStartTimeRef.current === null) return
      
      const elapsed = (Date.now() - exerciseStartTimeRef.current) / 1000
      setExerciseElapsedTime(elapsed)
      
      // Update current time for display (based on video position)
      if (videoRef.current) {
        setCurrentTime(videoRef.current.currentTime)
      }
      
      // Complete exercise when 40 seconds elapsed
      if (elapsed >= EXERCISE_DURATION) {
        // Clear interval first to prevent multiple calls
        if (exerciseIntervalRef.current) {
          clearInterval(exerciseIntervalRef.current)
          exerciseIntervalRef.current = null
        }
        
        if (!currentExercise) return
        
        exerciseStartTimeRef.current = null
        setIsPlaying(false)
        onExerciseComplete(currentExercise.id)

        // Check if this is the last exercise
        const isLastExercise = currentExerciseIndex === exercises.length - 1
        
        // Announce exercise completion with voice
        announceExerciseComplete(currentExercise.name, isLastExercise)

        if (isLastExercise) {
          onSessionComplete()
        } else {
          // Start rest timer (10 seconds)
          setIsResting(true)
          setRestTimeRemaining(10)
        }
      }
    }, 100)

    return () => {
      if (exerciseIntervalRef.current) {
        clearInterval(exerciseIntervalRef.current)
        exerciseIntervalRef.current = null
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPlaying, isResting, currentExerciseIndex, currentExerciseId])

  // Handle video time updates for display (but don't auto-advance based on video time)
  useEffect(() => {
    if (!videoRef.current || !currentExercise) return

    const video = videoRef.current

    const updateTime = () => {
      // Only update display time, exercise completion is handled by exercise timer
      if (isPlaying && !isResting) {
        setCurrentTime(video.currentTime)
      }
    }

    video.addEventListener('timeupdate', updateTime)
    return () => video.removeEventListener('timeupdate', updateTime)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentExerciseIndex, isPlaying, isResting])

  useEffect(() => {
    if (!videoRef.current) return

    if (isPlaying && !isResting) {
      videoRef.current.play()
    } else {
      videoRef.current.pause()
    }
  }, [isPlaying, isResting])

  // Rest timer
  useEffect(() => {
    if (restTimeRemaining !== null && restTimeRemaining > 0) {
      restIntervalRef.current = setInterval(() => {
        setRestTimeRemaining((prev) => {
          if (prev === null || prev <= 1) {
            setIsResting(false)
            
            // Reset exercise timer when rest ends and next exercise starts
            exerciseStartTimeRef.current = null
            setExerciseElapsedTime(0)
            
            // Clear any existing exercise interval
            if (exerciseIntervalRef.current) {
              clearInterval(exerciseIntervalRef.current)
              exerciseIntervalRef.current = null
            }
            
            // Move to next exercise
            nextExercise()
            
            // Start playing after a small delay to ensure state is reset
            setTimeout(() => {
              setIsPlaying(true)
            }, 50)
            
            // Announce next exercise when rest time ends
            const nextExerciseIndex = currentExerciseIndex + 1
            const nextExerciseData = exercises[nextExerciseIndex]
            if (nextExerciseData) {
              announceNextExercise(nextExerciseData.name)
            }
            
            return null
          }
          return prev - 1
        })
      }, 1000)
    } else {
      // Clear interval if rest time is null or 0
      if (restIntervalRef.current) {
        clearInterval(restIntervalRef.current)
        restIntervalRef.current = null
      }
    }

    return () => {
      if (restIntervalRef.current) {
        clearInterval(restIntervalRef.current)
        restIntervalRef.current = null
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [restTimeRemaining])

  const handleExerciseComplete = useMemo(() => {
    return () => {
      if (!currentExercise) return

      // Clear exercise timer
      if (exerciseIntervalRef.current) {
        clearInterval(exerciseIntervalRef.current)
        exerciseIntervalRef.current = null
      }
      exerciseStartTimeRef.current = null

      setIsPlaying(false)
      onExerciseComplete(currentExercise.id)

      // Check if this is the last exercise
      const isLastExercise = currentExerciseIndex === exercises.length - 1
      
      // Announce exercise completion with voice
      announceExerciseComplete(currentExercise.name, isLastExercise)

      if (isLastExercise) {
        onSessionComplete()
        return
      }

      // Start rest timer (10 seconds)
      setIsResting(true)
      setRestTimeRemaining(10)
    }
  }, [currentExercise, currentExerciseIndex, exercises.length, onExerciseComplete, onSessionComplete])

  const handleManualComplete = () => {
    if (!currentExercise) return

    // Clear exercise timer
    if (exerciseIntervalRef.current) {
      clearInterval(exerciseIntervalRef.current)
      exerciseIntervalRef.current = null
    }
    exerciseStartTimeRef.current = null

    setIsPlaying(false)
    onExerciseComplete(currentExercise.id)

    // Check if this is the last exercise
    const isLastExercise = currentExerciseIndex === exercises.length - 1
    
    // Announce exercise completion with voice
    announceExerciseComplete(currentExercise.name, isLastExercise)

    if (isLastExercise) {
      onSessionComplete()
      return
    }

    // Start rest timer (10 seconds)
    setIsResting(true)
    setRestTimeRemaining(10)
  }

  const handleNextExercise = () => {
    if (restTimeRemaining !== null) {
      setRestTimeRemaining(null)
      setIsResting(false)
    }
    
    // Get next exercise name before moving to it
    const nextExerciseIndex = currentExerciseIndex + 1
    const nextExerciseData = exercises[nextExerciseIndex]
    
    // Reset exercise timer before moving to next exercise
    exerciseStartTimeRef.current = null
    setExerciseElapsedTime(0)
    
    // Clear any existing exercise interval
    if (exerciseIntervalRef.current) {
      clearInterval(exerciseIntervalRef.current)
      exerciseIntervalRef.current = null
    }
    
    // Move to next exercise
    nextExercise()
    
    // Small delay to ensure state updates, then start playing
    setTimeout(() => {
      setIsPlaying(true)
    }, 50)
    
    // Announce next exercise
    if (nextExerciseData) {
      announceNextExercise(nextExerciseData.name)
    }
  }

  const handleSkipRest = () => {
    if (!currentExercise) return
    
    // Mark current exercise as complete
    onExerciseComplete(currentExercise.id)
    
    // Clear rest timer
    setRestTimeRemaining(null)
    setIsResting(false)
    
    // Check if this is the last exercise
    if (currentExerciseIndex === exercises.length - 1) {
      // Complete the session
      onSessionComplete()
    } else {
      // Get next exercise before moving
      const nextExerciseIndex = currentExerciseIndex + 1
      const nextExerciseData = exercises[nextExerciseIndex]
      
      // Reset exercise timer before moving to next exercise
      exerciseStartTimeRef.current = null
      setExerciseElapsedTime(0)
      
      // Clear any existing exercise interval
      if (exerciseIntervalRef.current) {
        clearInterval(exerciseIntervalRef.current)
        exerciseIntervalRef.current = null
      }
      
      // Move to next exercise
      nextExercise()
      
      // Small delay to ensure state updates, then start playing
      setTimeout(() => {
        setIsPlaying(true)
      }, 50)
      
      // Announce next exercise
      if (nextExerciseData) {
        announceNextExercise(nextExerciseData.name)
      }
    }
  }

  const togglePlayPause = () => {
    if (isResting) return
    setIsPlaying(!isPlaying)
  }

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = Math.floor(seconds % 60)
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
  }

  if (!currentExercise) {
    return (
      <div className="flex h-64 items-center justify-center rounded-lg bg-gray-100">
        <p className="text-gray-500">No exercises configured</p>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {/* Video Player */}
      <div className="relative aspect-video w-full overflow-hidden rounded-lg bg-black">
        <video
          ref={videoRef}
          src={videoUrl}
          className="h-full w-full cursor-pointer"
          playsInline
          onClick={togglePlayPause}
        />
        {isResting && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/80">
            <div className="text-center">
              <div className="mb-4 text-6xl font-bold text-white">
                {restTimeRemaining !== null ? restTimeRemaining : 0}
              </div>
              <p className="text-xl text-white">Rest Time</p>
              <button
                onClick={handleSkipRest}
                className="mt-4 rounded-lg bg-white px-6 py-2 text-gray-900"
              >
                Skip Rest
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Exercise Info */}
      <div className="rounded-lg bg-white p-4 shadow-md">
        <div className="mb-2 flex items-center justify-between">
          <h3 className="text-lg font-semibold">{currentExercise.name}</h3>
          <span className="text-sm text-gray-500">
            {currentExerciseIndex + 1} / {exercises.length}
          </span>
        </div>
        {currentExercise.description && (
          <p className="mb-3 text-sm text-gray-600">
            {currentExercise.description}
          </p>
        )}
        <div className="mb-4">
          <div className="mb-1 flex justify-between text-xs text-gray-500">
            <span>Progress</span>
            <span>
              {formatTime(exerciseElapsedTime)} / {formatTime(EXERCISE_DURATION)}
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-gray-200">
            <div
              className="h-full bg-purple-600 transition-all"
              style={{
                width: `${Math.min((exerciseElapsedTime / EXERCISE_DURATION) * 100, 100)}%`,
              }}
            />
          </div>
        </div>

        {/* Controls */}
        <div className="flex gap-2">
          <button
            onClick={togglePlayPause}
            disabled={isResting}
            className="flex-1 rounded-lg bg-purple-600 px-4 py-2 font-semibold text-white transition-colors hover:bg-purple-700 disabled:opacity-50"
          >
            {isPlaying ? 'Pause' : 'Play'}
          </button>
          <button
            onClick={handleManualComplete}
            className="flex-1 rounded-lg bg-green-600 px-4 py-2 font-semibold text-white transition-colors hover:bg-green-700"
          >
            Mark Complete
          </button>
        </div>

        {isResting && (
          <button
            onClick={handleNextExercise}
            className="mt-2 w-full rounded-lg bg-blue-600 px-4 py-2 font-semibold text-white transition-colors hover:bg-blue-700"
          >
            Next Exercise
          </button>
        )}
      </div>

      {/* Exercise List */}
      <div className="rounded-lg bg-white p-4 shadow-md">
        <h4 className="mb-3 text-sm font-semibold text-gray-700">
          Exercise List
        </h4>
        <div className="space-y-2">
          {exercises.map((exercise, index) => (
            <div
              key={exercise.id}
              className={`flex items-center justify-between rounded-lg p-2 ${
                index === currentExerciseIndex
                  ? 'bg-purple-100'
                  : index < currentExerciseIndex
                    ? 'bg-green-50'
                    : 'bg-gray-50'
              }`}
            >
              <span className="text-sm font-medium">{exercise.name}</span>
              <span className="text-xs text-gray-500">
                {formatTime(exercise.start_time)} -{' '}
                {formatTime(exercise.end_time)}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

