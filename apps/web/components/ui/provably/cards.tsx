'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { CSSProperties, KeyboardEvent as ReactKeyboardEvent, PointerEvent as ReactPointerEvent, RefObject } from 'react'
import { AnimatePresence, animate, motion, useMotionValue, useMotionValueEvent, useSpring, useTransform } from 'motion/react'
import type { TargetAndTransition, Transition } from 'motion/react'
import { ArrowRightIcon, ChartColumnIcon, CheckIcon, LinkIcon, LockIcon, PenToolIcon, ShieldCheckIcon, TypeIcon, XIcon } from 'lucide-react'
import { useConfig, useMediaQuery, useVerification, useWaveReach } from './context'
import { CredentialChartBars, CredentialSeal, CredentialTick, CredentialWaxSeal } from './svgs'
import { cn, type ProvablyCredential } from './types'

const format = (value: number) => Math.round(value).toLocaleString('en-US')

export const StatsCard = () => {
  const { ENTRANCE, FLOAT, STATS, REDUCE } = useConfig()
  const cardRef = useRef<HTMLDivElement>(null)
  const numberRef = useRef<HTMLSpanElement>(null)
  const reached = useWaveReach(cardRef)
  const word = reached ? STATS.states.on : STATS.states.off

  useEffect(() => {
    const el = numberRef.current
    if (!el || REDUCE) return
    el.textContent = format(0)
    const controls = animate(0, STATS.value, {
      duration: 1.5,
      delay: ENTRANCE.sideCards + 0.15,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: value => {
        el.textContent = format(value)
      },
    })
    return () => controls.stop()
  }, [REDUCE, STATS.value, ENTRANCE.sideCards])

  return (
    <motion.div
      className='cv-float cv-enter'
      style={{ '--x': FLOAT.stats.x, '--y': FLOAT.stats.y } as CSSProperties}
      initial={{ opacity: 0, transform: 'translateX(-20px)' }}
      animate={{ opacity: 1, transform: 'translateX(0px)' }}
      transition={{ duration: 0.6, delay: ENTRANCE.sideCards, ease: [0.22, 1, 0.36, 1] }}
    >
      <div
        ref={cardRef}
        data-active={reached}
        className='cv-stats-card flex items-start gap-[0.95em] rounded-[1.15em] border border-black/[0.035] bg-white py-[0.95em] pr-[1.4em] pl-[0.95em]'
      >
        <span className='bg-cv-lavender text-cv-violet grid size-[2.75em] shrink-0 place-items-center rounded-[0.8em]'>
          <CredentialChartBars active={reached} className='size-[1.45em]' />
        </span>
        <span className='flex flex-col text-left'>
          <span className='text-cv-body flex gap-[0.28em] text-[0.82em] leading-[1.35] font-medium'>
            {STATS.word}
            <span className='relative inline-flex overflow-hidden'>
              <AnimatePresence initial={false} mode='popLayout'>
                <motion.span
                  key={word}
                  className='block'
                  initial={{ transform: 'translateY(105%)' }}
                  animate={{ transform: 'translateY(0%)' }}
                  exit={{ transform: 'translateY(-105%)' }}
                  transition={{ duration: 0.42, ease: [0.65, 0, 0.35, 1] }}
                >
                  {word}
                </motion.span>
              </AnimatePresence>
            </span>
          </span>
          <span className='text-[1.2em] leading-[1.3] font-semibold tracking-[-0.01em] tabular-nums'>
            <span ref={numberRef}>{format(STATS.value)}</span>
            {STATS.suffix}
          </span>
          <span className='cv-stats-note'>
            <span className='overflow-hidden'>
              <span className='text-cv-muted block pt-[0.3em] text-[0.72em] leading-[1.3]'>{STATS.note}</span>
            </span>
          </span>
        </span>
      </div>
    </motion.div>
  )
}

const ICONS = { pen: PenToolIcon, chart: ChartColumnIcon, type: TypeIcon }
const SHADOWS = {
  rest: '0 18px 36px -22px rgba(112, 16, 36, 0.22), 0 2px 6px rgba(41, 35, 35, 0.04)',
  verified: '0 26px 46px -22px rgba(112, 16, 36, 0.35), 0 2px 6px rgba(41, 35, 35, 0.05)',
  hover: '0 34px 54px -22px rgba(112, 16, 36, 0.42), 0 2px 6px rgba(41, 35, 35, 0.05)',
  back: '0 10px 24px -18px rgba(112, 16, 36, 0.25), 0 1px 3px rgba(41, 35, 35, 0.04)',
}
const SPRING = { type: 'spring' as const, stiffness: 170, damping: 19 }

const CertificateFace = ({
  credential,
  reached,
  lifted,
  stampDelay,
}: {
  credential: ProvablyCredential
  reached: boolean
  lifted: boolean
  stampDelay: number
}) => {
  const { CERTIFICATE } = useConfig()
  const Icon = ICONS[credential.icon]
  const tint = `color-mix(in srgb, ${credential.accent} 13%, white)`

  return (
    <>
      <span
        className='pointer-events-none absolute inset-0 rounded-[inherit]'
        style={{
          background: `radial-gradient(120% 90% at 100% 0%, color-mix(in srgb, ${credential.accent} 14%, transparent), transparent 62%)`,
        }}
      />
      <span
        className='pointer-events-none absolute inset-[0.4em] rounded-[0.8em] border'
        style={{ borderColor: `color-mix(in srgb, ${credential.accent} 16%, transparent)` }}
      />
      <span className='relative flex w-full items-center justify-between'>
        <span className='flex items-center gap-[0.45em]'>
          <span className='grid size-[1.65em] place-items-center rounded-[0.5em]' style={{ background: tint, color: credential.accent }}>
            <Icon className='size-[0.95em]' strokeWidth={2.2} aria-hidden />
          </span>
          <span className='text-cv-muted text-[0.62em] font-semibold tracking-[0.24em] uppercase'>{CERTIFICATE.kicker}</span>
        </span>
        <AnimatePresence>
          {reached && (
            <motion.span
              className='rounded-full px-[0.6em] py-[0.15em] text-[0.64em] font-semibold'
              style={{ background: tint, color: credential.accent }}
              initial={{ opacity: 0, transform: 'translateY(4px)' }}
              animate={{ opacity: 1, transform: 'translateY(0px)', transition: { delay: stampDelay + 0.25, duration: 0.3 } }}
              exit={{ opacity: 0, transform: 'translateY(4px)', transition: { duration: 0.15 } }}
            >
              {CERTIFICATE.status.on}
            </motion.span>
          )}
        </AnimatePresence>
      </span>
      <span className='relative mt-[0.5em] text-[1.02em] leading-tight font-semibold tracking-[-0.01em]'>{credential.title}</span>
      <span className='text-cv-muted relative mt-[0.3em] text-[0.62em] leading-none'>
        {CERTIFICATE.recipientLabel} <span className='text-cv-body font-semibold'>{credential.recipient}</span>
      </span>
      <span className='relative mt-auto flex w-full items-end justify-between'>
        <span className='relative grid'>
          <motion.span
            className='col-start-1 row-start-1 flex gap-[0.3em]'
            initial={false}
            animate={{ opacity: lifted ? 0 : 1, transform: `translateY(${lifted ? -4 : 0}px)` }}
            transition={{ duration: 0.22 }}
          >
            {credential.skills.slice(0, 2).map(skill => (
              <span
                key={skill}
                className='text-cv-body rounded-full border border-black/[0.08] bg-white/70 px-[0.55em] py-[0.25em] text-[0.56em] font-medium whitespace-nowrap'
              >
                {skill}
              </span>
            ))}
          </motion.span>
          <motion.span
            className='col-start-1 row-start-1 flex items-center gap-[0.3em] self-center text-[0.66em] font-semibold whitespace-nowrap'
            style={{ color: credential.accent }}
            initial={false}
            animate={{ opacity: lifted ? 1 : 0, transform: `translateY(${lifted ? 0 : 4}px)` }}
            transition={{ duration: 0.22 }}
          >
            {CERTIFICATE.hover}
            <ArrowRightIcon className='size-[1.1em]' strokeWidth={2.4} aria-hidden />
          </motion.span>
        </span>
        <span className='relative -mr-[0.15em] -mb-[0.15em] block size-[2.2em]'>
          <motion.span
            className='absolute inset-[8%] rounded-full border-[1.5px] border-dashed border-[#cfd0da]'
            initial={false}
            animate={{ opacity: reached ? 0 : 1, transform: `scale(${reached ? 0.8 : 1})` }}
            transition={{ duration: 0.25, delay: reached ? stampDelay : 0 }}
          />
          <motion.span
            className='absolute inset-0 block'
            style={{ color: credential.accent }}
            initial={false}
            animate={reached ? { opacity: 1, transform: 'scale(1) rotate(0deg)' } : { opacity: 0, transform: 'scale(1.6) rotate(-28deg)' }}
            transition={
              reached
                ? { type: 'spring', stiffness: 420, damping: 20, delay: stampDelay, opacity: { duration: 0.12, delay: stampDelay } }
                : { duration: 0.22, ease: [0.4, 0, 1, 1] }
            }
          >
            <CredentialSeal className='absolute inset-0 size-full drop-shadow-[0_4px_8px_rgb(112_16_36/0.28)]' />
            <CredentialTick drawn={reached} delay={stampDelay + 0.18} className='absolute inset-0 size-full text-white' />
          </motion.span>
        </span>
      </span>
    </>
  )
}

const StackCard = ({
  credential,
  isTop,
  reached,
  lifted,
  stampDelay,
  target,
  transition,
  shadow,
  layoutId,
  triggerRef,
  draggedRef,
  onOpen,
  onHover,
  onThrow,
  onKey,
  onLanded,
}: {
  credential: ProvablyCredential
  isTop: boolean
  reached: boolean
  lifted: boolean
  stampDelay: number
  target: TargetAndTransition
  transition: Transition
  shadow: string
  layoutId?: string
  triggerRef: RefObject<HTMLButtonElement | null>
  draggedRef: RefObject<boolean>
  onOpen: () => void
  onHover: (hovered: boolean) => void
  onThrow: (direction: 1 | -1) => void
  onKey: (event: ReactKeyboardEvent<HTMLButtonElement>) => void
  onLanded: () => void
}) => {
  const { CERTIFICATE } = useConfig()
  const x = useMotionValue(0)
  const lean = useTransform(x, [-240, 0, 240], [-10, 0, 10])

  return (
    <motion.button
      ref={isTop ? triggerRef : undefined}
      layoutId={layoutId}
      type='button'
      inert={!isTop}
      tabIndex={isTop ? 0 : -1}
      aria-hidden={!isTop}
      aria-haspopup='dialog'
      aria-keyshortcuts='ArrowLeft ArrowRight'
      aria-label={`${credential.title}, ${CERTIFICATE.sampleLabel.toLowerCase()}: ${CERTIFICATE.hover.toLowerCase()}. ${CERTIFICATE.recipientLabel} ${credential.recipient}. ${credential.skills.join(", ")}`}
      onClick={onOpen}
      onKeyDown={onKey}
      onHoverStart={() => isTop && onHover(true)}
      onHoverEnd={() => onHover(false)}
      onFocus={event => onHover(event.currentTarget.matches(':focus-visible'))}
      onBlur={() => onHover(false)}
      drag={isTop ? 'x' : false}
      dragSnapToOrigin
      dragElastic={0.5}
      dragMomentum={false}
      onDragStart={() => {
        draggedRef.current = true
        onHover(false)
      }}
      onDragEnd={(_, info) => {
        if (Math.abs(info.offset.x) > 70 || Math.abs(info.velocity.x) > 500) {
          onThrow(info.offset.x + info.velocity.x * 0.1 > 0 ? 1 : -1)
        }
        setTimeout(() => (draggedRef.current = false), 0)
      }}
      className={cn('cv-cert absolute inset-0 flex flex-col items-start overflow-hidden bg-white p-[1.15em] text-left', isTop && 'cursor-grab active:cursor-grabbing')}
      style={{ x, rotateZ: lean, borderRadius: 17, touchAction: 'pan-y' }}
      initial={false}
      animate={{ ...target, boxShadow: shadow }}
      transition={{ ...transition, boxShadow: { duration: 0.35 } }}
      onAnimationComplete={onLanded}
    >
      <svg className='pointer-events-none absolute inset-0 size-full overflow-visible' aria-hidden>
        <motion.rect
          x='0.75'
          y='0.75'
          rx='16.5'
          fill='none'
          stroke={credential.accent}
          strokeWidth='1.5'
          style={{ width: 'calc(100% - 1.5px)', height: 'calc(100% - 1.5px)' }}
          initial={false}
          animate={{ pathLength: reached ? 1 : 0, opacity: reached ? 0 : 1 }}
          transition={
            reached
              ? { pathLength: { duration: 0.8, ease: [0.65, 0, 0.35, 1] }, opacity: { duration: 0.4, delay: 0.85 } }
              : { duration: 0 }
          }
        />
      </svg>
      <CertificateFace credential={credential} reached={reached} lifted={lifted} stampDelay={stampDelay} />
    </motion.button>
  )
}

export const CertificateCard = () => {
  const { AUTOPLAY, CERTIFICATE, CREDENTIALS, ENTRANCE, FLOAT, REDUCE } = useConfig()
  const COUNT = CREDENTIALS.length

  const stackPose = useCallback(
    (place: number, tilt: number, unit: number) => ({
      x: -0.75 * unit * place,
      y: 0.6 * unit * place,
      rotate: tilt + 4 * place,
      scale: 1 - 0.035 * place,
      zIndex: COUNT - place,
    }),
    [COUNT],
  )

  const [hovered, setHovered] = useState(false)
  const [flip, setFlip] = useState<{ card: number; direction: 1 | -1 } | null>(null)
  const [unit, setUnit] = useState(16)

  const wrapRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const wasOpen = useRef(false)
  const draggedRef = useRef(false)
  const stoppedRef = useRef(false)
  const liveRef = useRef({ hovered: false, open: false, advance: () => {} })

  const { credentialOpen, setCredentialOpen, credentialIndex, setCredentialIndex } = useVerification()
  const reached = useWaveReach(wrapRef)
  const isMobile = useMediaQuery('(max-width: 639.98px)')

  const lifted = hovered && !credentialOpen
  const tilt = reached ? CERTIFICATE.tilt.verified : CERTIFICATE.tilt.rest

  const topPose = useMemo(() => {
    if (lifted) return { ...stackPose(0, CERTIFICATE.tilt.hover, unit), y: -0.5 * unit }
    if (reached) return { ...stackPose(0, 0, unit), rotate: [null, 0, 0, CERTIFICATE.tilt.verified] }
    return stackPose(0, CERTIFICATE.tilt.rest, unit)
  }, [lifted, reached, unit, CERTIFICATE.tilt.hover, CERTIFICATE.tilt.rest, CERTIFICATE.tilt.verified, stackPose])

  useEffect(() => {
    const wrap = wrapRef.current
    if (!wrap) return
    const observer = new ResizeObserver(() => setUnit(parseFloat(getComputedStyle(wrap).fontSize) || 16))
    observer.observe(wrap)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    const wrap = wrapRef.current
    if (!wrap || !AUTOPLAY.cycleAfter || REDUCE) return

    const every = AUTOPLAY.cycleEvery * 1000
    let visible = true
    let next = performance.now() + AUTOPLAY.cycleAfter * 1000

    const observer = new IntersectionObserver(([entry]) => {
      if (entry) visible = entry.isIntersecting
    })

    const tick = window.setInterval(() => {
      const { hovered: isHovered, open, advance } = liveRef.current
      const now = performance.now()
      if (stoppedRef.current) return
      if (isHovered || open || draggedRef.current || !visible || document.hidden || wrap.contains(document.activeElement)) {
        next = Math.max(next, now + every)
        return
      }
      if (now < next) return
      advance()
      next = now + every
    }, 200)

    observer.observe(wrap)
    return () => {
      window.clearInterval(tick)
      observer.disconnect()
    }
  }, [AUTOPLAY.cycleAfter, AUTOPLAY.cycleEvery, REDUCE])

  useEffect(() => {
    if (wasOpen.current && !credentialOpen) {
      requestAnimationFrame(() => triggerRef.current?.focus())
    }
    wasOpen.current = credentialOpen
  }, [credentialOpen])

  const cycle = (step: 1 | -1, direction: 1 | -1 = step) => {
    const leaving = credentialIndex
    setHovered(false)
    setCredentialIndex((credentialIndex + step + COUNT) % COUNT)
    setFlip({ card: step === 1 ? leaving : (credentialIndex - 1 + COUNT) % COUNT, direction })
  }

  useEffect(() => {
    liveRef.current = { hovered, open: credentialOpen, advance: () => cycle(1) }
  })

  if (COUNT === 0) return null

  return (
    <motion.div
      className='cv-float cv-enter'
      style={{ '--x': FLOAT.certificate.x, '--y': FLOAT.certificate.y } as CSSProperties}
      initial={{ opacity: 0, transform: 'translateX(20px)' }}
      animate={{ opacity: 1, transform: 'translateX(0px)' }}
      transition={{ duration: 0.6, delay: ENTRANCE.sideCards + 0.08, ease: [0.22, 1, 0.36, 1] }}
    >
      <div ref={wrapRef} className='cv-cert-wrap relative h-[8.9em] w-[15em]'>
        {CREDENTIALS.map((credential, index) => {
          const place = (index - credentialIndex + COUNT) % COUNT
          const isTop = place === 0
          const flying = flip?.card === index
          const back = stackPose(COUNT - 1, tilt, unit)

          if (isTop && credentialOpen && !isMobile) return null

          const target =
            flip && flying && !isTop
              ? {
                  x: [null, 10 * unit * flip.direction, back.x],
                  y: [null, -1.4 * unit, back.y],
                  rotate: [null, tilt + 16 * flip.direction, back.rotate],
                  scale: [null, 1.02, back.scale],
                  zIndex: [COUNT + 1, COUNT + 1, 1],
                }
              : flying && isTop
                ? {
                    x: [back.x, -10 * unit, 0],
                    y: [back.y, -1.4 * unit, 0],
                    rotate: [back.rotate, tilt - 14, tilt],
                    scale: [back.scale, 1.02, 1],
                    zIndex: [COUNT + 1, COUNT + 1, COUNT],
                  }
                : isTop
                  ? topPose
                  : stackPose(place, tilt, unit)

          const transition = flying
            ? { duration: 0.5, times: [0, 0.4, 1], ease: [0.33, 0, 0.2, 1] as const }
            : isTop && reached && !lifted
              ? { rotate: { duration: 1.25, times: [0, 0.28, 0.62, 1], ease: 'easeInOut' as const }, default: SPRING }
              : SPRING

          return (
            <StackCard
              key={credential.title}
              credential={credential}
              isTop={isTop}
              reached={reached}
              lifted={isTop && lifted}
              stampDelay={0.32 + place * 0.14}
              target={target as TargetAndTransition}
              transition={transition}
              shadow={!isTop ? SHADOWS.back : lifted ? SHADOWS.hover : reached ? SHADOWS.verified : SHADOWS.rest}
              layoutId={isTop && !isMobile ? 'cv-credential' : undefined}
              triggerRef={triggerRef}
              draggedRef={draggedRef}
              onOpen={() => {
                if (draggedRef.current) return
                stoppedRef.current = true
                setHovered(false)
                setCredentialOpen(true)
              }}
              onHover={setHovered}
              onThrow={direction => {
                stoppedRef.current = true
                cycle(1, direction)
              }}
              onKey={event => {
                if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return
                event.preventDefault()
                stoppedRef.current = true
                cycle(event.key === 'ArrowRight' ? 1 : -1)
              }}
              onLanded={() => {
                if (flip?.card === index) setFlip(null)
              }}
            />
          )
        })}
      </div>
    </motion.div>
  )
}

export const CredentialDialog = () => {
  const { CERTIFICATE, CREDENTIALS } = useConfig()
  const [copied, setCopied] = useState(false)
  const dialogRef = useRef<HTMLDivElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)
  const { credentialOpen, setCredentialOpen, credentialIndex, verified, toggle } = useVerification()
  const isMobile = useMediaQuery('(max-width: 639.98px)')

  const status = verified ? CERTIFICATE.status.on : CERTIFICATE.status.off
  const credential = CREDENTIALS[credentialIndex]

  useEffect(() => {
    if (!credentialOpen) return
    closeRef.current?.focus({ preventScroll: true })
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setCredentialOpen(false)
        return
      }
      if (event.key !== 'Tab' || !dialogRef.current) return
      const focusable = dialogRef.current.querySelectorAll<HTMLElement>('button, a[href]')
      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last?.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first?.focus()
      }
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [credentialOpen, setCredentialOpen])

  if (!credential) return null

  const handleShare = async () => {
    const slug = credential.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')
    try {
      await navigator.clipboard.writeText(`${window.location.origin}${window.location.pathname}#credential-${slug}`)
    } catch {
      return
    }
    setCopied(true)
    window.setTimeout(() => setCopied(false), 1800)
  }

  return (
    <AnimatePresence>
      {credentialOpen && (
        <div className={cn('cv-dialog fixed inset-0 z-40 grid p-4', isMobile ? 'items-end justify-stretch p-0' : 'place-items-center')}>
          <motion.div
            className='absolute inset-0 bg-[#f8f1e5]/80 backdrop-blur-[2px]'
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            onClick={() => setCredentialOpen(false)}
            aria-hidden
          />
          <motion.div
            ref={dialogRef}
            layoutId={isMobile ? undefined : 'cv-credential'}
            role='dialog'
            aria-modal='true'
            aria-labelledby='cv-credential-title'
            aria-describedby='cv-credential-note'
            className={cn('relative w-full bg-white p-2', isMobile ? 'max-h-[88svh] overflow-y-auto' : 'max-w-[560px]')}
            style={{ borderRadius: isMobile ? '24px 24px 0 0' : 24 }}
            {...(isMobile
              ? {
                  initial: { y: '100%' },
                  animate: { y: 0, boxShadow: '0 -20px 60px -30px rgba(112, 16, 36, 0.35)' },
                  exit: { y: '100%' },
                  transition: { type: 'spring', stiffness: 320, damping: 34 },
                }
              : {
                  initial: { rotate: CERTIFICATE.tilt.hover },
                  animate: { rotate: 0, boxShadow: '0 40px 80px -30px rgba(112, 16, 36, 0.35)' },
                  transition: { type: 'spring', stiffness: 200, damping: 26 },
                })}
          >
            <motion.div
              className='rounded-[18px] border border-[rgb(165_29_53/0.16)] p-5 sm:p-7'
              initial={{ opacity: 0 }}
              animate={{ opacity: 1, transition: { delay: isMobile ? 0.1 : 0.18, duration: 0.25 } }}
              exit={{ opacity: 0, transition: { duration: 0.08 } }}
            >
              <div className='flex items-start justify-between gap-4'>
                <div>
                  <p className='text-cv-muted text-[11px] font-semibold tracking-[0.24em] uppercase'>{CERTIFICATE.type}</p>
                  <h2 id='cv-credential-title' className='mt-2 text-[28px] leading-none font-semibold tracking-[-0.025em] sm:text-[32px]'>
                    {credential.title}
                  </h2>
                </div>
                <button
                  ref={closeRef}
                  type='button'
                  onClick={() => setCredentialOpen(false)}
                  aria-label='Close credential'
                  className='text-cv-body hover:text-cv-ink focus-visible:outline-cv-ink -mt-1.5 -mr-1.5 grid size-10 shrink-0 place-items-center rounded-full transition-colors hover:bg-black/[0.04] focus-visible:outline-2 focus-visible:outline-offset-2'
                >
                  <XIcon className='size-[18px]' aria-hidden />
                </button>
              </div>
              <p id='cv-credential-note' className='bg-cv-lavender/60 text-cv-violet-deep mt-4 inline-flex rounded-full px-3 py-1 text-[12px] font-semibold'>
                {CERTIFICATE.sampleLabel} · {CERTIFICATE.demoNote}
              </p>
              <div className='mt-6'>
                <p className='text-cv-muted text-[12px] font-medium'>{CERTIFICATE.recipientLabel}</p>
                <p className='mt-1 text-[18px] font-semibold tracking-[-0.01em]'>
                  {credential.recipient} <span className='text-cv-muted text-[13px] font-medium'>({CERTIFICATE.recipientNote})</span>
                </p>
              </div>
              <div className='mt-5'>
                <p className='text-cv-muted text-[12px] font-medium'>Highlights</p>
                <ul className='mt-2 flex flex-wrap gap-2'>
                  {credential.skills.map(skill => (
                    <li key={skill} className='text-cv-ink rounded-full border border-black/[0.08] px-3 py-1.5 text-[13px] font-medium'>
                      {skill}
                    </li>
                  ))}
                </ul>
              </div>
              <div className='mt-6 flex items-center gap-4 border-t border-black/[0.06] pt-5'>
                <span className={cn('relative block size-12 shrink-0', verified ? 'text-cv-violet' : 'text-cv-off')}>
                  <motion.span
                    className='absolute inset-0 block'
                    key={verified ? 'on' : 'off'}
                    initial={verified ? { transform: 'scale(1.4) rotate(-20deg)', opacity: 0 } : { opacity: 0.4 }}
                    animate={{ transform: 'scale(1) rotate(0deg)', opacity: 1 }}
                    transition={{ type: 'spring', stiffness: 420, damping: 20 }}
                  >
                    <CredentialSeal className='absolute inset-0 size-full' />
                    <CredentialTick drawn={verified} delay={0.15} className='absolute inset-0 size-full text-white' />
                  </motion.span>
                </span>
                <div className='min-w-0 flex-1'>
                  <p className={cn('text-[15px] font-semibold', verified ? 'text-cv-violet-deep' : 'text-cv-ink')}>{status}</p>
                  <p className='text-cv-muted mt-0.5 text-[13px] leading-snug'>
                    {verified ? CERTIFICATE.statusDetail.on : CERTIFICATE.statusDetail.off}
                  </p>
                </div>
                <button
                  type='button'
                  role='switch'
                  aria-checked={verified}
                  aria-label='Verification'
                  onClick={toggle}
                  className={cn(
                    'focus-visible:outline-cv-ink relative h-7 w-12 shrink-0 rounded-full border-[1.5px] transition-colors duration-300 focus-visible:outline-2 focus-visible:outline-offset-2',
                    verified ? 'border-cv-violet bg-cv-lavender' : 'border-cv-off bg-[#f3f3f7]',
                  )}
                >
                  <motion.span
                    className={cn(
                      'absolute top-1/2 left-[3px] block size-5 -translate-y-1/2 rounded-full shadow-[0_1px_3px_rgb(20_21_31/0.2)]',
                      verified ? 'bg-cv-violet' : 'bg-white',
                    )}
                    initial={false}
                    animate={{ transform: `translateX(${verified ? 19 : 0}px)` }}
                    transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                  />
                </button>
              </div>
              <button
                type='button'
                onClick={handleShare}
                disabled={!verified}
                className={cn(
                  'cv-sweep mt-5 h-11 w-full gap-2 text-[14px] font-semibold',
                  verified ? 'cv-outline' : 'text-cv-muted cursor-not-allowed border border-dashed border-black/15',
                )}
              >
                <AnimatePresence initial={false} mode='popLayout'>
                  <motion.span
                    key={!verified ? 'locked' : copied ? 'done' : 'idle'}
                    className='cv-label inline-flex items-center gap-2'
                    initial={{ opacity: 0, transform: 'translateY(8px)' }}
                    animate={{ opacity: 1, transform: 'translateY(0px)' }}
                    exit={{ opacity: 0, transform: 'translateY(-8px)' }}
                    transition={{ duration: 0.22 }}
                  >
                    {!verified ? (
                      <LockIcon className='size-4' strokeWidth={2.2} aria-hidden />
                    ) : copied ? (
                      <CheckIcon className='size-4' strokeWidth={2.6} aria-hidden />
                    ) : (
                      <LinkIcon className='size-4' strokeWidth={2.2} aria-hidden />
                    )}
                    {!verified ? CERTIFICATE.share.locked : copied ? CERTIFICATE.share.done : CERTIFICATE.share.idle}
                  </motion.span>
                </AnimatePresence>
              </button>
            </motion.div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}

const LIGHT_REST = { x: 34, y: 22 }
const FLIP = { duration: 0.65, ease: [0.65, 0, 0.35, 1] as const }

export const StatusBadge = () => {
  const { ENTRANCE, STATUS_BADGE, REDUCE } = useConfig()
  const STAMP_REST = `scale(1, 1) rotate(${STATUS_BADGE.stampTilt}deg)`
  const STAMP_FRAMES = [
    STAMP_REST,
    `scale(1.07, 0.9) rotate(${STATUS_BADGE.stampTilt}deg)`,
    `scale(0.98, 1.03) rotate(${STATUS_BADGE.stampTilt}deg)`,
    STAMP_REST,
  ]

  const [hovered, setHovered] = useState(false)
  const [flipped, setFlipped] = useState(false)

  const badgeRef = useRef<HTMLDivElement>(null)
  const frontRef = useRef<HTMLButtonElement>(null)
  const backRef = useRef<HTMLButtonElement>(null)
  const lightRef = useRef<SVGFEPointLightElement>(null)
  const glowRef = useRef<SVGRadialGradientElement>(null)
  const wasFlipped = useRef(false)

  const reached = useWaveReach(badgeRef)
  const lightX = useSpring(LIGHT_REST.x, { stiffness: 120, damping: 20 })
  const lightY = useSpring(LIGHT_REST.y, { stiffness: 120, damping: 20 })

  useMotionValueEvent(lightX, 'change', value => {
    lightRef.current?.setAttribute('x', `${value}`)
    glowRef.current?.setAttribute('cx', `${18 + (value / 160) * 64}%`)
  })
  useMotionValueEvent(lightY, 'change', value => {
    lightRef.current?.setAttribute('y', `${value}`)
    glowRef.current?.setAttribute('cy', `${18 + (value / 160) * 64}%`)
  })

  const status = reached ? STATUS_BADGE.on : STATUS_BADGE.off
  const lifted = hovered && !flipped

  useEffect(() => {
    if (flipped) backRef.current?.focus({ preventScroll: true })
    else if (wasFlipped.current) frontRef.current?.focus({ preventScroll: true })
    wasFlipped.current = flipped
    if (!flipped) return
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setFlipped(false)
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [flipped])

  const handleLightMove = (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (event.pointerType !== 'mouse' || REDUCE) return
    const box = event.currentTarget.getBoundingClientRect()
    lightX.set(((event.clientX - box.left) / box.width) * 160)
    lightY.set(((event.clientY - box.top) / box.height) * 160)
  }

  return (
    <motion.div
      ref={badgeRef}
      className='cv-badge cv-enter hidden lg:block'
      initial={{ opacity: 0, transform: 'scale(0.9)' }}
      animate={{ opacity: 1, transform: 'scale(1)' }}
      transition={{ duration: 0.6, delay: ENTRANCE.trust + 0.1, ease: [0.22, 1, 0.36, 1] }}
    >
      <motion.div
        className='absolute inset-0'
        style={{ transformOrigin: '80% 85%' }}
        initial={false}
        animate={{ y: lifted ? -6 : 0, rotate: lifted ? -4 : 0, scale: flipped ? 1.42 : 1 }}
        transition={{ y: { type: 'spring', stiffness: 260, damping: 20 }, rotate: { type: 'spring', stiffness: 260, damping: 20 }, scale: FLIP }}
      >
        <motion.span
          className='bg-cv-violet absolute inset-x-[16%] top-[30%] bottom-[2%] rounded-full blur-[14px]'
          initial={false}
          animate={{ opacity: lifted ? 0.42 : 0.2, transform: `translateY(${lifted ? 10 : 4}px) scale(${lifted ? 0.9 : 1})` }}
          transition={{ type: 'spring', stiffness: 260, damping: 22 }}
          aria-hidden
        />
        <motion.div
          className='cv-seal-flip absolute inset-0'
          initial={false}
          animate={{ transform: `rotateY(${flipped ? 180 : 0}deg)` }}
          transition={FLIP}
        >
          <button
            ref={frontRef}
            type='button'
            inert={flipped}
            aria-label={`${status}. ${STATUS_BADGE.tail}. Inspect seal`}
            aria-expanded={flipped}
            onClick={() => {
              setHovered(false)
              setFlipped(true)
            }}
            onPointerEnter={event => event.pointerType === 'mouse' && setHovered(true)}
            onPointerMove={handleLightMove}
            onPointerLeave={() => {
              setHovered(false)
              lightX.set(LIGHT_REST.x)
              lightY.set(LIGHT_REST.y)
            }}
            onFocus={event => setHovered(event.currentTarget.matches(':focus-visible'))}
            onBlur={() => setHovered(false)}
            className='cv-seal-face cv-seal-front absolute inset-0 cursor-pointer rounded-full'
          >
            <motion.span
              className='absolute inset-0 block'
              initial={false}
              animate={{ transform: reached ? STAMP_FRAMES : STAMP_REST }}
              transition={{ duration: 0.6, times: [0, 0.4, 0.7, 1], ease: 'easeOut' }}
            >
              {reached && (
                <motion.span
                  className='border-cv-violet absolute inset-[14%] rounded-full border-2'
                  initial={{ transform: 'scale(0.75)', opacity: 0.5 }}
                  animate={{ transform: 'scale(1.4)', opacity: 0 }}
                  transition={{ duration: 0.9, delay: 0.18, ease: [0.22, 1, 0.36, 1] }}
                  aria-hidden
                />
              )}
              <CredentialWaxSeal top={status} bottom={STATUS_BADGE.tail} active={reached} lightRef={lightRef} glowRef={glowRef} className='relative size-full' />
            </motion.span>
          </button>
          <div
            inert={!flipped}
            role='group'
            aria-label={STATUS_BADGE.back.title}
            className='cv-seal-face cv-seal-back absolute inset-0 flex flex-col items-center justify-center rounded-full px-[13%] text-center text-white'
          >
            <ShieldCheckIcon className='size-[1.6em] shrink-0' strokeWidth={2} aria-hidden />
            <p className='mt-[0.4em] text-[1em] leading-[1.15] font-bold text-balance'>{STATUS_BADGE.back.title}</p>
            <p className='mt-[0.35em] text-[0.8em] leading-[1.3] text-pretty text-white/85'>{STATUS_BADGE.back.text}</p>
            <button
              ref={backRef}
              type='button'
              onClick={() => setFlipped(false)}
              className='mt-[0.6em] shrink-0 rounded-full bg-white/18 px-[1.1em] py-[0.35em] text-[0.8em] leading-none font-semibold transition-colors hover:bg-white/30 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white'
            >
              {STATUS_BADGE.back.action}
            </button>
          </div>
        </motion.div>
      </motion.div>
      <AnimatePresence>
        {lifted && (
          <motion.span
            className='bg-cv-ink pointer-events-none absolute -top-2 left-1/2 -translate-x-1/2 -translate-y-full rounded-full px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap text-white'
            initial={{ opacity: 0, transform: 'translateY(4px)' }}
            animate={{ opacity: 1, transform: 'translateY(0px)' }}
            exit={{ opacity: 0, transform: 'translateY(4px)' }}
            transition={{ duration: 0.2 }}
            aria-hidden
          >
            {STATUS_BADGE.hint}
          </motion.span>
        )}
      </AnimatePresence>
    </motion.div>
  )
}
