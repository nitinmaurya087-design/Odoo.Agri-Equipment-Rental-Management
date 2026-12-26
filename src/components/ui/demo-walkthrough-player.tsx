'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import {
  Play,
  Pause,
  SkipForward,
  LayoutDashboard,
  CalendarCheck,
  Tractor,
  FileText,
  Compass,
  ArrowRight,
  Globe,
} from 'lucide-react'

interface WalkthroughStep {
  id: string
  icon: typeof LayoutDashboard
  durationSec: number
  image: string
  href: string
  en: {
    tag: string
    title: string
    caption: string
  }
  hi: {
    tag: string
    title: string
    caption: string
  }
}

const STEPS: WalkthroughStep[] = [
  {
    id: 'dashboard',
    icon: LayoutDashboard,
    durationSec: 6,
    image: '/images/hero-tractor.jpg',
    href: '/demo',
    en: {
      tag: 'Step 1 · Overview',
      title: 'Live Fleet & Revenue Dashboard',
      caption: 'Track active bookings, monthly ₹ revenue, fleet utilization, and pending farmer dues in one clean control panel.',
    },
    hi: {
      tag: 'चरण 1 · सारांश',
      title: 'लाइव फ्लीट और कमाई डैशबोर्ड',
      caption: 'सक्रिय बुकिंग, मासिक ₹ कमाई, उपकरण उपयोग और किसानों का बकाया एक ही साफ डैशबोर्ड में तुरंत देखें।',
    },
  },
  {
    id: 'bookings',
    icon: CalendarCheck,
    durationSec: 6,
    image: '/images/rotavator.jpg',
    href: '/demo/bookings',
    en: {
      tag: 'Step 2 · Bookings',
      title: 'Conflict-Free Equipment Booking',
      caption: 'Register farmers, pick tractors or harvesters, and prevent double-booking or assigning machines under maintenance.',
    },
    hi: {
      tag: 'चरण 2 · बुकिंग',
      title: 'बिना टकराव के कृषि उपकरण बुकिंग',
      caption: 'किसान जोड़ें, ट्रैक्टर/हार्वेस्टर चुनें और डबल बुकिंग या मरम्मत में खड़ी मशीन की गलत बुकिंग अपने-आप रोकें।',
    },
  },
  {
    id: 'operations',
    icon: Tractor,
    durationSec: 6,
    image: 'https://images.unsplash.com/photo-1500937386664-56d1dfef3854?auto=format&fit=crop&w=1200&q=80',
    href: '/demo/operators',
    en: {
      tag: 'Step 3 · Field Operations',
      title: 'Operator Dispatch & Job Tracking',
      caption: 'Assign trained operators, run start → pause → resume → complete job lifecycles, and record actual field hours.',
    },
    hi: {
      tag: 'चरण 3 · खेत संचालन',
      title: 'ऑपरेटर आवंटन और कार्य ट्रैकिंग',
      caption: 'ऑपरेटर सौंपें, काम शुरू करें → रोकें → पूरा करें और खेत के असली घंटे व टिप्पणी सुरक्षित रखें।',
    },
  },
  {
    id: 'billing',
    icon: FileText,
    durationSec: 6,
    image: 'https://images.unsplash.com/photo-1592982537447-7440770cbfc9?auto=format&fit=crop&w=1200&q=80',
    href: '/demo/billing',
    en: {
      tag: 'Step 4 · Billing & PDF',
      title: 'GST-Free Invoices in English & Hindi',
      caption: 'Generate transparent ₹ invoices, record partial/full Cash & UPI payments, and print/download Hindi or English PDFs.',
    },
    hi: {
      tag: 'चरण 4 · बिलिंग और PDF',
      title: 'हिंदी और इंग्लिश में GST-मुक्त बिल',
      caption: 'साफ ₹ बिल बनाएं, नकद/UPI का आंशिक या पूरा भुगतान दर्ज करें और हिंदी या इंग्लिश PDF तुरंत डाउनलोड/प्रिंट करें।',
    },
  },
  {
    id: 'map',
    icon: Compass,
    durationSec: 6,
    image: 'https://images.unsplash.com/photo-1625246333195-78d9c38ad449?auto=format&fit=crop&w=1200&q=80',
    href: '/demo/map',
    en: {
      tag: 'Step 5 · GPS Map',
      title: '2D + 3D Satellite Fleet GPS Map',
      caption: 'Switch between Street, Satellite, Hybrid & 3D Terrain layers, view real device GPS, and track distance to any field.',
    },
    hi: {
      tag: 'चरण 5 · GPS मैप',
      title: '2D + 3D सैटेलाइट फ्लीट GPS मैप',
      caption: 'सड़क, सैटेलाइट, हाइब्रिड और 3D भू-भाग मैप बदलें, अपनी असली GPS लोकेशन देखें और किसी भी खेत की दूरी जानें।',
    },
  },
]

export function DemoWalkthroughPlayer() {
  const [videoLang, setVideoLang] = useState<'hi' | 'en'>('hi')
  const [activeIdx, setActiveIdx] = useState(0)
  const [playing, setPlaying] = useState(true)
  const [progress, setProgress] = useState(0)

  const current = STEPS[activeIdx]
  const copy = current[videoLang]
  const Icon = current.icon

  useEffect(() => {
    if (!playing) return
    const tickMs = 100
    const stepMs = current.durationSec * 1000
    const id = setInterval(() => {
      setProgress((prev) => {
        const next = prev + (tickMs / stepMs) * 100
        if (next >= 100) {
          setActiveIdx((i) => (i + 1) % STEPS.length)
          return 0
        }
        return next
      })
    }, tickMs)
    return () => clearInterval(id)
  }, [playing, activeIdx, current.durationSec])

  function selectStep(idx: number) {
    setActiveIdx(idx)
    setProgress(0)
  }

  return (
    <section
      id="demo-video"
      className="relative w-full border-y border-white/[0.07] bg-[#060a14] px-4 py-20 sm:px-6 lg:py-24"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_65%_50%_at_50%_40%,rgba(16,185,129,0.12),transparent_70%)]"
      />

      <div className="relative z-10 mx-auto max-w-5xl">
        {/* Heading + Language Toggle */}
        <div className="flex flex-col items-center justify-between gap-4 text-center sm:flex-row sm:text-left">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/35 bg-emerald-500/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-emerald-300">
              <Play className="h-3 w-3 fill-current" />
              {videoLang === 'hi' ? 'प्रोजेक्ट डेमो वीडियो' : 'Interactive Product Demo'}
            </span>
            <h2 className="mt-3 text-2xl font-bold tracking-tight text-white sm:text-4xl">
              {videoLang === 'hi'
                ? 'KrishiFleet OS कैसे उपयोग करें'
                : 'How to Use KrishiFleet OS'}
            </h2>
          </div>

          <div
            role="group"
            aria-label="Demo language"
            className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/5 p-1 text-xs font-semibold"
          >
            <Globe className="ml-2 h-3.5 w-3.5 text-emerald-400" />
            <button
              type="button"
              onClick={() => setVideoLang('hi')}
              className={`rounded-full px-3.5 py-1.5 transition ${
                videoLang === 'hi'
                  ? 'bg-emerald-500 text-slate-950'
                  : 'text-slate-300 hover:bg-white/10'
              }`}
            >
              हिंदी
            </button>
            <button
              type="button"
              onClick={() => setVideoLang('en')}
              className={`rounded-full px-3.5 py-1.5 transition ${
                videoLang === 'en'
                  ? 'bg-emerald-500 text-slate-950'
                  : 'text-slate-300 hover:bg-white/10'
              }`}
            >
              English
            </button>
          </div>
        </div>

        {/* Main Walkthrough Video Stage */}
        <div className="mt-8 overflow-hidden rounded-3xl border border-white/15 bg-[#0a101d] shadow-2xl shadow-emerald-950/30">
          <div className="relative aspect-[16/9] w-full overflow-hidden">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              key={current.id}
              src={current.image}
              alt={copy.title}
              className="h-full w-full object-cover object-center transition-transform duration-[6000ms] ease-linear scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#05080f] via-[#05080f]/45 to-[#05080f]/25" />

            {/* Top-left Step Pill */}
            <div className="absolute left-4 top-4 inline-flex items-center gap-2 rounded-full border border-white/20 bg-[#05080f]/75 px-3.5 py-1.5 text-xs font-semibold text-emerald-300 backdrop-blur-md">
              <Icon className="h-3.5 w-3.5" />
              {copy.tag}
            </div>

            {/* Bottom Caption Overlay */}
            <div className="absolute inset-x-0 bottom-0 p-5 sm:p-8">
              <h3 className="text-xl font-bold text-white sm:text-3xl">{copy.title}</h3>
              <p className="mt-2 max-w-2xl text-xs leading-relaxed text-slate-200 sm:text-base">
                {copy.caption}
              </p>

              {/* Controls Bar */}
              <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setPlaying((p) => !p)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-emerald-400 transition"
                  >
                    {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5 fill-current" />}
                    {playing
                      ? videoLang === 'hi'
                        ? 'रोकें'
                        : 'Pause'
                      : videoLang === 'hi'
                        ? 'चलाएं'
                        : 'Play'}
                  </button>
                  <button
                    type="button"
                    onClick={() => selectStep((activeIdx + 1) % STEPS.length)}
                    className="inline-flex items-center gap-1 rounded-xl border border-white/15 bg-white/10 px-3 py-2 text-xs font-medium text-white hover:bg-white/20 transition"
                    aria-label="Next step"
                  >
                    <SkipForward className="h-3.5 w-3.5" />
                    {videoLang === 'hi' ? 'अगला' : 'Next'}
                  </button>
                </div>

                <Link
                  href={current.href}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-400/40 bg-emerald-500/15 px-4 py-2 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/25 transition"
                >
                  {videoLang === 'hi' ? 'इसे लाइव खोलें' : 'Open Live'}
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>

            {/* Live Progress Bar */}
            <div className="absolute inset-x-0 bottom-0 h-1 bg-white/15">
              <div
                className="h-full bg-gradient-to-r from-emerald-400 to-cyan-400 transition-[width] duration-100 ease-linear"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>

          {/* Clickable Chapter Selector */}
          <div className="grid grid-cols-2 border-t border-white/10 bg-[#070b14] sm:grid-cols-5">
            {STEPS.map((step, idx) => {
              const active = idx === activeIdx
              const StepIcon = step.icon
              return (
                <button
                  key={step.id}
                  type="button"
                  onClick={() => selectStep(idx)}
                  className={`flex items-center gap-2 border-b sm:border-b-0 sm:border-r border-white/[0.06] px-3 py-3 text-left text-[11px] font-medium transition last:border-r-0 ${
                    active
                      ? 'bg-emerald-500/15 text-emerald-300'
                      : 'text-slate-400 hover:bg-white/[0.04] hover:text-slate-200'
                  }`}
                >
                  <StepIcon className={`h-3.5 w-3.5 shrink-0 ${active ? 'text-emerald-400' : ''}`} />
                  <span className="truncate">{step[videoLang].tag}</span>
                </button>
              )
            })}
          </div>
        </div>
      </div>
    </section>
  )
}
