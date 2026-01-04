'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import type { Exercise, VideoConfig } from '@/types/database'

// Force dynamic rendering to prevent build-time Supabase client creation
export const dynamic = 'force-dynamic'

// Helper functions to convert between seconds and MM:SS format
const secondsToMMSS = (seconds: number): string => {
  const mins = Math.floor(seconds / 60)
  const secs = Math.floor(seconds % 60)
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
}

const MMSSToSeconds = (mmss: string | number): number => {
  // If it's already a number (seconds), return it
  if (typeof mmss === 'number') return mmss
  
  // If it's not a string, convert to string
  const str = String(mmss || '00:00')
  const parts = str.split(':')
  if (parts.length !== 2) return 0
  const mins = parseInt(parts[0], 10) || 0
  const secs = parseInt(parts[1], 10) || 0
  return mins * 60 + secs
}

const validateMMSS = (value: string): boolean => {
  const regex = /^([0-9]{1,2}):([0-5][0-9])$/
  return regex.test(value)
}

// Extended exercise type for UI (with MM:SS format)
type ExerciseWithTime = Omit<Exercise, 'start_time' | 'end_time'> & {
  start_time: string // MM:SS format
  end_time: string // MM:SS format
}

export default function SetupPage() {
  const [videoFile, setVideoFile] = useState<File | null>(null)
  const [videoConfig, setVideoConfig] = useState<VideoConfig | null>(null)
  const [exercises, setExercises] = useState<ExerciseWithTime[]>([])
  const [uploading, setUploading] = useState(false)
  const [loading, setLoading] = useState(true)
  const router = useRouter()
  const supabase = createClient()

  useEffect(() => {
    loadData()
    ensureBucketExists()
  }, [])

  const ensureBucketExists = async () => {
    try {
      // Check if bucket exists by trying to list it
      const { data: buckets, error: listError } = await supabase.storage.listBuckets()
      
      if (listError) {
        console.error('Error listing buckets:', listError)
        return
      }

      const videosBucket = buckets?.find(b => b.id === 'videos')
      
      if (!videosBucket) {
        // Try to create the bucket
        const { data, error } = await supabase.storage.createBucket('videos', {
          public: true,
          allowedMimeTypes: ['video/mp4', 'video/webm', 'video/quicktime', 'video/x-msvideo'],
          fileSizeLimit: 52428800, // 50MB
        })

        if (error) {
          console.error('Error creating bucket:', error)
          // If creation fails, it might already exist or we don't have permissions
          // Continue anyway as it might be a permissions issue
        } else {
          console.log('Bucket created successfully:', data)
        }
      }
    } catch (error) {
      console.error('Error ensuring bucket exists:', error)
    }
  }

  const loadData = async () => {
    try {
      // Check if video config exists
      const { data: videoData } = await supabase
        .from('video_config')
        .select('*')
        .single()

      if (videoData) {
        setVideoConfig(videoData)
      }

      // Load exercises
      const {
        data: { user },
      } = await supabase.auth.getUser()

      // Load exercises (no user filtering needed - exercises are global)
      const { data: exercisesData } = await supabase
        .from('exercises')
        .select('*')
        .order('order_index', {
          ascending: true,
        })

      if (exercisesData) {
        // Convert seconds to MM:SS format for display
        const exercisesWithTime: ExerciseWithTime[] = exercisesData.map((ex) => ({
          ...ex,
          start_time: secondsToMMSS(Number(ex.start_time)),
          end_time: secondsToMMSS(Number(ex.end_time)),
        }))
        setExercises(exercisesWithTime)
      }
    } catch (error) {
      console.error('Error loading data:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleVideoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    setVideoFile(file)
    setUploading(true)

    try {
      // Ensure bucket exists before upload
      await ensureBucketExists()

      // Create video element to get duration
      const video = document.createElement('video')
      video.preload = 'metadata'
      video.src = URL.createObjectURL(file)
      
      video.onloadedmetadata = async () => {
        const duration = video.duration

        // Upload to Supabase Storage
        const fileExt = file.name.split('.').pop()
        const fileName = `flexibility-video.${fileExt}`
        const filePath = fileName // Store directly in bucket root, not in a subfolder

        const { error: uploadError } = await supabase.storage
          .from('videos')
          .upload(filePath, file, {
            cacheControl: '3600',
            upsert: true,
          })

        if (uploadError) {
          console.error('Upload error:', uploadError)
          throw uploadError
        }

        // Get public URL
        const {
          data: { publicUrl },
        } = supabase.storage.from('videos').getPublicUrl(filePath)

        // Save video config
        const { data: existingConfig } = await supabase
          .from('video_config')
          .select('*')
          .single()

        if (existingConfig) {
          const { error } = await supabase
            .from('video_config')
            .update({
              video_url: publicUrl,
              video_name: file.name,
              duration,
            })
            .eq('id', existingConfig.id)

          if (error) throw error
          setVideoConfig({ ...existingConfig, video_url: publicUrl, video_name: file.name, duration })
        } else {
          const { data, error } = await supabase
            .from('video_config')
            .insert({
              video_url: publicUrl,
              video_name: file.name,
              duration,
            })
            .select()
            .single()

          if (error) throw error
          setVideoConfig(data)
        }

        setUploading(false)
        URL.revokeObjectURL(video.src)
      }

      video.onerror = () => {
        console.error('Error loading video metadata')
        alert('Error reading video file. Please try a different video format.')
        setUploading(false)
        URL.revokeObjectURL(video.src)
      }
    } catch (error: any) {
      console.error('Error uploading video:', error)
      alert('Error uploading video: ' + (error.message || 'Unknown error'))
      setUploading(false)
    }
  }

  const addExercise = () => {
    const newExercise: ExerciseWithTime = {
      id: `temp-${Date.now()}`,
      name: `Exercise ${exercises.length + 1}`,
      description: '',
      start_time: '00:00',
      end_time: '00:10',
      order_index: exercises.length,
      video_url: null,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }
    setExercises([...exercises, newExercise])
  }

  const updateExercise = (index: number, updates: Partial<ExerciseWithTime>) => {
    const updated = [...exercises]
    updated[index] = { ...updated[index], ...updates }
    setExercises(updated)
  }

  const removeExercise = (index: number) => {
    setExercises(exercises.filter((_, i) => i !== index).map((ex, i) => ({ ...ex, order_index: i })))
  }

  const saveExercises = async () => {
    try {
      // Get current user
      const {
        data: { user },
      } = await supabase.auth.getUser()

      if (!user) {
        alert('You must be logged in to save exercises')
        return
      }

      // Delete all existing exercises (for initial setup, exercises are global)
      const { error: deleteError } = await supabase
        .from('exercises')
        .delete()
        .neq('id', '00000000-0000-0000-0000-000000000000')

      if (deleteError) throw deleteError

      // Insert new exercises (only if we have exercises to insert)
      if (exercises.length > 0) {
        const { error: insertError } = await supabase
          .from('exercises')
          .insert(
            exercises.map((ex, index) => ({
              name: ex.name,
              description: ex.description || null,
              start_time: MMSSToSeconds(ex.start_time), // Convert MM:SS to seconds
              end_time: MMSSToSeconds(ex.end_time), // Convert MM:SS to seconds
              order_index: index,
              video_url: ex.video_url || null,
            }))
          )

        if (insertError) throw insertError
      }

      alert('Exercises saved successfully!')
      router.push('/')
    } catch (error: any) {
      console.error('Error saving exercises:', error)
      alert('Error saving exercises: ' + error.message)
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-lg">Loading...</div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 to-blue-50 px-4 py-8">
      <div className="mx-auto max-w-4xl">
        <h1 className="mb-8 text-center text-3xl font-bold text-gray-900">
          Setup Flexibility Routine
        </h1>

        {/* Video Upload Section */}
        <div className="mb-8 rounded-xl bg-white p-6 shadow-lg">
          <h2 className="mb-4 text-xl font-semibold">Video Upload</h2>
          {videoConfig ? (
            <div className="space-y-2">
              <p className="text-sm text-gray-600">
                Current video: {videoConfig.video_name}
              </p>
              <p className="text-sm text-gray-600">
                Duration: {Math.floor(videoConfig.duration / 60)}:
                {Math.floor(videoConfig.duration % 60)
                  .toString()
                  .padStart(2, '0')}
              </p>
            </div>
          ) : (
            <p className="text-sm text-gray-500">
              No video uploaded yet. Please upload your flexibility video.
            </p>
          )}
          <label className="mt-4 block">
            <input
              type="file"
              accept="video/*"
              onChange={handleVideoUpload}
              disabled={uploading}
              className="block w-full text-sm text-gray-500 file:mr-4 file:rounded-lg file:border-0 file:bg-purple-600 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-white hover:file:bg-purple-700"
            />
            {uploading && <p className="mt-2 text-sm text-gray-600">Uploading...</p>}
          </label>
        </div>

        {/* Exercises Section */}
        {videoConfig && (
          <div className="rounded-xl bg-white p-6 shadow-lg">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-xl font-semibold">Exercises</h2>
              <button
                onClick={addExercise}
                className="rounded-lg bg-purple-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-purple-700"
              >
                Add Exercise
              </button>
            </div>

            <div className="space-y-4">
              {exercises.map((exercise, index) => (
                <div
                  key={index}
                  className="rounded-lg border border-gray-200 p-4"
                >
                  <div className="mb-3 flex items-center justify-between">
                    <span className="text-sm font-medium text-gray-500">
                      Exercise {index + 1}
                    </span>
                    <button
                      onClick={() => removeExercise(index)}
                      className="text-sm text-red-600 hover:text-red-700"
                    >
                      Remove
                    </button>
                  </div>
                  <div className="space-y-3">
                    <input
                      type="text"
                      value={exercise.name}
                      onChange={(e) =>
                        updateExercise(index, { name: e.target.value })
                      }
                      placeholder="Exercise name"
                      className="w-full rounded-lg border border-gray-300 px-3 py-2"
                    />
                    <textarea
                      value={exercise.description || ''}
                      onChange={(e) =>
                        updateExercise(index, { description: e.target.value })
                      }
                      placeholder="Description (optional)"
                      className="w-full rounded-lg border border-gray-300 px-3 py-2"
                      rows={2}
                    />
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs text-gray-600">
                          Start Time (MM:SS)
                        </label>
                        <input
                          type="text"
                          value={typeof exercise.start_time === 'string' 
                            ? exercise.start_time 
                            : secondsToMMSS(Number(exercise.start_time))}
                          onChange={(e) => {
                            const value = e.target.value
                            // Allow typing and format as user types
                            if (value === '' || validateMMSS(value) || /^[0-9]{0,2}:?[0-5]?[0-9]?$/.test(value)) {
                              // Auto-format as user types
                              let formatted = value.replace(/[^\d:]/g, '')
                              if (formatted.length > 0 && !formatted.includes(':')) {
                                // Add colon after 2 digits
                                if (formatted.length > 2) {
                                  formatted = formatted.slice(0, 2) + ':' + formatted.slice(2, 4)
                                }
                              }
                              // Ensure format is MM:SS
                              const parts = formatted.split(':')
                              if (parts.length === 1 && parts[0].length > 2) {
                                formatted = parts[0].slice(0, 2) + ':' + parts[0].slice(2, 4)
                              }
                              // Limit to valid time format
                              if (formatted.length <= 5) {
                                updateExercise(index, { start_time: formatted })
                              }
                            }
                          }}
                          onBlur={(e) => {
                            // Validate and format on blur
                            const value = String(e.target.value || '')
                            if (!validateMMSS(value) && value !== '') {
                              // Try to fix common issues
                              const fixed = value.replace(/[^\d]/g, '')
                              if (fixed.length >= 2) {
                                const mins = fixed.slice(0, -2) || '0'
                                const secs = fixed.slice(-2)
                                const formatted = `${mins.padStart(2, '0')}:${secs.padStart(2, '0')}`
                                if (validateMMSS(formatted)) {
                                  updateExercise(index, { start_time: formatted })
                                } else {
                                  updateExercise(index, { start_time: '00:00' })
                                }
                              } else {
                                updateExercise(index, { start_time: '00:00' })
                              }
                            } else if (value === '') {
                              updateExercise(index, { start_time: '00:00' })
                            }
                          }}
                          placeholder="00:00"
                          pattern="[0-9]{2}:[0-5][0-9]"
                          className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 font-mono"
                        />
                        <p className="mt-1 text-xs text-gray-400">Format: MM:SS (e.g., 01:30)</p>
                      </div>
                      <div>
                        <label className="block text-xs text-gray-600">
                          End Time (MM:SS)
                        </label>
                        <input
                          type="text"
                          value={typeof exercise.end_time === 'string' 
                            ? exercise.end_time 
                            : secondsToMMSS(Number(exercise.end_time))}
                          onChange={(e) => {
                            const value = e.target.value
                            // Allow typing and format as user types
                            if (value === '' || validateMMSS(value) || /^[0-9]{0,2}:?[0-5]?[0-9]?$/.test(value)) {
                              // Auto-format as user types
                              let formatted = value.replace(/[^\d:]/g, '')
                              if (formatted.length > 0 && !formatted.includes(':')) {
                                // Add colon after 2 digits
                                if (formatted.length > 2) {
                                  formatted = formatted.slice(0, 2) + ':' + formatted.slice(2, 4)
                                }
                              }
                              // Ensure format is MM:SS
                              const parts = formatted.split(':')
                              if (parts.length === 1 && parts[0].length > 2) {
                                formatted = parts[0].slice(0, 2) + ':' + parts[0].slice(2, 4)
                              }
                              // Limit to valid time format
                              if (formatted.length <= 5) {
                                updateExercise(index, { end_time: formatted })
                              }
                            }
                          }}
                          onBlur={(e) => {
                            // Validate and format on blur
                            const value = String(e.target.value || '')
                            if (!validateMMSS(value) && value !== '') {
                              // Try to fix common issues
                              const fixed = value.replace(/[^\d]/g, '')
                              if (fixed.length >= 2) {
                                const mins = fixed.slice(0, -2) || '0'
                                const secs = fixed.slice(-2)
                                const formatted = `${mins.padStart(2, '0')}:${secs.padStart(2, '0')}`
                                if (validateMMSS(formatted)) {
                                  updateExercise(index, { end_time: formatted })
                                } else {
                                  updateExercise(index, { end_time: '00:10' })
                                }
                              } else {
                                updateExercise(index, { end_time: '00:10' })
                              }
                            } else if (value === '') {
                              updateExercise(index, { end_time: '00:10' })
                            }
                            // Ensure end_time is after start_time
                            const startTime = typeof exercise.start_time === 'string' 
                              ? exercise.start_time 
                              : secondsToMMSS(Number(exercise.start_time))
                            const startSeconds = MMSSToSeconds(startTime)
                            const endValue = validateMMSS(value) ? value : '00:10'
                            const endSeconds = MMSSToSeconds(endValue)
                            if (endSeconds <= startSeconds) {
                              const newEnd = secondsToMMSS(startSeconds + 10)
                              updateExercise(index, { end_time: newEnd })
                            }
                          }}
                          placeholder="00:10"
                          pattern="[0-9]{2}:[0-5][0-9]"
                          className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 font-mono"
                        />
                        <p className="mt-1 text-xs text-gray-400">Format: MM:SS (e.g., 02:45)</p>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {exercises.length > 0 && (
              <button
                onClick={saveExercises}
                className="mt-6 w-full rounded-lg bg-green-600 px-4 py-3 font-semibold text-white transition-colors hover:bg-green-700"
              >
                Save Exercises
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
