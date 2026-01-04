// Audio notification utilities for exercise completion

/**
 * Play a beep sound using Web Audio API
 */
function playBeep(frequency: number = 800, duration: number = 200): void {
  try {
    const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)()
    const oscillator = audioContext.createOscillator()
    const gainNode = audioContext.createGain()

    oscillator.connect(gainNode)
    gainNode.connect(audioContext.destination)

    oscillator.frequency.value = frequency
    oscillator.type = 'sine'

    gainNode.gain.setValueAtTime(0.3, audioContext.currentTime)
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + duration / 1000)

    oscillator.start(audioContext.currentTime)
    oscillator.stop(audioContext.currentTime + duration / 1000)
  } catch (error) {
    console.warn('Could not play beep sound:', error)
  }
}

/**
 * Get available voices (with fallback for browsers that need voices to load)
 */
function getVoices(): SpeechSynthesisVoice[] {
  let voices = window.speechSynthesis.getVoices()
  
  // If voices aren't loaded yet, wait a bit and try again
  if (voices.length === 0) {
    // Trigger voice loading (some browsers need this)
    window.speechSynthesis.getVoices()
    // Return empty array, will use default voice
    return []
  }
  
  return voices
}

/**
 * Speak text using Web Speech API
 */
function speakText(text: string): void {
  if ('speechSynthesis' in window) {
    // Cancel any ongoing speech
    window.speechSynthesis.cancel()

    const utterance = new SpeechSynthesisUtterance(text)
    utterance.rate = 1.0
    utterance.pitch = 1.0
    utterance.volume = 0.8

    // Try to use a pleasant voice
    const voices = getVoices()
    if (voices.length > 0) {
      const preferredVoice = voices.find(
        (voice) =>
          voice.lang.startsWith('en') &&
          (voice.name.includes('Female') || voice.name.includes('Samantha') || voice.name.includes('Karen'))
      ) || voices.find((voice) => voice.lang.startsWith('en'))

      if (preferredVoice) {
        utterance.voice = preferredVoice
      }
    }

    window.speechSynthesis.speak(utterance)
  }
}

/**
 * Announce exercise completion with both beep and voice
 */
export function announceExerciseComplete(exerciseName: string, isLastExercise: boolean = false): void {
  // Play beep sound
  playBeep(800, 200)
  
  // Small delay before second beep for attention
  setTimeout(() => {
    playBeep(1000, 200)
  }, 250)

  // Announce with voice
  if (isLastExercise) {
    speakText(`Exercise complete. Great job! You've finished all exercises.`)
  } else {
    speakText(`Exercise complete. ${exerciseName} finished.`)
  }
}

/**
 * Announce when rest time is over and next exercise starts
 */
export function announceNextExercise(exerciseName: string): void {
  // Play a different beep for starting
  playBeep(600, 150)
  
  setTimeout(() => {
    speakText(`Starting ${exerciseName}`)
  }, 200)
}

/**
 * Check if audio notifications are supported
 */
export function isAudioSupported(): boolean {
  return (
    'AudioContext' in window ||
    'webkitAudioContext' in window ||
    'speechSynthesis' in window
  )
}

