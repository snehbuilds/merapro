import type { ReactNode } from 'react'

export interface ProvablyDropdownItem {
  title: string
  desc: string
  href: string
  icon?: ReactNode
  tint?: string
  badge?: string
}

export interface ProvablyLink {
  label: string
  href: string
  items?: ProvablyDropdownItem[]
  cols?: 1 | 2
  footer?: { label: string; href: string }
}

export interface ProvablyCredential {
  title: string
  recipient: string
  accent: string
  icon: 'pen' | 'chart' | 'type'
  skills: string[]
}

export interface ProvablyCopy {
  eyebrow: string
  lines: [string, string]
  lastWord: string
  subtext: string
}

export interface ProvablyLinks {
  explore: ProvablyLink
  howItWorks: ProvablyLink
}

export interface ProvablyToggle {
  label: string
  hint: { pointer: string; touch: string }
}

export interface ProvablyStats {
  value: number
  suffix: string
  word: string
  states: { off: string; on: string }
  note: string
}

export interface ProvablyCertificate {
  kicker: string
  type: string
  sampleLabel: string
  demoNote: string
  recipientLabel: string
  recipientNote: string
  status: { on: string; off: string }
  statusDetail: { on: string; off: string }
  hover: string
  share: { idle: string; done: string; locked: string }
  tilt: { rest: number; verified: number; hover: number }
}

export interface ProvablyStatusBadge {
  off: string
  on: string
  tail: string
  stampTilt: number
  hint: string
  back: { title: string; text: string; action: string }
}

export interface ProvablyWave {
  expandDuration?: number
  contractDuration?: number
  expandDelay?: number
  feather?: number
  bandStrength?: number
}

export interface ProvablyPulses {
  share?: number
  length?: number
  minDuration?: number
  maxDuration?: number
  startAfter?: number
  opacity?: number
}

export interface ProvablyAutoplay {
  verifyAfter?: number
  cycleAfter?: number
  cycleEvery?: number
}

export interface ProvablyEntrance {
  nav?: number
  eyebrow?: number
  headline?: number
  headlineStep?: number
  grid?: number
  toggle?: number
  sideCards?: number
  copy?: number
  decor?: number
  trust?: number
  hint?: number
}

export interface ProvablyFloat {
  stats?: { x: number; y: number }
  certificate?: { x: number; y: number }
  arcLeft?: { x: number; y: number }
  arcRight?: { x: number; y: number }
}

export interface ProvablyProps {
  brand?: { name: string; href: string; logoSrc?: string; badge?: { label: string; href: string } }
  navLinks?: ProvablyLink[]
  navCta?: ProvablyLink
  copy?: ProvablyCopy
  links?: ProvablyLinks
  toggle?: ProvablyToggle
  stats?: ProvablyStats
  certificate?: ProvablyCertificate
  credentials?: ProvablyCredential[]
  statusBadge?: ProvablyStatusBadge
  wave?: ProvablyWave
  pulses?: ProvablyPulses
  autoplay?: ProvablyAutoplay
  entrance?: ProvablyEntrance
  float?: ProvablyFloat
  reducedMotion?: boolean
  className?: string
}

export const DEFAULT_WAVE = { expandDuration: 0.8, contractDuration: 0.55, expandDelay: 0.12, feather: 110, bandStrength: 0.09 }
export const DEFAULT_PULSES = { share: 1, length: 64, minDuration: 6, maxDuration: 11, startAfter: 1.6, opacity: 0.9 }
export const DEFAULT_AUTOPLAY = { verifyAfter: 2.6, cycleAfter: 4.2, cycleEvery: 2.6 }

export const DEFAULT_ENTRANCE = {
  nav: 0.05,
  eyebrow: 0.1,
  headline: 0.15,
  headlineStep: 0.08,
  grid: 0.35,
  toggle: 0.4,
  sideCards: 0.5,
  copy: 0.6,
  decor: 0.65,
  trust: 0.85,
  hint: 1.4,
}

export const DEFAULT_FLOAT = {
  stats: { x: -552, y: 50 },
  certificate: { x: 365, y: 100 },
  arcLeft: { x: -357, y: 112 },
  arcRight: { x: 344, y: 262 },
}

export const EMPTY_COPY: ProvablyCopy = { eyebrow: '', lines: ['', ''], lastWord: '', subtext: '' }
export const EMPTY_LINKS: ProvablyLinks = { explore: { label: '', href: '#' }, howItWorks: { label: '', href: '#' } }
export const EMPTY_TOGGLE: ProvablyToggle = { label: 'Verify', hint: { pointer: '', touch: '' } }
export const EMPTY_STATS: ProvablyStats = { value: 0, suffix: '', word: '', states: { off: '', on: '' }, note: '' }

export const EMPTY_CERTIFICATE: ProvablyCertificate = {
  kicker: '',
  type: '',
  sampleLabel: '',
  demoNote: '',
  recipientLabel: '',
  recipientNote: '',
  status: { on: '', off: '' },
  statusDetail: { on: '', off: '' },
  hover: '',
  share: { idle: '', done: '', locked: '' },
  tilt: { rest: 9, verified: 4, hover: 0 },
}

export const EMPTY_STATUS_BADGE: ProvablyStatusBadge = {
  off: '',
  on: '',
  tail: '',
  stampTilt: -6,
  hint: '',
  back: { title: '', text: '', action: '' },
}

export const EMPTY_BRAND = { name: '', href: '#' }

export const cn = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(' ')
