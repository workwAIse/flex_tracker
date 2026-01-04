'use client'

import { useEffect, useState } from 'react'
import {
  requestNotificationPermission,
  registerServiceWorker,
  subscribeToPushNotifications,
} from '@/lib/notifications'
import { createClient } from '@/lib/supabase/client'

export default function NotificationSetup() {
  const [isSupported, setIsSupported] = useState(false)
  const [isEnabled, setIsEnabled] = useState(false)
  const [loading, setLoading] = useState(true)
  const supabase = createClient()

  useEffect(() => {
    checkNotificationSupport()
  }, [])

  const checkNotificationSupport = async () => {
    const supported = 'Notification' in window && 'serviceWorker' in navigator
    setIsSupported(supported)

    if (supported) {
      const permission = Notification.permission === 'granted'
      setIsEnabled(permission)
    }

    setLoading(false)
  }

  const handleEnableNotifications = async () => {
    try {
      // Request notification permission
      const hasPermission = await requestNotificationPermission()
      if (!hasPermission) {
        alert('Notification permission denied')
        return
      }

      // Register service worker
      const registration = await registerServiceWorker()
      if (!registration) {
        alert('Failed to register service worker')
        return
      }

      // Subscribe to push notifications
      const subscription = await subscribeToPushNotifications(registration)
      if (!subscription) {
        alert('Failed to subscribe to push notifications')
        return
      }

      // Save subscription to Supabase (you'll need to create an API endpoint for this)
      const {
        data: { user },
      } = await supabase.auth.getUser()

      if (user) {
        // Store subscription in user preferences or a separate table
        // For now, we'll just mark it as enabled
        setIsEnabled(true)
        alert('Notifications enabled!')
      }
    } catch (error) {
      console.error('Error enabling notifications:', error)
      alert('Error enabling notifications')
    }
  }

  if (loading || !isSupported) {
    return null
  }

  if (isEnabled) {
    return (
      <div className="rounded-lg bg-green-50 p-4 text-sm text-green-700">
        ✓ Notifications enabled
      </div>
    )
  }

  return (
    <div className="rounded-lg bg-blue-50 p-4">
      <p className="mb-2 text-sm text-blue-900">
        Enable notifications to get daily reminders for your flexibility routine
      </p>
      <button
        onClick={handleEnableNotifications}
        className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-blue-700"
      >
        Enable Notifications
      </button>
    </div>
  )
}

