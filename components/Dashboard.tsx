'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import VideoPlayer from './VideoPlayer'
import NotificationSetup from './NotificationSetup'
import { useAppStore } from '@/lib/store'
import type { Exercise, VideoConfig, Session } from '@/types/database'
import { format } from 'date-fns'

// Helper function to convert seconds to MM:SS format
const secondsToMMSS = (seconds: number): string => {
  const mins = Math.floor(seconds / 60)
  const secs = Math.floor(seconds % 60)
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
}

export default function Dashboard() {
  const [videoConfig, setVideoConfig] = useState<VideoConfig | null>(null)
  const [exercises, setExercises] = useState<Exercise[]>([])
  const [sessions, setSessions] = useState<Session[]>([])
  const [streak, setStreak] = useState(0)
  const [loading, setLoading] = useState(true)
  const [isSessionActive, setIsSessionActive] = useState(false)
  const router = useRouter()
  const supabase = createClient()
  const { setExercises: setStoreExercises, setCurrentSession, reset } =
    useAppStore()

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    try {
      // Get user first
      const {
        data: { user },
      } = await supabase.auth.getUser()

      // Load video config
      const { data: videoData } = await supabase
        .from('video_config')
        .select('*')
        .single()

      if (videoData) {
        setVideoConfig(videoData)
      }

      // Load exercises (exercises are global, no user filtering needed)
      const { data: exercisesData } = await supabase
        .from('exercises')
        .select('*')
        .order('order_index', {
          ascending: true,
        })

      if (exercisesData) {
        setExercises(exercisesData)
        setStoreExercises(exercisesData)
      }

      // Load sessions

      if (user) {
        const { data: sessionsData } = await supabase
          .from('sessions')
          .select('*')
          .eq('user_id', user.id)
          .order('completed_at', { ascending: false })
          .limit(10)

        if (sessionsData) {
          setSessions(sessionsData)
        }

        // Calculate streak
        const { data: streakData } = await supabase.rpc('get_user_streak', {
          user_uuid: user.id,
        })

        if (streakData !== null) {
          setStreak(streakData)
        }
      }
    } catch (error) {
      console.error('Error loading data:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleStartSession = () => {
    setIsSessionActive(true)
    reset()
  }

  const handleExerciseComplete = async (exerciseId: string) => {
    // This will be called for each completed exercise
    // We'll create the session at the end
  }

  const handleSessionComplete = async () => {
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser()

      if (!user) return

      // Create session
      const { data: session, error: sessionError } = await supabase
        .from('sessions')
        .insert({
          user_id: user.id,
          exercises_completed: exercises.length,
          duration_seconds: Math.floor(
            exercises.reduce((acc, ex) => acc + (ex.end_time - ex.start_time), 0)
          ),
        })
        .select()
        .single()

      if (sessionError) throw sessionError

      // Create session exercises
      const sessionExercises = exercises.map((exercise) => ({
        session_id: session.id,
        exercise_id: exercise.id,
        duration_seconds: Math.floor(exercise.end_time - exercise.start_time),
      }))

      const { error: exercisesError } = await supabase
        .from('session_exercises')
        .insert(sessionExercises)

      if (exercisesError) throw exercisesError

      setIsSessionActive(false)
      setCurrentSession(null)
      reset()
      await loadData() // Reload to show new session and updated streak
    } catch (error: any) {
      console.error('Error completing session:', error)
      alert('Error saving session: ' + error.message)
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="text-lg text-gray-600">Loading...</div>
      </div>
    )
  }

  if (!videoConfig || exercises.length === 0) {
    return (
      <div className="rounded-xl bg-white p-8 text-center shadow-lg">
        <h2 className="mb-4 text-2xl font-semibold text-gray-900">
          Setup Required
        </h2>
        <p className="mb-6 text-gray-600">
          Please configure your flexibility routine first.
        </p>
        <button
          onClick={() => router.push('/setup')}
          className="rounded-lg bg-purple-600 px-6 py-3 font-semibold text-white transition-colors hover:bg-purple-700"
        >
          Go to Setup
        </button>
      </div>
    )
  }

  if (isSessionActive) {
    return (
      <div className="space-y-6">
        <button
          onClick={() => {
            setIsSessionActive(false)
            reset()
          }}
          className="rounded-lg bg-gray-200 px-4 py-2 text-sm font-semibold text-gray-700 transition-colors hover:bg-gray-300"
        >
          ← Back to Dashboard
        </button>
        <VideoPlayer
          videoUrl={videoConfig.video_url}
          exercises={exercises}
          onExerciseComplete={handleExerciseComplete}
          onSessionComplete={handleSessionComplete}
        />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Notification Setup */}
      <NotificationSetup />

      {/* Stats Cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="rounded-xl bg-white p-6 shadow-lg">
          <h3 className="text-sm font-medium text-gray-500">Current Streak</h3>
          <p className="mt-2 text-3xl font-bold text-purple-600">{streak}</p>
          <p className="mt-1 text-xs text-gray-500">days</p>
        </div>
        <div className="rounded-xl bg-white p-6 shadow-lg">
          <h3 className="text-sm font-medium text-gray-500">Total Sessions</h3>
          <p className="mt-2 text-3xl font-bold text-green-600">
            {sessions.length}
          </p>
          <p className="mt-1 text-xs text-gray-500">completed</p>
        </div>
        <div className="rounded-xl bg-white p-6 shadow-lg">
          <h3 className="text-sm font-medium text-gray-500">Exercises</h3>
          <p className="mt-2 text-3xl font-bold text-blue-600">
            {exercises.length}
          </p>
          <p className="mt-1 text-xs text-gray-500">in routine</p>
        </div>
      </div>

      {/* Start Session Button */}
      <div className="rounded-xl bg-white p-8 text-center shadow-lg">
        <h2 className="mb-4 text-2xl font-semibold text-gray-900">
          Ready to Start?
        </h2>
        <p className="mb-6 text-gray-600">
          Begin your flexibility routine with {exercises.length} exercises
        </p>
        <button
          onClick={handleStartSession}
          className="rounded-lg bg-purple-600 px-8 py-4 text-lg font-semibold text-white transition-colors hover:bg-purple-700"
        >
          Start Session
        </button>
      </div>

      {/* Recent Sessions */}
      {sessions.length > 0 && (
        <div className="rounded-xl bg-white p-6 shadow-lg">
          <h3 className="mb-4 text-xl font-semibold text-gray-900">
            Recent Sessions
          </h3>
          <div className="space-y-2">
            {sessions.map((session) => (
              <div
                key={session.id}
                className="flex items-center justify-between rounded-lg border border-gray-200 p-4"
              >
                <div>
                  <p className="font-medium text-gray-900">
                    {format(new Date(session.completed_at), 'MMM d, yyyy')}
                  </p>
                  <p className="text-sm text-gray-500">
                    {session.exercises_completed} exercises completed
                  </p>
                </div>
                {session.duration_seconds && (
                  <div className="text-right">
                    <p className="font-medium text-gray-900">
                      {Math.floor(session.duration_seconds / 60)}:
                      {Math.floor(session.duration_seconds % 60)
                        .toString()
                        .padStart(2, '0')}
                    </p>
                    <p className="text-xs text-gray-500">duration</p>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Exercise List Preview */}
      <div className="rounded-xl bg-white p-6 shadow-lg">
        <h3 className="mb-4 text-xl font-semibold text-gray-900">
          Your Routine
        </h3>
        <div className="space-y-2">
          {exercises.map((exercise, index) => (
            <div
              key={exercise.id}
              className="flex items-center justify-between rounded-lg border border-gray-200 p-3"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-purple-100 text-sm font-semibold text-purple-600">
                  {index + 1}
                </div>
                <div>
                  <p className="font-medium text-gray-900">{exercise.name}</p>
                  {exercise.description && (
                    <p className="text-xs text-gray-500">
                      {exercise.description}
                    </p>
                  )}
                </div>
              </div>
              <span className="text-sm text-gray-500 font-mono">
                {secondsToMMSS(Number(exercise.start_time))} - {secondsToMMSS(Number(exercise.end_time))}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

