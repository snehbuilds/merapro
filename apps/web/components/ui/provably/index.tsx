'use client'

import { useMemo } from 'react'
import { MotionConfig } from 'motion/react'
import { CertificateCard, CredentialDialog, StatsCard, StatusBadge } from './cards'
import { ConfigContext, useMediaQuery, useVerification, VerificationProvider, type ProvablyConfig } from './context'
import { GridLines, HeroCopy, HeroDecor, HeroNavbar, WaveOverlay } from './hero-parts'
import {
  cn,
  DEFAULT_AUTOPLAY,
  DEFAULT_ENTRANCE,
  DEFAULT_FLOAT,
  DEFAULT_PULSES,
  DEFAULT_WAVE,
  EMPTY_BRAND,
  EMPTY_CERTIFICATE,
  EMPTY_COPY,
  EMPTY_LINKS,
  EMPTY_STATS,
  EMPTY_STATUS_BADGE,
  EMPTY_TOGGLE,
  type ProvablyProps,
} from './types'
import './provably.css'

export * from './types'

const HeroLayout = ({ className }: { className?: string }) => {
  const { rootRef } = useVerification()

  return (
    <div id='top' ref={rootRef} data-slot='provably' style={{ width: '100%' }} className={cn('cv-hero font-cv-sans text-cv-ink antialiased', className)}>
      <div className='cv-panel'>
        <GridLines />
        <HeroNavbar />
        <section
          aria-labelledby='cv-hero-title'
          className='relative flex flex-1 flex-col justify-center pt-10 pb-12 lg:pt-[calc(40*var(--cv-u))] lg:pb-[calc(44*var(--cv-u))]'
        >
          <div className='relative w-full'>
            <HeroCopy />
            <div className='cv-floats cv-container'>
              <StatsCard />
              <CertificateCard />
              <HeroDecor />
            </div>
          </div>
        </section>
        <StatusBadge />
      </div>
      <CredentialDialog />
      <WaveOverlay />
    </div>
  )
}

export function Provably({
  brand = EMPTY_BRAND,
  navLinks = [],
  navCta,
  copy = EMPTY_COPY,
  links = EMPTY_LINKS,
  toggle = EMPTY_TOGGLE,
  stats = EMPTY_STATS,
  certificate = EMPTY_CERTIFICATE,
  credentials = [],
  statusBadge = EMPTY_STATUS_BADGE,
  wave,
  pulses,
  autoplay,
  entrance,
  float,
  reducedMotion,
  className,
}: ProvablyProps) {
  const systemReduce = useMediaQuery('(prefers-reduced-motion: reduce)')
  const reduce = reducedMotion ?? systemReduce

  const config = useMemo<ProvablyConfig>(
    () => ({
      BRAND: brand,
      NAV_LINKS: navLinks,
      NAV_CTA: navCta,
      COPY: copy,
      LINKS: links,
      TOGGLE: toggle,
      STATS: stats,
      CERTIFICATE: certificate,
      CREDENTIALS: credentials,
      STATUS_BADGE: statusBadge,
      WAVE: { ...DEFAULT_WAVE, ...wave },
      PULSES: { ...DEFAULT_PULSES, ...pulses },
      AUTOPLAY: { ...DEFAULT_AUTOPLAY, ...autoplay },
      ENTRANCE: { ...DEFAULT_ENTRANCE, ...entrance },
      FLOAT: { ...DEFAULT_FLOAT, ...float },
      REDUCE: reduce,
    }),
    [brand, navLinks, navCta, copy, links, toggle, stats, certificate, credentials, statusBadge, wave, pulses, autoplay, entrance, float, reduce],
  )

  return (
    <ConfigContext.Provider value={config}>
      <MotionConfig reducedMotion={reducedMotion === undefined ? 'user' : reducedMotion ? 'always' : 'never'}>
        <VerificationProvider>
          <HeroLayout className={className} />
        </VerificationProvider>
      </MotionConfig>
    </ConfigContext.Provider>
  )
}

export function ProvablyHeader({
  brand = EMPTY_BRAND,
  navLinks = [],
  navCta,
  className,
}: Pick<ProvablyProps, 'brand' | 'navLinks' | 'navCta' | 'className'>) {
  const config = useMemo<ProvablyConfig>(
    () => ({
      BRAND: brand,
      NAV_LINKS: navLinks,
      NAV_CTA: navCta,
      COPY: EMPTY_COPY,
      LINKS: EMPTY_LINKS,
      TOGGLE: EMPTY_TOGGLE,
      STATS: EMPTY_STATS,
      CERTIFICATE: EMPTY_CERTIFICATE,
      CREDENTIALS: [],
      STATUS_BADGE: EMPTY_STATUS_BADGE,
      WAVE: DEFAULT_WAVE,
      PULSES: DEFAULT_PULSES,
      AUTOPLAY: DEFAULT_AUTOPLAY,
      ENTRANCE: { ...DEFAULT_ENTRANCE, nav: 0 },
      FLOAT: DEFAULT_FLOAT,
      REDUCE: true,
    }),
    [brand, navLinks, navCta],
  )

  return (
    <ConfigContext.Provider value={config}>
      <div
        data-slot='provably-header'
        style={{ width: '100%', minHeight: 'auto', display: 'block', zIndex: 40 }}
        className={cn('cv-hero font-cv-sans text-cv-ink antialiased', className)}
      >
        <div className='cv-panel' style={{ minHeight: 'auto', overflow: 'visible' }}>
          <HeroNavbar />
        </div>
      </div>
    </ConfigContext.Provider>
  )
}

export default Provably
