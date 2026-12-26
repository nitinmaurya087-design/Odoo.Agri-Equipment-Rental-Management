'use client'

import { useEffect, useRef } from 'react'
import Link from 'next/link'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { Tractor, ArrowRight, ChevronDown } from 'lucide-react'
import { DemoWalkthroughPlayer } from '@/components/ui/demo-walkthrough-player'

export function ParallaxHero() {
  const parallaxRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger)

    const root = parallaxRef.current
    if (!root) return

    const ctx = gsap.context(() => {
      const triggerElement = root.querySelector('[data-parallax-layers]')
      if (triggerElement) {
        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: triggerElement,
            start: 'top top',
            end: 'bottom top',
            scrub: 0.35,
          },
        })

        const layers = [
          { layer: '1', yPercent: 55 },
          { layer: '2', yPercent: 35 },
          { layer: '3', yPercent: 22 },
        ]

        layers.forEach((layerObj, idx) => {
          tl.to(
            triggerElement.querySelectorAll(`[data-parallax-layer="${layerObj.layer}"]`),
            {
              yPercent: layerObj.yPercent,
              ease: 'none',
            },
            idx === 0 ? undefined : '<'
          )
        })
      }

      const brandEl = root.querySelector('[data-brand-reveal]')
      if (brandEl) {
        gsap.fromTo(
          brandEl,
          { opacity: 0, y: 40, scale: 0.96 },
          {
            opacity: 1,
            y: 0,
            scale: 1,
            duration: 0.9,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: brandEl,
              start: 'top 80%',
              toggleActions: 'play none none reverse',
            },
          }
        )
      }
    }, root)

    return () => {
      ctx.revert()
    }
  }, [])

  return (
    <div ref={parallaxRef} className="relative w-full overflow-x-clip bg-[#05080f]">
      {/* Page 1: Full-Viewport Parallax Hero (No foreground person, Krishi Fleet OS title) */}
      <section className="relative h-[100svh] min-h-[600px] w-full overflow-hidden">
        <div data-parallax-layers className="relative h-full w-full">
          {/* Layer 1: Deep atmospheric sky & farmland backdrop */}
          <img
            src="/images/hero-tractor.jpg"
            alt="Agricultural tractor operating across Indian farmland at golden hour"
            data-parallax-layer="1"
            loading="eager"
            className="absolute inset-0 h-[115%] w-full object-cover object-center will-change-transform"
          />

          {/* Layer 2: Soft atmospheric depth scrim & emerald horizon glow */}
          <div
            data-parallax-layer="2"
            aria-hidden="true"
            className="absolute inset-0 h-[115%] w-full bg-gradient-to-b from-[#05080f]/55 via-[#05080f]/25 to-[#05080f]/95 will-change-transform"
          />
          <div
            data-parallax-layer="2"
            aria-hidden="true"
            className="absolute inset-0 h-full w-full bg-[radial-gradient(ellipse_75%_45%_at_50%_40%,rgba(16,185,129,0.22),transparent_70%)] will-change-transform"
          />

          {/* Layer 3: Centered "Krishi Fleet OS" Parallax Title */}
          <div
            data-parallax-layer="3"
            className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center px-4 text-center will-change-transform"
          >
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-emerald-400/35 bg-[#05080f]/55 px-4 py-1.5 text-[11px] font-semibold uppercase tracking-[0.2em] text-emerald-300 backdrop-blur-md">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              Agricultural Equipment Rental &amp; Fleet Management
            </div>
            <h1 className="text-5xl font-bold tracking-[-0.03em] text-white drop-shadow-[0_12px_40px_rgba(0,0,0,0.65)] sm:text-7xl lg:text-[6.2rem] lg:leading-[0.98]">
              Krishi{' '}
              <span className="bg-gradient-to-r from-emerald-300 via-teal-200 to-cyan-300 bg-clip-text text-transparent">
                Fleet
              </span>{' '}
              OS
            </h1>
            <p className="mt-5 max-w-xl text-sm font-medium text-slate-200/90 drop-shadow sm:text-base">
              Modern Agricultural Equipment Rental &amp; Fleet Operations Platform
            </p>
          </div>
        </div>

        {/* Bottom fade into Page 2 + scroll cue */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-44 bg-gradient-to-t from-[#05080f] via-[#05080f]/75 to-transparent"
        />
        <a
          href="#demo-video"
          className="absolute bottom-7 left-1/2 z-30 flex -translate-x-1/2 flex-col items-center gap-1 text-[11px] font-medium uppercase tracking-[0.18em] text-slate-300/80 hover:text-emerald-300 transition-colors"
        >
          <span>Scroll</span>
          <ChevronDown className="h-4 w-4 animate-bounce text-emerald-400" />
        </a>
      </section>

      {/* Middle Section: Bilingual Hindi + English Demo Video Walkthrough */}
      <DemoWalkthroughPlayer />

      {/* Final Section: Krishi Fleet OS Tractor Logo + Explore Live Demo & Admin Sign In */}
      <section
        id="krishi-fleet-brand"
        className="relative flex min-h-[82svh] w-full items-center justify-center border-b border-white/[0.07] bg-[#05080f] px-4 py-24 sm:px-6"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_60%_50%_at_50%_50%,rgba(16,185,129,0.14),transparent_70%)]"
        />
        <div
          data-brand-reveal
          className="relative z-10 mx-auto flex max-w-4xl flex-col items-center text-center"
        >
          <div className="flex flex-col items-center justify-center gap-5 sm:flex-row sm:gap-6">
            <h2 className="text-4xl font-bold tracking-tight text-white sm:text-6xl lg:text-7xl">
              Krishi{' '}
              <span className="bg-gradient-to-r from-emerald-400 to-teal-300 bg-clip-text text-transparent">
                Fleet
              </span>
            </h2>
            <div className="flex h-20 w-20 items-center justify-center rounded-3xl bg-gradient-to-br from-emerald-400 to-teal-500 text-slate-950 shadow-[0_20px_60px_-10px_rgba(16,185,129,0.55)] sm:h-24 sm:w-24">
              <Tractor className="h-10 w-10 sm:h-12 sm:w-12" strokeWidth={2} />
            </div>
          </div>

          <p className="mt-7 max-w-2xl text-base leading-relaxed text-slate-400 sm:text-lg">
            Tractors, combine harvesters, rotavators, operators, diesel tracking, and GST-free
            farmer billing — unified in one modern operating system built for Indian agriculture.
          </p>

          <div className="mt-10 flex flex-wrap items-center justify-center gap-3.5">
            <Link
              href="/demo"
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 px-6 py-3.5 text-sm font-semibold text-slate-950 shadow-xl shadow-emerald-500/20 hover:brightness-110 transition"
            >
              Explore Live Demo <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/login"
              className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/[0.04] px-6 py-3.5 text-sm font-medium text-white hover:bg-white/[0.08] transition"
            >
              Admin Sign In
            </Link>
          </div>
        </div>
      </section>
    </div>
  )
}
