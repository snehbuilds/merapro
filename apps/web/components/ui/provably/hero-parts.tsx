'use client'

import Image from 'next/image'
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import type { CSSProperties, PointerEvent as ReactPointerEvent } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { ArrowRightIcon, ArrowUpRightIcon, BellIcon, ChevronDownIcon, HeartIcon, MenuIcon, MessageCircleIcon, PlayIcon, Share2Icon, XIcon } from 'lucide-react'
import { useConfig, useVerification } from './context'
import { CredentialArc, CredentialHintArrow, CredentialSeal, CredentialTick } from './svgs'
import { cn } from './types'

const KineticText = ({ text }: { text: string }) => {
  const { REDUCE } = useConfig()
  const rootRef = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    const root = rootRef.current
    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)')
    if (!root || !finePointer.matches || REDUCE) return

    const chars = [...root.querySelectorAll<HTMLSpanElement>('.cv-char')]
    let centres: [number, number][] = []
    let frame = 0
    let radius = 0

    const readRadius = () => {
      radius = parseFloat(getComputedStyle(root).fontSize) * 1.15
    }

    const lock = () => {
      root.dataset.locked = 'false'
      chars.forEach(char => (char.style.width = ''))
      const widths = chars.map(char => char.getBoundingClientRect().width)
      chars.forEach((char, index) => (char.style.width = `${widths[index]}px`))
      root.dataset.locked = 'true'
      readRadius()
    }

    const measure = () => {
      centres = chars.map(char => {
        const box = char.getBoundingClientRect()
        return [box.left + box.width / 2, box.top + box.height / 2]
      })
    }

    const handleMove = (event: PointerEvent) => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        if (!centres.length) measure()
        chars.forEach((char, index) => {
          const centre = centres[index]
          if (!centre) return
          const [x, y] = centre
          const distance = Math.hypot(event.clientX - x, (event.clientY - y) * 0.6)
          const reach = Math.max(0, 1 - distance / radius)
          char.style.fontWeight = `${Math.round(700 + 100 * reach * reach)}`
        })
      })
    }

    const handleLeave = () => {
      cancelAnimationFrame(frame)
      centres = []
      chars.forEach(char => (char.style.fontWeight = ''))
    }

    const observer = new ResizeObserver(() => {
      centres = []
      lock()
    })

    readRadius()
    document.fonts.ready.then(lock)
    observer.observe(root.parentElement ?? root)
    root.addEventListener('pointerenter', measure)
    root.addEventListener('pointermove', handleMove)
    root.addEventListener('pointerleave', handleLeave)

    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
      root.removeEventListener('pointerenter', measure)
      root.removeEventListener('pointermove', handleMove)
      root.removeEventListener('pointerleave', handleLeave)
    }
  }, [REDUCE])

  return (
    <span ref={rootRef} className='cv-kinetic'>
      <span className='sr-only'>{text}</span>
      <span aria-hidden>
        {[...text].map((char, index) => (
          <span key={`${char}-${index}`} className='cv-char'>
            {char === ' ' ? '\u00a0' : char}
          </span>
        ))}
      </span>
    </span>
  )
}

const KNOB_TRAVEL = 0.91
type DragType = { x: number; from: number; moved: boolean; id: number }

const VerifyToggle = () => {
  const { AUTOPLAY, ENTRANCE, TOGGLE, REDUCE } = useConfig()
  const dragRef = useRef<DragType | null>(null)
  const dragEndedRef = useRef(false)
  const { verified, interacted, toggle, toggleRef, scrub, release, progress } = useVerification()

  useEffect(() => {
    if (interacted || !AUTOPLAY.verifyAfter || REDUCE) return
    const timer = window.setTimeout(toggle, AUTOPLAY.verifyAfter * 1000)
    return () => window.clearTimeout(timer)
  }, [interacted, toggle, AUTOPLAY.verifyAfter, REDUCE])

  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement
      if (event.key.toLowerCase() !== 'v' || event.repeat || event.metaKey || event.ctrlKey || event.altKey) return
      if (target.closest('input, textarea, select, [contenteditable="true"]')) return
      toggle()
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [toggle])

  const handlePointerDown = (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (event.button !== 0) return
    dragRef.current = { x: event.clientX, from: progress.get(), moved: false, id: event.pointerId }
  }

  const handlePointerMove = (event: ReactPointerEvent<HTMLButtonElement>) => {
    const drag = dragRef.current
    const button = event.currentTarget
    if (!drag) return
    const dx = event.clientX - drag.x
    if (!drag.moved) {
      if (Math.abs(dx) < 5) return
      drag.moved = true
      button.setPointerCapture(drag.id)
      button.dataset.dragging = 'true'
    }
    const travel = KNOB_TRAVEL * parseFloat(getComputedStyle(button).fontSize)
    const value = Math.min(1, Math.max(0, drag.from + dx / travel))
    button.style.setProperty('--cv-knob-x', `${value * KNOB_TRAVEL}em`)
    scrub(value)
  }

  const handlePointerUp = (event: ReactPointerEvent<HTMLButtonElement>) => {
    const drag = dragRef.current
    const button = event.currentTarget
    dragRef.current = null
    if (!drag?.moved) return
    dragEndedRef.current = true
    delete button.dataset.dragging
    button.style.removeProperty('--cv-knob-x')
    release(progress.get() > 0.5)
  }

  const handleClick = () => {
    if (dragEndedRef.current) {
      dragEndedRef.current = false
      return
    }
    toggle()
  }

  return (
    <motion.span
      className='cv-enter relative inline-block'
      initial={{ opacity: 0, transform: 'scale(0.72)' }}
      animate={{ opacity: 1, transform: 'scale(1)' }}
      transition={{
        opacity: { duration: 0.25, delay: ENTRANCE.toggle },
        transform: { type: 'spring', stiffness: 320, damping: 17, delay: ENTRANCE.toggle },
      }}
    >
      <button
        ref={toggleRef}
        type='button'
        role='switch'
        aria-checked={verified}
        aria-label={TOGGLE.label}
        aria-keyshortcuts='V'
        onClick={handleClick}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className='cv-toggle'
      >
        <span className='cv-toggle-track' />
        <motion.span
          className='cv-toggle-knob'
          initial={false}
          animate={{
            transform: interacted
              ? 'translateX(0em)'
              : ['0em', '0em', '0.2em', '0em', '0.09em', '0em'].map(value => `translateX(${value})`),
          }}
          transition={
            interacted
              ? { duration: 0.2 }
              : { duration: 1.3, delay: ENTRANCE.hint + 0.55, times: [0, 0.05, 0.3, 0.55, 0.75, 1], ease: 'easeInOut' }
          }
        >
          <motion.span
            className='absolute inset-[6%] block'
            animate={verified ? { transform: ['scale(1)', 'scale(1.16)', 'scale(1)'] } : { transform: 'scale(1)' }}
            transition={{ duration: 0.42, ease: [0.3, 0, 0.3, 1] }}
          >
            <CredentialSeal className='cv-toggle-seal absolute inset-0 size-full' />
            <motion.span className='absolute inset-0 block text-white' animate={{ opacity: verified ? 1 : 0.6 }} transition={{ duration: 0.25 }}>
              <CredentialTick drawn className='size-full' />
            </motion.span>
          </motion.span>
        </motion.span>
      </button>
      <AnimatePresence>
        {!interacted && (
          <motion.span
            className='pointer-events-none absolute inset-0'
            initial={{ opacity: 0 }}
            animate={{ opacity: 1, transition: { duration: 0.5, delay: ENTRANCE.hint } }}
            exit={{ opacity: 0, transition: { duration: 0.2 } }}
            aria-hidden
          >
            <span className='cv-hint text-cv-muted font-medium'>
              <span className='cv-hint-pointer'>
                {TOGGLE.hint.pointer} <kbd className='cv-hint-key'>V</kbd>
              </span>
              <span className='cv-hint-touch'>{TOGGLE.hint.touch}</span>
              <CredentialHintArrow delay={ENTRANCE.hint + 0.15} className='cv-hint-arrow' />
            </span>
          </motion.span>
        )}
      </AnimatePresence>
    </motion.span>
  )
}

type PulseType = { x: number; duration: number; delay: number; tone: string }
const TONES = ['bg-cv-blue', 'bg-cv-violet', 'bg-cv-purple', 'bg-cv-violet', 'bg-cv-orchid']
const random = (seed: number) => {
  const value = Math.sin(seed * 127.1 + 311.7) * 43758.5453
  return value - Math.floor(value)
}

export const GridLines = () => {
  const { ENTRANCE, PULSES, REDUCE } = useConfig()
  const [lines, setLines] = useState<number[]>([])
  const [pulses, setPulses] = useState<PulseType[]>([])
  const gridRef = useRef<HTMLDivElement>(null)
  const glintsRef = useRef<HTMLDivElement>(null)
  const pulsesRef = useRef<HTMLDivElement>(null)
  const geometry = useRef({ lines: [] as number[], step: 116 })
  const { rootRef } = useVerification()

  useEffect(() => {
    const grid = gridRef.current
    const layer = pulsesRef.current
    if (!grid || !layer) return

    const place = () => {
      const step = parseFloat(getComputedStyle(grid).getPropertyValue('--cv-grid-step')) || 116
      const { width, height } = grid.getBoundingClientRect()
      const centre = width / 2
      const reach = Math.floor(centre / step)
      const xs: number[] = []
      const next: PulseType[] = []

      layer.style.setProperty('--cv-pulse-travel', `${height + PULSES.length}px`)

      for (let i = -reach; i <= reach; i++) {
        const x = centre + i * step
        if (x < 1 || x > width - 1) continue
        xs.push(x)
        if (random(i + 50) > PULSES.share) continue
        next.push({
          x,
          duration: PULSES.minDuration + random(i + 90) * (PULSES.maxDuration - PULSES.minDuration),
          delay: PULSES.startAfter + random(i + 130) * PULSES.maxDuration * 0.7,
          tone: TONES[Math.floor(random(i + 170) * TONES.length)] ?? 'bg-cv-violet',
        })
      }

      geometry.current = { lines: xs, step }
      setLines(xs)
      setPulses(next)
    }

    const observer = new ResizeObserver(place)
    observer.observe(grid)
    let isOnScreen = true
    const sync = () => {
      layer.dataset.paused = String(!isOnScreen || document.hidden)
    }
    const visibility = new IntersectionObserver(([entry]) => {
      isOnScreen = entry?.isIntersecting ?? true
      sync()
    })
    visibility.observe(layer)
    document.addEventListener('visibilitychange', sync)

    return () => {
      observer.disconnect()
      visibility.disconnect()
      document.removeEventListener('visibilitychange', sync)
    }
  }, [PULSES.length, PULSES.maxDuration, PULSES.minDuration, PULSES.share, PULSES.startAfter])

  useEffect(() => {
    const layer = glintsRef.current
    const panel = layer?.parentElement
    if (!layer || !panel || !rootRef.current) return

    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)')
    const state = { tx: 0, ty: 0, x: 0, y: 0, level: 0, target: 0, frame: 0, running: false }

    const tick = () => {
      const { lines: xs, step } = geometry.current
      const glints = layer.children
      state.x += (state.tx - state.x) * 0.18
      state.y += (state.ty - state.y) * 0.18
      state.level += (state.target - state.level) * 0.12
      layer.style.setProperty('--cv-gy', `${state.y}px`)

      for (let i = 0; i < glints.length; i++) {
        const glint = glints[i] as HTMLElement
        const strength = Math.max(0, 1 - Math.abs((xs[i] ?? -9999) - state.x) / (step * 0.85))
        glint.style.opacity = (strength * strength * state.level).toFixed(3)
      }

      if (Math.abs(state.tx - state.x) < 0.5 && Math.abs(state.target - state.level) < 0.01) {
        state.running = false
        return
      }
      state.frame = requestAnimationFrame(tick)
    }

    const run = () => {
      if (state.running) return
      state.running = true
      state.frame = requestAnimationFrame(tick)
    }

    const handleMove = (event: PointerEvent) => {
      if (!finePointer.matches || REDUCE) return
      const box = panel.getBoundingClientRect()
      state.tx = event.clientX - box.left
      state.ty = event.clientY - box.top
      if (state.level < 0.02) {
        state.x = state.tx
        state.y = state.ty
      }
      state.target = 1
      run()
    }

    const handleLeave = () => {
      state.target = 0
      run()
    }

    panel.addEventListener('pointermove', handleMove, { passive: true })
    panel.addEventListener('pointerleave', handleLeave)
    return () => {
      cancelAnimationFrame(state.frame)
      panel.removeEventListener('pointermove', handleMove)
      panel.removeEventListener('pointerleave', handleLeave)
    }
  }, [rootRef, REDUCE])

  return (
    <>
      <motion.div
        ref={gridRef}
        className='cv-grid cv-enter'
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.9, delay: ENTRANCE.grid, ease: [0.22, 1, 0.36, 1] }}
        aria-hidden
      />
      <div ref={glintsRef} className='cv-glints' aria-hidden>
        {lines.map(x => (
          <span key={x} className='cv-glint' style={{ left: x }} />
        ))}
      </div>
      <div ref={pulsesRef} className='cv-pulses' aria-hidden>
        {pulses.map(pulse => (
          <span
            key={pulse.x}
            className={cn('cv-pulse', pulse.tone)}
            style={
              {
                left: pulse.x,
                height: PULSES.length,
                opacity: PULSES.opacity,
                '--cv-pulse-duration': `${pulse.duration.toFixed(2)}s`,
                '--cv-pulse-delay': `${pulse.delay.toFixed(2)}s`,
              } as CSSProperties
            }
          />
        ))}
      </div>
    </>
  )
}

export const WaveOverlay = () => {
  const { WAVE } = useConfig()
  const { layersRef } = useVerification()
  return (
    <div ref={layersRef} className='cv-wave' data-state='mono' style={{ '--cv-band-strength': WAVE.bandStrength } as CSSProperties} aria-hidden>
      <div className='cv-wave-gray' />
      <div className='cv-wave-band' />
    </div>
  )
}

const place = (x: number, y: number) => ({ '--x': x, '--y': y }) as CSSProperties

const ENGAGEMENT_BADGES = [
  {
    label: 'Like',
    count: '1.4k',
    icon: HeartIcon,
    tint: 'bg-[#f9e4df] text-[#a51d35]',
    x: -510,
    y: 268,
    delay: 0,
    duration: 4.2,
    rotate: -4,
  },
  {
    label: 'Comment',
    count: '86',
    icon: MessageCircleIcon,
    tint: 'bg-[#fef3c7] text-[#92400e]',
    x: -395,
    y: 358,
    delay: 0.25,
    duration: 4.8,
    rotate: 3,
  },
  {
    label: 'Share',
    count: '312',
    icon: Share2Icon,
    tint: 'bg-[#e3eaf6] text-[#24549e]',
    x: 465,
    y: 318,
    delay: 0.15,
    duration: 4.5,
    rotate: 4,
  },
  {
    label: 'Subscribe',
    count: 'New',
    icon: BellIcon,
    tint: 'bg-[#e3f0e7] text-[#22704a]',
    x: 315,
    y: 386,
    delay: 0.35,
    duration: 5.0,
    rotate: -3,
  },
] as const

export const HeroDecor = () => {
  const { ENTRANCE, FLOAT, REDUCE } = useConfig()
  return (
    <>
      <CredentialArc
        side='left'
        delay={ENTRANCE.decor}
        className='cv-float pointer-events-none! hidden h-auto w-[calc(62*var(--cv-u))] text-[#edab9e] lg:block'
        style={place(FLOAT.arcLeft.x, FLOAT.arcLeft.y)}
      />
      <CredentialArc
        side='right'
        delay={ENTRANCE.decor + 0.1}
        className='cv-float pointer-events-none! hidden h-auto w-[calc(62*var(--cv-u))] text-[#edab9e] lg:block'
        style={place(FLOAT.arcRight.x, FLOAT.arcRight.y)}
      />
      {ENGAGEMENT_BADGES.map(badge => {
        const Icon = badge.icon
        return (
          <motion.div
            key={badge.label}
            aria-hidden='true'
            className='cv-float pointer-events-none! hidden items-center gap-2 rounded-full border border-[#e5dac8] bg-[#fffcf7]/95 py-1.5 pr-3 pl-1.5 shadow-[0_14px_30px_-14px_rgba(41,35,35,0.22)] backdrop-blur-xs lg:flex'
            style={{ ...place(badge.x, badge.y), rotate: `${badge.rotate}deg` }}
            initial={REDUCE ? { opacity: 1 } : { opacity: 0, scale: 0.85, y: 10 }}
            animate={
              REDUCE
                ? { opacity: 1 }
                : {
                    opacity: 1,
                    scale: 1,
                    y: [0, -7, 0],
                  }
            }
            transition={
              REDUCE
                ? undefined
                : {
                    opacity: { duration: 0.45, delay: ENTRANCE.decor + badge.delay },
                    scale: { type: 'spring', stiffness: 320, damping: 22, delay: ENTRANCE.decor + badge.delay },
                    y: {
                      duration: badge.duration,
                      repeat: Infinity,
                      ease: 'easeInOut',
                      delay: ENTRANCE.decor + badge.delay,
                    },
                  }
            }
          >
            <motion.span
              className={cn('grid size-7 place-items-center rounded-full', badge.tint)}
              animate={
                REDUCE
                  ? undefined
                  : badge.label === 'Like'
                    ? { scale: [1, 1.18, 1, 1.12, 1] }
                    : badge.label === 'Subscribe'
                      ? { rotate: [0, -14, 14, -8, 0] }
                      : { scale: [1, 1.08, 1] }
              }
              transition={
                REDUCE
                  ? undefined
                  : {
                      duration: badge.label === 'Like' ? 1.8 : 2.6,
                      repeat: Infinity,
                      repeatDelay: 1.2,
                      ease: 'easeInOut',
                    }
              }
            >
              <Icon className='size-3.5' strokeWidth={2.2} />
            </motion.span>
            <span className='text-xs font-semibold tracking-tight text-[#292323]'>{badge.label}</span>
            <span className='rounded-full bg-[#f4ece0] px-1.5 py-0.5 font-mono text-[10px] font-medium text-[#5a4f4f]'>
              {badge.count}
            </span>
          </motion.div>
        )
      })}
    </>
  )
}

export const HeroNavbar = () => {
  const { BRAND, ENTRANCE, NAV_CTA, NAV_LINKS } = useConfig()
  const [menuOpen, setMenuOpen] = useState(false)
  const [openDropdown, setOpenDropdown] = useState<string | null>(null)
  const navRef = useRef<HTMLElement>(null)

  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMenuOpen(false)
        setOpenDropdown(null)
      }
    }
    const handleOutside = (event: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(event.target as Node)) setOpenDropdown(null)
    }
    window.addEventListener('keydown', handleKey)
    document.addEventListener('mousedown', handleOutside)
    return () => {
      window.removeEventListener('keydown', handleKey)
      document.removeEventListener('mousedown', handleOutside)
    }
  }, [])

  useEffect(() => {
    if (!menuOpen) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prev
    }
  }, [menuOpen])

  const activeLink = NAV_LINKS.find(l => l.label === openDropdown && l.items?.length)

  return (
    <motion.header
      className='cv-enter relative z-30'
      initial={{ opacity: 0, transform: 'translateY(-10px)' }}
      animate={{ opacity: 1, transform: 'translateY(0px)' }}
      transition={{ duration: 0.45, delay: ENTRANCE.nav, ease: [0.22, 1, 0.36, 1] }}
    >
      <nav
        ref={navRef}
        aria-label='Main'
        className='cv-container relative flex h-16 items-center justify-between lg:grid lg:h-[max(64px,calc(76*var(--cv-u)))] lg:grid-cols-[1fr_auto_1fr] lg:pt-[calc(24*var(--cv-u))]'
      >
        <ul className='-ml-3.5 hidden items-center gap-1 lg:flex'>
          {NAV_LINKS.map(link => {
            const hasItems = Boolean(link.items?.length)
            const isOpen = openDropdown === link.label
            return (
              <li key={link.label} onMouseEnter={() => setOpenDropdown(hasItems ? link.label : null)}>
                {hasItems ? (
                  <button
                    type='button'
                    aria-expanded={isOpen}
                    onClick={() => setOpenDropdown(isOpen ? null : link.label)}
                    className={cn(
                      'cv-sweep cv-sweep-link gap-1 px-3.5 py-2 text-[14.5px] font-medium',
                      isOpen && 'bg-cv-lavender text-cv-violet-deep',
                    )}
                  >
                    {link.label}
                    <ChevronDownIcon className={cn('size-3.5 transition-transform duration-200', isOpen && 'rotate-180')} />
                  </button>
                ) : (
                  <a href={link.href} className='cv-sweep cv-sweep-link px-3.5 py-2 text-[14.5px] font-medium'>
                    {link.label}
                  </a>
                )}
              </li>
            )
          })}
        </ul>
        <div className='flex items-center gap-2 lg:gap-2.5 lg:justify-self-center'>
        <a href={BRAND.href} className='flex items-center gap-2 lg:gap-2.5' aria-label={`${BRAND.name} home`}>
          {BRAND.logoSrc ? (
            <Image
              src={BRAND.logoSrc}
              alt=''
              width={48}
              height={48}
              priority
              className='h-10 w-10 scale-115 object-contain sm:h-11 sm:w-11 lg:h-[max(42px,calc(48*var(--cv-u)))] lg:w-[max(42px,calc(48*var(--cv-u)))]'
            />
          ) : null}
          <span className='text-[21px] font-semibold tracking-[-0.03em] sm:text-[24px] lg:text-[max(24px,calc(31*var(--cv-u)))]'>
            {BRAND.name}
          </span>
        </a>
        {BRAND.badge ? (
          <a href={BRAND.badge.href} className='hidden items-center rounded-full border border-[#d8cefb] bg-[#f4f0ff] px-2 py-1 font-mono text-[9px] font-bold uppercase tracking-[0.08em] text-[#48379c] transition hover:border-[#a592e5] hover:bg-[#eeebfb] sm:inline-flex'>
            {BRAND.badge.label}
          </a>
        ) : null}
        </div>
        <div className='flex items-center gap-2 lg:justify-self-end'>
          {NAV_CTA ? (
            <a
              href={NAV_CTA.href}
              aria-label={NAV_CTA.label}
              className='cv-sweep cv-outline hidden h-[46px] gap-2 px-5 text-[14.5px] font-semibold whitespace-nowrap lg:inline-flex'
            >
              <span className='cv-label'>{NAV_CTA.label}</span>
              <ArrowRightIcon className='cv-sweep-arrow size-4' strokeWidth={2.3} aria-hidden />
            </a>
          ) : null}
          <button
            type='button'
            aria-expanded={menuOpen}
            aria-controls='cv-mobile-menu'
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            onClick={() => setMenuOpen(o => !o)}
            className='cv-sweep cv-outline size-11 lg:hidden'
          >
            {menuOpen ? <XIcon className='size-5' /> : <MenuIcon className='size-5' />}
          </button>
        </div>
        <AnimatePresence>
          {activeLink?.items ? (
            <motion.div
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
              className={cn(
                'absolute left-4 top-[calc(100%-2px)] z-50 pt-2 sm:left-6',
                activeLink.cols === 2 ? 'w-[540px]' : 'w-[330px]',
              )}
            >
              <div className='overflow-hidden rounded-2xl border border-black/8 bg-[#fffcf7] shadow-[0_24px_48px_-20px_rgba(41,35,35,0.22)]'>
                <div className={cn('grid gap-1.5 p-3', activeLink.cols === 2 ? 'grid-cols-2' : 'grid-cols-1')}>
                  {activeLink.items.map(item => (
                    <a
                      key={item.title}
                      href={item.href}
                      onClick={() => setOpenDropdown(null)}
                      className='flex items-start gap-3 rounded-xl p-2.5 text-left transition-colors hover:bg-[#f4ece0]'
                    >
                      {item.icon ? (
                        <span className={cn('grid size-9 shrink-0 place-items-center rounded-xl', item.tint)}>{item.icon}</span>
                      ) : null}
                      <span className='min-w-0'>
                        <span className='block text-sm font-semibold leading-tight text-[#292323]'>{item.title}</span>
                        <span className='mt-0.5 block text-xs leading-snug text-[#5a4f4f]'>{item.desc}</span>
                      </span>
                    </a>
                  ))}
                </div>
                {activeLink.footer ? (
                  <a
                    href={activeLink.footer.href}
                    onClick={() => setOpenDropdown(null)}
                    className='flex items-center justify-between border-t border-[#e5dac8] bg-[#f4ece0]/65 px-4 py-2.5 text-xs font-medium text-[#292323] transition-colors hover:bg-[#f9e4df] hover:text-[#701024]'
                  >
                    <span>{activeLink.footer.label}</span>
                    <ArrowRightIcon className='size-3.5' />
                  </a>
                ) : null}
              </div>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </nav>
      {typeof document !== 'undefined'
        ? createPortal(
            <AnimatePresence>
              {menuOpen && (
                <>
                  <motion.div
                    className='fixed inset-0 z-[100] bg-[#292323]/45 backdrop-blur-xs lg:hidden'
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.2 }}
                    onClick={() => setMenuOpen(false)}
                    aria-hidden
                  />
                  <motion.aside
                    id='cv-mobile-menu'
                    aria-label='Mobile navigation'
                    className='fixed inset-y-0 right-0 z-[110] flex h-dvh w-72 max-w-[85vw] flex-col justify-between border-l border-[#e5dac8] bg-[#fffcf7] p-5 shadow-[-24px_0_48px_-20px_rgba(41,35,35,0.28)] lg:hidden'
                    initial={{ x: '100%' }}
                    animate={{ x: 0 }}
                    exit={{ x: '100%' }}
                    transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                  >
                    <div>
                      <div className='flex items-center justify-between border-b border-[#e5dac8] pb-4'>
                        <a href={BRAND.href} onClick={() => setMenuOpen(false)} className='flex items-center gap-2'>
                          {BRAND.logoSrc ? (
                            <Image src={BRAND.logoSrc} alt='' width={32} height={32} className='size-8 object-contain' />
                          ) : null}
                          <span className='text-lg font-semibold tracking-[-0.03em] text-[#292323]'>{BRAND.name}</span>
                        </a>
                        <button
                          type='button'
                          onClick={() => setMenuOpen(false)}
                          aria-label='Close menu'
                          className='grid size-9 place-items-center rounded-lg border border-[#e5dac8] bg-[#fffcf7] text-[#292323] hover:bg-[#f4ece0]'
                        >
                          <XIcon className='size-4' />
                        </button>
                      </div>
                      <ul className='mt-4 flex flex-col gap-1'>
                        {NAV_LINKS.map(link => (
                          <li key={link.label}>
                            <a
                              href={link.href}
                              onClick={() => setMenuOpen(false)}
                              className='flex h-11 items-center rounded-xl px-3.5 text-[15px] font-medium text-[#292323] transition-colors hover:bg-[#f4ece0]'
                            >
                              {link.label}
                            </a>
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div className='grid gap-2.5 border-t border-[#e5dac8] pt-4'>
                      <a
                        href='/login'
                        onClick={() => setMenuOpen(false)}
                        className='flex h-11 items-center justify-center rounded-xl border border-[#e5dac8] bg-[#f8f1e5] text-sm font-semibold text-[#292323] transition-colors hover:bg-[#f4ece0]'
                      >
                        Login
                      </a>
                      <a
                        href='/register'
                        onClick={() => setMenuOpen(false)}
                        className='flex h-11 items-center justify-center rounded-xl bg-[#a51d35] text-sm font-semibold text-[#fffcf7] transition-colors hover:bg-[#701024]'
                      >
                        Get started free
                      </a>
                    </div>
                  </motion.aside>
                </>
              )}
            </AnimatePresence>,
            document.body,
          )
        : null}
    </motion.header>
  )
}

const EASE = [0.22, 1, 0.36, 1] as const
const lineReveal = (ENTRANCE: { headline: number; headlineStep: number }, index: number) => ({
  initial: { opacity: 0, transform: 'translateY(0.28em)' },
  animate: { opacity: 1, transform: 'translateY(0em)' },
  transition: { duration: 0.5, delay: ENTRANCE.headline + index * ENTRANCE.headlineStep, ease: EASE },
})
const fadeUp = (delay: number) => ({
  initial: { opacity: 0, transform: 'translateY(12px)' },
  animate: { opacity: 1, transform: 'translateY(0px)' },
  transition: { duration: 0.5, delay, ease: EASE },
})

export const HeroCopy = () => {
  const { COPY, ENTRANCE, LINKS } = useConfig()

  return (
    <div className='cv-container relative z-10 flex flex-col items-center text-center'>
      <div className='cv-copy-halo' aria-hidden />
      <motion.p
        className='cv-enter cv-eyebrow text-cv-violet-deep inline-flex items-center gap-2 rounded-full border border-[#edab9e]/60 bg-[#f9e4df] py-1.5 pr-3.5 pl-1.5 text-[10.5px] font-semibold tracking-[0.24em] uppercase lg:text-[max(10.5px,calc(11.5*var(--cv-u)))]'
        {...fadeUp(ENTRANCE.eyebrow)}
      >
        <span className='text-cv-violet relative block size-[18px]' aria-hidden>
          <CredentialSeal className='absolute inset-0 size-full' />
          <CredentialTick drawn className='absolute inset-0 size-full text-white' />
        </span>
        {COPY.eyebrow}
      </motion.p>
      <h1 id='cv-hero-title' className='cv-headline font-bold'>
        <motion.span className='cv-enter block' {...lineReveal(ENTRANCE, 0)}>
          <KineticText text={COPY.lines[0]} />
        </motion.span>
        <motion.span className='cv-enter block' {...lineReveal(ENTRANCE, 1)}>
          <span className='relative inline-block'>
            <KineticText text={COPY.lines[1]} />
            <motion.a
              href={LINKS.explore.href}
              aria-label={LINKS.explore.label}
              className='cv-arrow cv-sweep cv-solid cv-enter'
              initial={{ opacity: 0, transform: 'scale(0.6)' }}
              animate={{ opacity: 1, transform: 'scale(1)' }}
              transition={{ type: 'spring', stiffness: 360, damping: 20, delay: ENTRANCE.toggle + 0.1 }}
            >
              <ArrowUpRightIcon className='cv-sweep-arrow cv-sweep-arrow-up' strokeWidth={2.3} aria-hidden />
            </motion.a>
          </span>
        </motion.span>
        <motion.span className='cv-enter cv-headline-last block' {...lineReveal(ENTRANCE, 2)}>
          <span className='sr-only'>{COPY.lastWord}</span>
          <VerifyToggle />
          <span aria-hidden>{COPY.lastWord.slice(1)}</span>
        </motion.span>
      </h1>
      <motion.p className='cv-enter cv-subtext text-cv-body max-w-[25.2em] text-pretty' {...fadeUp(ENTRANCE.copy)}>
        {COPY.subtext}
      </motion.p>
      <div className='cv-actions flex flex-col items-center gap-3 sm:flex-row sm:gap-5'>
        <motion.a
          href={LINKS.explore.href}
          className='cv-sweep cv-solid cv-enter h-14 gap-2.5 pr-6 pl-7 text-[15.5px] font-semibold sm:h-[58px] sm:pr-[26px] sm:pl-[30px]'
          {...fadeUp(ENTRANCE.copy + 0.1)}
        >
          <span className='cv-label'>{LINKS.explore.label}</span>
          <ArrowRightIcon className='cv-sweep-arrow size-[18px]' strokeWidth={2.3} aria-hidden />
        </motion.a>
        <motion.a
          href={LINKS.howItWorks.href}
          className='cv-sweep cv-outline cv-enter h-14 gap-2.5 pr-7 pl-6 text-[15.5px] font-semibold sm:h-[58px] sm:pr-[30px] sm:pl-[26px]'
          {...fadeUp(ENTRANCE.copy + 0.2)}
        >
          <PlayIcon className='size-[18px] fill-current' strokeWidth={0} aria-hidden />
          <span className='cv-label'>{LINKS.howItWorks.label}</span>
        </motion.a>
      </div>
    </div>
  )
}
