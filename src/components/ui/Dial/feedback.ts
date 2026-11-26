'use client'

const STORAGE_KEY = 'gz-dial-sound'
const MIN_TICK_GAP_MS = 28

type Settings = { sound: boolean; haptics: boolean }

let settings: Settings = { sound: true, haptics: true }
let soundOn = readSoundPreference()
let audio: AudioContext | null = null
let hapticSwitch: HTMLInputElement | null = null
let lastTick = 0
const listeners = new Set<() => void>()

function readSoundPreference(): boolean {
  if (typeof window === 'undefined') return true
  try {
    return window.localStorage.getItem(STORAGE_KEY) !== 'off'
  } catch {
    return true
  }
}

export function configureFeedback(next: Settings, haptic: HTMLInputElement | null): void {
  settings = next
  hapticSwitch = haptic
}

export function isSoundOn(): boolean {
  return settings.sound && soundOn
}

export function subscribeSound(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

// Browsers only allow audio after a user gesture, so the context is created on the first touch or key.
export function unlockAudio(): void {
  if (!audio) {
    const Context = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!Context) return
    try {
      audio = new Context()
    } catch {
      return
    }
  }
  if (audio.state === 'suspended') void audio.resume()
}

export function toggleSound(): void {
  soundOn = !soundOn
  try {
    window.localStorage.setItem(STORAGE_KEY, soundOn ? 'on' : 'off')
  } catch {
    // Private browsing can refuse storage; the choice still holds for this visit.
  }
  listeners.forEach((listener) => listener())
  if (soundOn) {
    unlockAudio()
    click()
  }
}

// A short filtered noise burst plus a falling tone reads as a soft gear detent.
function click(): void {
  if (!isSoundOn() || !audio || audio.state !== 'running') return
  const t = audio.currentTime
  const length = Math.floor(audio.sampleRate * 0.018)
  const buffer = audio.createBuffer(1, length, audio.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, 6)

  const noise = audio.createBufferSource()
  noise.buffer = buffer
  const band = audio.createBiquadFilter()
  band.type = 'bandpass'
  band.frequency.value = 3400
  band.Q.value = 4
  const tone = audio.createOscillator()
  tone.type = 'triangle'
  tone.frequency.setValueAtTime(1900, t)
  tone.frequency.exponentialRampToValueAtTime(900, t + 0.02)
  const gain = audio.createGain()
  gain.gain.setValueAtTime(0.16, t)
  gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.035)
  const toneGain = audio.createGain()
  toneGain.gain.setValueAtTime(0.05, t)
  toneGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.025)

  noise.connect(band).connect(gain).connect(audio.destination)
  tone.connect(toneGain).connect(audio.destination)
  noise.start(t)
  tone.start(t)
  tone.stop(t + 0.03)
}

// iOS has no vibrate(); toggling a native switch input is the one way a page can trigger its haptic.
function buzz(): void {
  if (!settings.haptics) return
  if (typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate(6)
      return
    } catch {
      // Some browsers expose vibrate but throw without a user gesture.
    }
  }
  hapticSwitch?.click()
}

export function tick(): void {
  const now = performance.now()
  if (now - lastTick < MIN_TICK_GAP_MS) return
  lastTick = now
  buzz()
  click()
}
