'use client'

import { useRef } from 'react'
import { useScroll, useTransform, motion } from 'framer-motion'

export interface ZoomParallaxImage {
  src: string
  alt: string
}

export function ZoomParallax({ images }: { images: ZoomParallaxImage[] }) {
  const container = useRef<HTMLDivElement>(null)
  const { scrollYProgress } = useScroll({
    target: container,
    offset: ['start start', 'end end'],
  })

  const scale4 = useTransform(scrollYProgress, [0, 1], [1, 4])
  const scale5 = useTransform(scrollYProgress, [0, 1], [1, 5])
  const scale6 = useTransform(scrollYProgress, [0, 1], [1, 6])
  const scale8 = useTransform(scrollYProgress, [0, 1], [1, 8])
  const scale9 = useTransform(scrollYProgress, [0, 1], [1, 9])
  const titleOpacity = useTransform(scrollYProgress, [0, 0.35], [1, 0])

  const scales = [scale4, scale5, scale6, scale5, scale6, scale8, scale9]

  return (
    <section
      ref={container}
      aria-label="Agricultural fleet zoom parallax showcase"
      className="relative h-[260vh] w-full bg-[#05080f]"
    >
      <div className="sticky top-0 h-screen w-full overflow-hidden">
        {/* Radial emerald spotlight */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_60%_50%_at_50%_50%,rgba(16,185,129,0.16),transparent_65%)]"
        />

        {/* Subtle centered caption that fades out as you zoom in */}
        <motion.div
          style={{ opacity: titleOpacity }}
          className="pointer-events-none absolute inset-x-0 top-12 z-20 px-4 text-center"
        >
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-emerald-400">
            Field-Ready Machinery Fleet
          </p>
          <h2 className="mt-2 text-2xl font-bold tracking-tight text-white sm:text-4xl">
            Scroll Through Modern Indian Agriculture
          </h2>
        </motion.div>

        {images.slice(0, 7).map(({ src, alt }, index) => {
          const scale = scales[index % scales.length]
          return (
            <motion.div
              key={src + index}
              style={{ scale }}
              className={`absolute top-0 flex h-full w-full items-center justify-center ${
                index === 1
                  ? '[&>div]:!-top-[28vh] [&>div]:!left-[6vw] [&>div]:!h-[28vh] [&>div]:!w-[34vw]'
                  : ''
              } ${
                index === 2
                  ? '[&>div]:!-top-[10vh] [&>div]:!-left-[26vw] [&>div]:!h-[42vh] [&>div]:!w-[20vw]'
                  : ''
              } ${
                index === 3
                  ? '[&>div]:!left-[28vw] [&>div]:!h-[24vh] [&>div]:!w-[24vw]'
                  : ''
              } ${
                index === 4
                  ? '[&>div]:!top-[28vh] [&>div]:!left-[5vw] [&>div]:!h-[24vh] [&>div]:!w-[20vw]'
                  : ''
              } ${
                index === 5
                  ? '[&>div]:!top-[27vh] [&>div]:!-left-[23vw] [&>div]:!h-[24vh] [&>div]:!w-[28vw]'
                  : ''
              } ${
                index === 6
                  ? '[&>div]:!top-[23vh] [&>div]:!left-[25vw] [&>div]:!h-[15vh] [&>div]:!w-[15vw]'
                  : ''
              }`}
            >
              <div className="relative h-[26vh] w-[26vw] overflow-hidden rounded-2xl border border-white/15 shadow-2xl">
                <img
                  src={src}
                  alt={alt}
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#05080f]/35 via-transparent to-transparent" />
              </div>
            </motion.div>
          )
        })}

        {/* Smooth edge fades */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#05080f] to-transparent"
        />
      </div>
    </section>
  )
}
