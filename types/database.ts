export type Exercise = {
  id: string
  name: string
  description: string | null
  start_time: number
  end_time: number
  order_index: number
  video_url: string | null
  created_at: string
  updated_at: string
}

export type VideoConfig = {
  id: string
  video_url: string
  video_name: string
  duration: number
  created_at: string
  updated_at: string
}

export type Session = {
  id: string
  user_id: string
  completed_at: string
  duration_seconds: number | null
  exercises_completed: number
  created_at: string
}

export type SessionExercise = {
  id: string
  session_id: string
  exercise_id: string
  completed_at: string
  duration_seconds: number | null
  created_at: string
}

export type UserPreferences = {
  id: string
  user_id: string
  rest_time_seconds: number
  reminder_time: string | null
  reminder_enabled: boolean
  created_at: string
  updated_at: string
}

