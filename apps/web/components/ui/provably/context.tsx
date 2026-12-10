'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import type { ReactNode, RefObject } from 'react'
import { animate, useMotionValue, useMotionValueEvent } from 'motion/react'
import type { AnimationPlaybackControls, MotionValue } from 'motion/react'
import type {
  DEFAULT_AUTOPLAY,
  DEFAULT_ENTRANCE,
  DEFAULT_FLOAT,
  DEFAULT_PULSES,
  DEFAULT_WAVE,
  ProvablyCertificate,
  ProvablyCopy,
  ProvablyCredential,
  ProvablyLink,
  ProvablyLinks,
  ProvablyStats,
  ProvablyStatusBadge,
  ProvablyToggle,
} from './types'

export type ProvablyConfig = {
  BRAND: { name: string; href: string; logoSrc?: string; badge?: { label: string; href: string } }
  NAV_LINKS: ProvablyLink[]
  NAV_CTA: ProvablyLink | undefined
  COPY: ProvablyCopy
  LINKS: ProvablyLinks
  TOGGLE: ProvablyToggle
  STATS: ProvablyStats
  CERTIFICATE: ProvablyCertificate
  CREDENTIALS: ProvablyCredential[]
  STATUS_BADGE: ProvablyStatusBadge
  WAVE: typeof DEFAULT_WAVE
  PULSES: typeof DEFAULT_PULSES
  AUTOPLAY: typeof DEFAULT_AUTOPLAY
  ENTRANCE: typeof DEFAULT_ENTRANCE
  FLOAT: typeof DEFAULT_FLOAT
  REDUCE: boolean
}

export const ConfigContext = createContext<ProvablyConfig | null>(null)

export const useConfig = () => {
  const config = useContext(ConfigContext)
  if (!config) throw new Error('Provably parts must be used inside Provably')
  return config
}

export const useMediaQuery = (query: string) =>
  useSyncExternalStore(
    onChange => {
      const list = window.matchMedia(query)
      list.addEventListener('change', onChange)
      return () => list.removeEventListener('change', onChange)
    },
    () => window.matchMedia(query).matches,
    () => false,
  )

type GeometryType = { x: number; y: number; max: number }

type WaveTargetType = {
  ref: RefObject<HTMLElement | null>
  notify: (reached: boolean) => void
  reached?: boolean
  centre?: { x: number; y: number }
}

type VerificationContextType = {
  verified: boolean
  interacted: boolean
  credentialOpen: boolean
  setCredentialOpen: (open: boolean) => void
  credentialIndex: number
  setCredentialIndex: (index: number) => void
  toggle: () => void
  scrub: (value: number) => void
  release: (on: boolean) => void
  progress: MotionValue<number>
  rootRef: RefObject<HTMLDivElement | null>
  toggleRef: RefObject<HTMLButtonElement | null>
  layersRef: RefObject<HTMLDivElement | null>
  subscribeReach: (ref: RefObject<HTMLElement | null>, notify: (reached: boolean) => void) => () => void
}

const VerificationContext = createContext<VerificationContextType | null>(null)

export const VerificationProvider = ({ children }: { children: ReactNode }) => {
  const { WAVE, REDUCE } = useConfig()

  const [verified, setVerified] = useState(false)
  const [interacted, setInteracted] = useState(false)
  const [credentialOpen, setCredentialOpen] = useState(false)
  const [credentialIndex, setCredentialIndex] = useState(0)

  const rootRef = useRef<HTMLDivElement>(null)
  const toggleRef = useRef<HTMLButtonElement>(null)
  const layersRef = useRef<HTMLDivElement>(null)
  const geometry = useRef<GeometryType>({ x: 0, y: 0, max: 0 })
  const verifiedRef = useRef(false)
  const waveRef = useRef<AnimationPlaybackControls | null>(null)
  const targetsRef = useRef(new Set<WaveTargetType>())
  const paintedRef = useRef('')

  const progress = useMotionValue(0)

  const paint = useCallback(
    (value: number) => {
      const layers = layersRef.current
      if (!layers) return

      const { x, y, max } = geometry.current
      const key = `${value}|${x}|${y}|${max}`
      if (key === paintedRef.current && layers.dataset.state) return

      paintedRef.current = key
      const radius = value * max
      layers.style.setProperty('--cv-wx', `${x}px`)
      layers.style.setProperty('--cv-wy', `${y}px`)
      layers.style.setProperty('--cv-r0', `${Math.max(0, radius - WAVE.feather)}px`)
      layers.style.setProperty('--cv-r1', `${radius}px`)
      layers.style.setProperty('--cv-band-o', `${Math.sin(Math.min(1, value) * Math.PI)}`)
      layers.dataset.state = value >= 1 ? 'clear' : value <= 0 ? 'mono' : 'moving'
    },
    [WAVE.feather],
  )

  const updateWave = useCallback(
    (value: number, measuredRoot?: DOMRect) => {
      const root = rootRef.current
      const moving = value > 0 && value < 1
      const { x, y, max } = geometry.current
      const updates: { target: WaveTargetType; reached: boolean }[] = []

      if (!moving) targetsRef.current.forEach(target => (target.centre = undefined))

      let rootBox = measuredRoot ?? null

      targetsRef.current.forEach(target => {
        const el = target.ref.current
        if (!el || !root) return

        let reached = value >= 1
        if (moving) {
          if (!target.centre || measuredRoot) {
            rootBox ??= root.getBoundingClientRect()
            const box = el.getBoundingClientRect()
            target.centre = { x: box.left + box.width / 2 - rootBox.left, y: box.top + box.height / 2 - rootBox.top }
          }
          const distance = Math.hypot(target.centre.x - x, target.centre.y - y)
          reached = value * max - WAVE.feather / 2 >= distance
        }

        if (reached !== target.reached) updates.push({ target, reached })
      })

      paint(value)
      updates.forEach(({ target, reached }) => {
        target.reached = reached
        target.notify(reached)
      })
    },
    [paint, WAVE.feather],
  )

  const subscribeReach = useCallback(
    (ref: RefObject<HTMLElement | null>, notify: (reached: boolean) => void) => {
      const target: WaveTargetType = { ref, notify }
      targetsRef.current.add(target)
      updateWave(progress.get())
      return () => {
        targetsRef.current.delete(target)
      }
    },
    [progress, updateWave],
  )

  const measure = useCallback(() => {
    const root = rootRef.current
    const toggleEl = toggleRef.current
    if (!root || !toggleEl) return

    const rootBox = root.getBoundingClientRect()
    const box = toggleEl.getBoundingClientRect()
    const x = box.left + box.width / 2 - rootBox.left
    const y = box.top + box.height / 2 - rootBox.top
    const farthest = Math.max(
      Math.hypot(x, y),
      Math.hypot(rootBox.width - x, y),
      Math.hypot(x, rootBox.height - y),
      Math.hypot(rootBox.width - x, rootBox.height - y),
    )

    geometry.current = { x, y, max: farthest + WAVE.feather }
    updateWave(progress.get(), rootBox)
  }, [updateWave, progress, WAVE.feather])

  useMotionValueEvent(progress, 'change', updateWave)

  useEffect(() => {
    const root = rootRef.current
    if (!root) return
    const observer = new ResizeObserver(measure)
    observer.observe(root)
    document.fonts?.ready.then(measure)
    return () => observer.disconnect()
  }, [measure])

  const settle = useCallback(
    (next: boolean) => {
      verifiedRef.current = next
      setVerified(next)
      setInteracted(true)
      measure()
      waveRef.current?.stop()

      if (REDUCE) {
        progress.set(next ? 1 : 0)
        return
      }

      const distance = Math.abs((next ? 1 : 0) - progress.get())
      const duration = (next ? WAVE.expandDuration : WAVE.contractDuration) * Math.max(0.3, distance)
      waveRef.current = animate(progress, next ? 1 : 0, {
        duration,
        delay: next && progress.get() === 0 ? WAVE.expandDelay : 0,
        ease: next ? [0.33, 0.05, 0.25, 1] : [0.55, 0, 0.3, 1],
      })
    },
    [measure, progress, WAVE, REDUCE],
  )

  const toggle = useCallback(() => settle(!verifiedRef.current), [settle])

  const scrub = useCallback(
    (value: number) => {
      waveRef.current?.stop()
      setInteracted(true)
      progress.set(Math.min(1, Math.max(0, value)))
    },
    [progress],
  )

  const value = useMemo(
    () => ({
      verified,
      interacted,
      credentialOpen,
      setCredentialOpen,
      credentialIndex,
      setCredentialIndex,
      toggle,
      scrub,
      release: settle,
      progress,
      rootRef,
      toggleRef,
      layersRef,
      subscribeReach,
    }),
    [verified, interacted, credentialOpen, credentialIndex, toggle, scrub, settle, progress, subscribeReach],
  )

  return <VerificationContext.Provider value={value}>{children}</VerificationContext.Provider>
}

export const useVerification = () => {
  const context = useContext(VerificationContext)
  if (!context) throw new Error('useVerification must be used inside VerificationProvider')
  return context
}

export const useWaveReach = (ref: RefObject<HTMLElement | null>) => {
  const [reached, setReached] = useState(false)
  const { subscribeReach } = useVerification()
  useEffect(() => subscribeReach(ref, setReached), [ref, subscribeReach])
  return reached
}
