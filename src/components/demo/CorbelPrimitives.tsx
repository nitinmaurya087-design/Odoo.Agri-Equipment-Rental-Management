'use client'

import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
} from 'react'
import {
  AnimatePresence,
  animate,
  motion,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useTransform,
} from 'framer-motion'
import { ArrowUp, Info } from 'lucide-react'

export type CorbelPalette = 'sage' | 'mono' | 'pastel' | 'ocean'
export type CorbelTheme = 'light' | 'dark'
export type FleetScope = 'all' | 'heavy' | 'tools'

export const EXPO: [number, number, number, number] = [0.16, 1, 0.3, 1]
export const IN_OUT: [number, number, number, number] = [0.65, 0, 0.35, 1]
export const BACK: [number, number, number, number] = [0.22, 1, 0.36, 1]

export const CORBEL_STYLE = `
.cb{
  --cb-bg:#e6ecef;--cb-mesh-a:#bcd9f2;--cb-mesh-b:#bfe6d6;--cb-mesh-c:#f6cfc7;
  --cb-glass:rgba(255,255,255,.55);--cb-glass-2:rgba(255,255,255,.72);--cb-glass-3:rgba(255,255,255,.9);--cb-rim:rgba(255,255,255,.85);
  --cb-float:#fbfcfd;--cb-surface:#fbfcfd;--cb-surface-2:rgba(255,255,255,.55);
  --cb-well:rgba(20,32,42,.06);--cb-line:rgba(20,32,42,.09);--cb-line-2:rgba(20,32,42,.16);
  --cb-shadow:0 1px 0 rgba(255,255,255,.7) inset,0 24px 48px -30px rgba(28,60,82,.3);
  --cb-shadow-pop:0 24px 60px -18px rgba(20,40,56,.34),0 2px 6px rgba(20,40,56,.08);
  --cb-text:#14202a;--cb-muted:#4c5a65;--cb-faint:#5f6d78;
  --cb-primary:#2a6f9a;--cb-primary-2:#8ec3ea;--cb-primary-ink:#1d5578;--cb-primary-soft:#d6e8f5;
  --cb-pill:#14202a;--cb-on-pill:#f3f7f8;--cb-dock:#14202a;--cb-on-dock:#f3f7f8;
  --cb-sky:#a9d2f1;--cb-mint:#a7e1ca;--cb-coral:#f6b4a3;--cb-lemon:#f1e08f;
  --cb-ocean:#1f4d6a;--cb-oc-1:#a9d2f1;--cb-oc-2:#a7e1ca;--cb-oc-3:#f1e08f;--cb-sat:1;
  --cb-c1:#2a6f9a;--cb-c2:#8ec3ea;--cb-c3:#2f9a7e;--cb-c4:#df7659;--cb-c5:#cf9426;
  --cb-hatch:rgba(42,111,154,.22);--cb-hatch-bg:rgba(42,111,154,.05);
  --cb-heat-0:#e3ebef;--cb-heat-1:#cbe1f0;--cb-heat-2:#98c5e5;--cb-heat-3:#5a9bc8;--cb-heat-4:#2a6f9a;
  --cb-up:#22735c;--cb-up-soft:#d5eee4;--cb-down:#b1412a;--cb-down-soft:#f8e1da;
  --cb-warn:#85580a;--cb-warn-soft:#f5ead2;--cb-sea:#1b6e78;--cb-sea-soft:#d3ecee;
  color-scheme:light;color:var(--cb-text);background:var(--cb-bg);
  font-family:'Geist','Urbanist','Avenir Next','Segoe UI',ui-sans-serif,system-ui,-apple-system,sans-serif;
  font-size:14px;font-weight:500;line-height:1.45;font-variant-numeric:tabular-nums;-webkit-font-smoothing:antialiased;
}
.cb[data-theme="dark"]{
  --cb-bg:#0c1216;--cb-mesh-a:rgba(70,140,200,.32);--cb-mesh-b:rgba(46,160,128,.24);--cb-mesh-c:rgba(230,120,95,.15);
  --cb-glass:rgba(255,255,255,.055);--cb-glass-2:rgba(255,255,255,.09);--cb-glass-3:#1d272e;--cb-rim:rgba(255,255,255,.08);
  --cb-float:#1a242b;--cb-surface:#172129;--cb-surface-2:rgba(255,255,255,.06);
  --cb-well:rgba(255,255,255,.065);--cb-line:rgba(255,255,255,.085);--cb-line-2:rgba(255,255,255,.16);
  --cb-shadow:0 1px 0 rgba(255,255,255,.05) inset,0 24px 48px -30px rgba(0,0,0,.7);
  --cb-shadow-pop:0 24px 60px -18px rgba(0,0,0,.7),0 0 0 1px rgba(255,255,255,.08);
  --cb-text:#e8eef1;--cb-muted:#a7b3bb;--cb-faint:#8d9aa3;
  --cb-primary:#79b6e3;--cb-primary-2:#a9d2f1;--cb-primary-ink:#a9d2f1;--cb-primary-soft:rgba(121,182,227,.15);
  --cb-pill:#e8eef1;--cb-on-pill:#0f171c;--cb-dock:rgba(255,255,255,.08);--cb-on-dock:#e8eef1;--cb-ocean:#24597a;
  --cb-c1:#79b6e3;--cb-c2:#b8daf3;--cb-c3:#5fcaa8;--cb-c4:#f09a82;--cb-c5:#e7b552;
  --cb-hatch:rgba(140,195,235,.26);--cb-hatch-bg:rgba(140,195,235,.06);
  --cb-heat-0:#172128;--cb-heat-1:#1d3a50;--cb-heat-2:#27597b;--cb-heat-3:#3e83b4;--cb-heat-4:#8ec3ea;
  --cb-up:#6fd3b0;--cb-up-soft:rgba(111,211,176,.13);--cb-down:#f2937c;--cb-down-soft:rgba(242,147,124,.13);
  --cb-warn:#e8bd62;--cb-warn-soft:rgba(232,189,98,.13);--cb-sea:#6ccbd3;--cb-sea-soft:rgba(108,203,211,.13);
  color-scheme:dark;
}
.cb[data-palette="sage"]{
  --cb-bg:#e9ebe4;--cb-mesh-a:#cfe3c8;--cb-mesh-b:#e6e2c6;--cb-mesh-c:#c9e2d6;
  --cb-primary:#2f6b4f;--cb-primary-2:#9ccdb2;--cb-primary-ink:#245640;--cb-primary-soft:#dcede3;
  --cb-sky:#bfe0c4;--cb-mint:#a9dcc6;--cb-lemon:#ece2a8;--cb-coral:#e9c9a7;
  --cb-ocean:#234a3a;--cb-oc-1:#bfe0c4;--cb-oc-2:#ece2a8;--cb-oc-3:#ffffff;
  --cb-c1:#2f6b4f;--cb-c2:#9ccdb2;--cb-c3:#5c9a3e;--cb-c4:#d0864f;--cb-c5:#c79a2a;
  --cb-hatch:rgba(47,107,79,.22);--cb-hatch-bg:rgba(47,107,79,.05);
  --cb-heat-0:#e5ebe3;--cb-heat-1:#cfe5d6;--cb-heat-2:#9fcbb0;--cb-heat-3:#5f9e7c;--cb-heat-4:#2f6b4f;
}
.cb[data-palette="sage"][data-theme="dark"]{
  --cb-bg:#0c120f;--cb-mesh-a:rgba(80,160,110,.28);--cb-mesh-b:rgba(200,180,90,.14);--cb-mesh-c:rgba(60,150,130,.2);
  --cb-primary:#8fd1ad;--cb-primary-2:#b9e3c8;--cb-primary-ink:#b9e3c8;--cb-primary-soft:rgba(143,209,173,.15);--cb-ocean:#2a5845;
  --cb-c1:#8fd1ad;--cb-c2:#c9e8d3;--cb-c3:#a6d36f;--cb-c4:#f0a576;--cb-c5:#e7c159;
  --cb-hatch:rgba(150,215,175,.26);--cb-hatch-bg:rgba(150,215,175,.06);
  --cb-heat-0:#151d18;--cb-heat-1:#1d3a2b;--cb-heat-2:#295c43;--cb-heat-3:#3f8d64;--cb-heat-4:#8fd1ad;
}
.cb[data-palette="mono"]{
  --cb-bg:#efefed;--cb-mesh-a:#e1e1de;--cb-mesh-b:#f9f9f7;--cb-mesh-c:#e6e6e3;
  --cb-glass:rgba(255,255,255,.64);--cb-glass-2:rgba(255,255,255,.78);--cb-glass-3:rgba(255,255,255,.94);--cb-rim:rgba(255,255,255,.92);
  --cb-float:#fcfcfb;--cb-surface:#fcfcfb;
  --cb-well:rgba(17,17,17,.06);--cb-line:rgba(17,17,17,.09);--cb-line-2:rgba(17,17,17,.17);
  --cb-text:#121212;--cb-muted:#4f4f4c;--cb-faint:#636360;
  --cb-primary:#121212;--cb-primary-2:#a3a39e;--cb-primary-ink:#121212;--cb-primary-soft:#e4e4e1;
  --cb-pill:#121212;--cb-on-pill:#f6f6f4;--cb-dock:#121212;--cb-on-dock:#f6f6f4;
  --cb-sky:#121212;--cb-mint:#ffffff;--cb-lemon:#e2e2de;--cb-coral:#d2d2cd;
  --cb-ocean:#121212;--cb-oc-1:#ffffff;--cb-oc-2:#8e8e89;--cb-oc-3:#cfcfca;
  --cb-c1:#121212;--cb-c2:#b4b4af;--cb-c3:#6a6a66;--cb-c4:#8e8e89;--cb-c5:#c8c8c3;
  --cb-hatch:rgba(0,0,0,.16);--cb-hatch-bg:rgba(0,0,0,.035);
  --cb-heat-0:#e8e8e5;--cb-heat-1:#d0d0cc;--cb-heat-2:#a6a6a1;--cb-heat-3:#696965;--cb-heat-4:#121212;
  --cb-sat:0;
}
.cb[data-palette="mono"][data-theme="dark"]{
  --cb-bg:#0b0b0b;--cb-mesh-a:rgba(255,255,255,.05);--cb-mesh-b:rgba(255,255,255,.025);--cb-mesh-c:rgba(255,255,255,.035);
  --cb-glass:rgba(255,255,255,.045);--cb-glass-2:rgba(255,255,255,.08);--cb-glass-3:#202020;--cb-rim:rgba(255,255,255,.075);
  --cb-float:#1a1a1a;--cb-surface:#161616;
  --cb-well:rgba(255,255,255,.065);--cb-line:rgba(255,255,255,.085);--cb-line-2:rgba(255,255,255,.16);
  --cb-text:#ededeb;--cb-muted:#a9a9a5;--cb-faint:#8e8e8a;
  --cb-primary:#ededeb;--cb-primary-2:#6c6c68;--cb-primary-ink:#ffffff;--cb-primary-soft:rgba(255,255,255,.1);
  --cb-pill:#ededeb;--cb-on-pill:#111111;--cb-dock:rgba(255,255,255,.08);--cb-on-dock:#ededeb;
  --cb-sky:#f0f0ee;--cb-mint:#d6d6d2;--cb-lemon:#c2c2bd;--cb-coral:#ababa6;--cb-ocean:#222222;
  --cb-c1:#ededeb;--cb-c2:#6c6c68;--cb-c3:#a9a9a5;--cb-c4:#8e8e8a;--cb-c5:#c4c4bf;
  --cb-hatch:rgba(255,255,255,.2);--cb-hatch-bg:rgba(255,255,255,.04);
  --cb-heat-0:#1a1a1a;--cb-heat-1:#2e2e2e;--cb-heat-2:#4c4c4a;--cb-heat-3:#8a8a86;--cb-heat-4:#ededeb;
}
.cb[data-palette="ocean"]{
  --cb-bg:#e4ebf0;--cb-mesh-a:#b4d3ef;--cb-mesh-b:#b6e2e6;--cb-mesh-c:#cfe0f3;
  --cb-sky:#9fcbef;--cb-mint:#9fdce0;--cb-lemon:#cfe3f5;--cb-coral:#8fc6d6;
  --cb-ocean:#173f5f;--cb-oc-1:#9fcbef;--cb-oc-2:#9fdce0;--cb-oc-3:#ffffff;
}
.cb[data-palette="ocean"][data-theme="dark"]{
  --cb-bg:#0a1118;--cb-mesh-a:rgba(60,130,200,.34);--cb-mesh-b:rgba(40,160,170,.24);--cb-mesh-c:rgba(90,140,210,.16);
  --cb-ocean:#1e4c70;
}
.cb-muted{color:var(--cb-muted)}.cb-faint{color:var(--cb-faint)}
.cb-pane{position:relative;min-width:0;border-radius:22px;background:var(--cb-glass);box-shadow:inset 0 0 0 1px var(--cb-rim),var(--cb-shadow);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px)}
.cb-float{background:var(--cb-float);box-shadow:var(--cb-shadow-pop),inset 0 0 0 1px var(--cb-line)}
.cb-well{background:var(--cb-well)}
.cb-btn{display:inline-flex;align-items:center;justify-content:center;gap:7px;height:40px;padding:0 16px;border-radius:999px;background:var(--cb-glass-2);box-shadow:inset 0 0 0 1px var(--cb-line-2);font-weight:600;font-size:13px;white-space:nowrap;color:var(--cb-text);transition:background-color .2s,color .2s}
.cb-btn:hover{background:var(--cb-glass-3)}
.cb-btn-ink{background:var(--cb-pill);color:var(--cb-on-pill);box-shadow:none}
.cb-btn-ink:hover{background:color-mix(in srgb,var(--cb-pill) 84%,var(--cb-primary))}
.cb-delta{display:inline-flex;align-items:center;gap:2px;height:20px;padding:0 7px 0 5px;border-radius:999px;background:var(--cb-up-soft);color:var(--cb-up);font-size:11px;font-weight:700}
.cb-delta.is-down{background:var(--cb-down-soft);color:var(--cb-down)}
.cb-delta.is-down svg{transform:rotate(180deg)}
.cb-tile{
  --cb-text:#14202a;--cb-muted:rgba(20,32,42,.76);--cb-faint:rgba(20,32,42,.7);
  --cb-well:rgba(20,32,42,.08);--cb-line:rgba(20,32,42,.12);--cb-line-2:rgba(20,32,42,.2);
  --cb-surface:rgba(255,255,255,.78);--cb-up:#1b5e4a;--cb-up-soft:rgba(255,255,255,.6);--cb-down:#8f3220;--cb-down-soft:rgba(255,255,255,.6);
  --cb-primary:#14202a;--cb-primary-ink:#14202a;--cb-c1:#14202a;--cb-c2:rgba(20,32,42,.32);--cb-c3:#14202a;--cb-rim:rgba(255,255,255,.4);
  color:var(--cb-text);border-radius:22px;
}
.cb-sky{background:var(--cb-sky)}.cb-mint{background:var(--cb-mint)}.cb-lemon{background:var(--cb-lemon)}.cb-coral{background:var(--cb-coral)}
.cb-ocean,.cb[data-palette="mono"]:not([data-theme="dark"]) .cb-sky{
  --cb-text:#f3f7f8;--cb-muted:rgba(243,247,248,.8);--cb-faint:rgba(243,247,248,.72);
  --cb-well:rgba(255,255,255,.14);--cb-line:rgba(255,255,255,.16);--cb-line-2:rgba(255,255,255,.26);
  --cb-surface:var(--cb-ocean);--cb-up:#8fe3c4;--cb-up-soft:rgba(143,227,196,.18);--cb-down:#ffb3a1;--cb-down-soft:rgba(255,179,161,.18);
  --cb-primary:#f3f7f8;--cb-primary-ink:#f3f7f8;--cb-c1:var(--cb-oc-1);--cb-c2:var(--cb-oc-2);--cb-c4:var(--cb-oc-3);--cb-rim:rgba(255,255,255,.12);
  color:var(--cb-text);
}
.cb-ocean{background:var(--cb-ocean);border-radius:22px}
.cb-hatch{background:repeating-linear-gradient(-45deg,var(--cb-hatch) 0 2px,transparent 2px 7px),var(--cb-hatch-bg)}
.cb-hatch-fc{border:1.5px dashed color-mix(in srgb,var(--cb-primary) 50%,transparent);background:repeating-linear-gradient(-45deg,color-mix(in srgb,var(--cb-hatch) 55%,transparent) 0 2px,transparent 2px 7px)}
.cb-lens{background:linear-gradient(180deg,var(--cb-primary-2),var(--cb-primary) 40%,var(--cb-primary-ink));box-shadow:inset 0 1px 0 rgba(255,255,255,.35)}
.cb-lens.is-fc{background:repeating-linear-gradient(-45deg,rgba(255,255,255,.28) 0 2px,transparent 2px 7px),linear-gradient(180deg,var(--cb-primary-2),var(--cb-primary))}
.cb-tip{background:var(--cb-pill);color:var(--cb-on-pill);box-shadow:var(--cb-shadow-pop)}
.cb-tip .is-up{color:#5ee6b4}.cb-tip .is-down{color:#ff9ea2}
.cb-mesh i{position:absolute;border-radius:50%;filter:blur(64px);opacity:.9}
.cb-mesh i:nth-child(1){width:62vmax;height:62vmax;left:-18vmax;top:-24vmax;background:radial-gradient(closest-side,var(--cb-mesh-a),transparent);animation:cb-drift-a 26s ease-in-out infinite alternate}
.cb-mesh i:nth-child(2){width:70vmax;height:70vmax;right:-24vmax;bottom:-30vmax;background:radial-gradient(closest-side,var(--cb-mesh-b),transparent);animation:cb-drift-b 32s ease-in-out infinite alternate}
.cb-mesh i:nth-child(3){width:46vmax;height:46vmax;right:8vmax;top:-16vmax;background:radial-gradient(closest-side,var(--cb-mesh-c),transparent);animation:cb-drift-c 22s ease-in-out infinite alternate}
@keyframes cb-drift-a{to{transform:translate3d(8vmax,6vmax,0) scale(1.08)}}
@keyframes cb-drift-b{to{transform:translate3d(-7vmax,-5vmax,0) scale(1.1)}}
@keyframes cb-drift-c{to{transform:translate3d(-6vmax,7vmax,0) scale(.92)}}
.cb-ping::after{content:'';position:absolute;inset:-4px;border-radius:50%;border:1.5px solid currentColor;opacity:0;animation:cb-ping 2.2s cubic-bezier(.2,.6,.3,1) infinite}
@keyframes cb-ping{0%{transform:scale(.4);opacity:.9}80%,100%{transform:scale(1.5);opacity:0}}
.cb-dock-btn{position:relative;display:grid;place-items:center;width:42px;height:42px;border-radius:50%;opacity:.76;transition:opacity .2s,background-color .2s;color:var(--cb-on-dock)}
.cb-dock-btn:hover,.cb-dock-btn:focus-visible,.cb-dock-btn[aria-current="page"],.cb-dock-btn[aria-expanded="true"]{opacity:1;background:rgba(255,255,255,.14)}
.cb-dock-btn[aria-current="page"]::after{content:'';position:absolute;right:3px;top:50%;width:5px;height:5px;margin-top:-2.5px;border-radius:50%;background:var(--cb-mint)}
.cb-tipr{position:absolute;left:calc(100% + 14px);top:50%;translate:0 -50%;padding:6px 10px;border-radius:10px;background:var(--cb-float);color:var(--cb-text);box-shadow:var(--cb-shadow-pop);font-size:12px;font-weight:600;white-space:nowrap;pointer-events:none;opacity:0;transition:opacity .18s;z-index:50}
.cb-dock-btn:hover .cb-tipr,.cb-dock-btn:focus-visible .cb-tipr{opacity:1}
@media (max-width:1023.98px){
  .cb-dock-btn[aria-current="page"]::after{right:auto;left:50%;top:auto;bottom:3px;margin:0 0 0 -2.5px}
  .cb-tipr{display:none}
}
.cb-noscroll{scrollbar-width:none}.cb-noscroll::-webkit-scrollbar{display:none}
@media (prefers-reduced-motion:reduce){.cb-mesh i,.cb-ping::after{animation:none}}
`

export function fillY(v: number, max: number) {
  return (1 - Math.min(1, v / Math.max(1, max))) * 100
}

export function Count({
  value,
  format,
  duration = 1.1,
  delay = 0,
  className,
}: {
  value: number
  format: (n: number) => string
  duration?: number
  delay?: number
  className?: string
}) {
  const reduce = useReducedMotion()
  const mv = useMotionValue(value)
  const isFirst = useRef(true)
  const text = useTransform(mv, (v) => format(v))
  useEffect(() => {
    if (isFirst.current) {
      isFirst.current = false
      mv.set(value)
      return
    }
    if (reduce) {
      mv.set(value)
      return
    }
    const c = animate(mv, value, { duration: Math.min(duration, 0.7), delay: 0, ease: [0.33, 1, 0.68, 1] })
    return () => c.stop()
  }, [value, duration, delay, reduce, mv])
  return <motion.span className={className}>{text}</motion.span>
}

export function Delta({ v, points = false }: { v: number; points?: boolean }) {
  const down = v < 0
  const txt = points ? `${Math.abs(v * 100).toFixed(1)} pt` : `${Math.abs(v * 100).toFixed(1)}%`
  return (
    <span className={`cb-delta ${down ? 'is-down' : ''}`}>
      <ArrowUp size={11} strokeWidth={2.5} aria-hidden="true" />
      <span className="sr-only">{down ? 'down ' : 'up '}</span>
      {txt}
    </span>
  )
}

export function InfoDot({ text }: { text: string }) {
  return (
    <span
      className="cb-faint inline-grid place-items-center rounded-full cursor-help"
      tabIndex={0}
      role="note"
      aria-label={text}
      title={text}
    >
      <Info size={13} aria-hidden="true" />
    </span>
  )
}

export function Segmented<T extends string>({
  items,
  value,
  onChange,
  label,
  small = false,
}: {
  items: { id: T; label: string }[]
  value: T
  onChange: (v: T) => void
  label: string
  small?: boolean
}) {
  const i = Math.max(0, items.findIndex((x) => x.id === value))
  return (
    <div
      role="tablist"
      aria-label={label}
      className="cb-well relative inline-grid auto-cols-fr grid-flow-col rounded-full p-[3px]"
    >
      <span
        className="pointer-events-none absolute inset-y-[3px] left-[3px]"
        style={{ width: `calc((100% - 6px) / ${items.length})` }}
        aria-hidden="true"
      >
        <motion.span
          className="block h-full rounded-full bg-[var(--cb-glass-3)] shadow-[0_2px_8px_rgba(20,40,56,.1)]"
          initial={false}
          animate={{ x: `${i * 100}%` }}
          transition={{ duration: 0.45, ease: EXPO }}
        />
      </span>
      {items.map((it) => {
        const on = it.id === value
        return (
          <button
            key={it.id}
            type="button"
            role="tab"
            aria-selected={on}
            onClick={() => onChange(it.id)}
            className={`relative z-[1] inline-flex items-center justify-center whitespace-nowrap rounded-full font-semibold transition-colors ${
              small ? 'h-7 px-3 text-xs' : 'h-8 px-3.5 text-[12.5px]'
            } ${on ? 'text-[var(--cb-text)]' : 'cb-muted hover:text-[var(--cb-text)]'}`}
          >
            {it.label}
          </button>
        )
      })}
    </div>
  )
}

export interface PillNavItem {
  href: string
  label: string
  count?: number
}

export function PillNavTabs({
  items,
  activeHref,
  onSelect,
  label,
}: {
  items: PillNavItem[]
  activeHref: string
  onSelect: (href: string) => void
  label: string
}) {
  const track = useRef<HTMLDivElement>(null)
  const l = useMotionValue(0)
  const r = useMotionValue(0)
  const t = useMotionValue(0)
  const b = useMotionValue(0)
  const op = useMotionValue(0)
  const clip = useTransform([l, r, t, b], ([a, c, d, e]) => `inset(${d}px ${c}px ${e}px ${a}px round 999px)`)
  const prev = useRef<[number, number] | null>(null)
  const reduce = useReducedMotion()

  const place = useCallback(
    (animated: boolean) => {
      const box = track.current
      if (!box) return
      const el = box.querySelector<HTMLElement>(`[data-tab="${activeHref}"]`)
      if (!el || !el.offsetWidth) {
        animate(op, 0, { duration: 0.2 })
        return
      }
      const W = box.scrollWidth
      const H = box.offsetHeight
      const L0 = el.offsetLeft
      const R0 = W - (el.offsetLeft + el.offsetWidth)
      t.set(el.offsetTop)
      b.set(H - (el.offsetTop + el.offsetHeight))
      const p = prev.current
      prev.current = [L0, R0]
      if (!animated || reduce || !p) {
        l.set(L0)
        r.set(R0)
        animate(op, 1, { duration: p || !animated ? 0 : 0.2 })
        return
      }
      animate(op, 1, { duration: 0.2 })
      const right = L0 > p[0]
      animate(l, L0, { duration: right ? 0.52 : 0.34, ease: right ? IN_OUT : BACK })
      animate(r, R0, { duration: right ? 0.34 : 0.52, ease: right ? BACK : IN_OUT })
    },
    [activeHref, reduce, l, r, t, b, op]
  )

  useLayoutEffect(() => {
    place(true)
  }, [place])

  useEffect(() => {
    const box = track.current
    if (!box) return
    const ro = new ResizeObserver(() => place(false))
    ro.observe(box)
    return () => ro.disconnect()
  }, [place])

  const row = (copy: boolean) =>
    items.map((it) => {
      const on = it.href === activeHref
      const cls = 'inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 2xl:px-3 py-1.5 text-[11px] 2xl:text-[12px] font-semibold'
      const inner = (
        <>
          {it.label}
          {typeof it.count === 'number' && it.count > 0 && (
            <span
              className={`min-w-[18px] rounded-full px-1.5 text-center text-[10px] font-bold leading-4 ${
                copy ? 'bg-white/20' : 'cb-well'
              }`}
            >
              {it.count}
            </span>
          )}
        </>
      )
      return copy ? (
        <span key={it.href} className={cls}>
          {inner}
        </span>
      ) : (
        <button
          key={it.href}
          type="button"
          data-tab={it.href}
          aria-current={on ? 'page' : undefined}
          onClick={() => onSelect(it.href)}
          className={`${cls} relative z-[1] transition-colors ${on ? '' : 'hover:bg-[var(--cb-well)]'}`}
        >
          {inner}
        </button>
      )
    })

  return (
    <nav
      aria-label={label}
      className="cb-noscroll min-w-0 max-w-full overflow-x-auto rounded-full bg-[var(--cb-glass)] shadow-[inset_0_0_0_1px_var(--cb-rim),var(--cb-shadow)] backdrop-blur-md"
    >
      <div ref={track} className="relative flex w-max gap-0.5 p-1">
        {row(false)}
        <motion.span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[2] flex gap-0.5 bg-[var(--cb-pill)] p-1 text-[var(--cb-on-pill)]"
          style={{ clipPath: clip, opacity: op }}
        >
          {row(true)}
        </motion.span>
      </div>
    </nav>
  )
}

export function RiseTitle({ text }: { text: string }) {
  const words = text.split(' ')
  const hasComplexScript = /[^\x00-\x7F]/.test(text)
  let n = 0
  return (
    <h1
      aria-label={text}
      className="text-[26px] font-semibold leading-[1.2] tracking-[-0.02em] sm:text-[32px]"
    >
      {words.map((w, wi) => (
        <span key={`${text}-${wi}`} aria-hidden="true">
          <span className="inline-block overflow-visible pb-[.1em] align-top">
            {hasComplexScript ? (
              <motion.span
                className="inline-block"
                initial={{ y: 8, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ duration: 0.35, ease: EXPO, delay: wi * 0.04 }}
              >
                {w}
              </motion.span>
            ) : (
              [...w].map((c, ci) => {
                const d = n++ * 0.012
                return (
                  <motion.span
                    key={ci}
                    className="inline-block"
                    initial={{ y: 8, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ duration: 0.35, ease: EXPO, delay: d }}
                  >
                    {c}
                  </motion.span>
                )
              })
            )}
          </span>
          {wi < words.length - 1 ? ' ' : null}
        </span>
      ))}
    </h1>
  )
}

export function Odometer({ value }: { value: number }) {
  const s = Math.round(value).toLocaleString('en-IN')
  return (
    <span className="inline-flex h-[1.3em] shrink-0 items-center overflow-hidden leading-[1.3]" aria-hidden="true">
      {[...s].map((ch, i) =>
        /\d/.test(ch) ? (
          <span key={s.length - i} className="inline-block h-[1.3em] w-[.62em] overflow-hidden text-center align-middle">
            <motion.span
              className="flex flex-col"
              initial={false}
              animate={{ y: `${-Number(ch) * 1.3}em` }}
              transition={{ duration: 0.85, ease: EXPO }}
            >
              {'0123456789'.split('').map((d) => (
                <span key={d} className="flex h-[1.3em] items-center justify-center leading-[1.3]">
                  {d}
                </span>
              ))}
            </motion.span>
          </span>
        ) : (
          <span key={`s${s.length - i}`}>{ch}</span>
        )
      )}
    </span>
  )
}

export function Land({
  i = 0,
  className = '',
  children,
  label,
}: {
  i?: number
  className?: string
  children: ReactNode
  label?: string
}) {
  return (
    <motion.section
      aria-label={label}
      className={className}
      initial={{ opacity: 0, y: 22, scale: 0.985 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.65, ease: EXPO, delay: 0.08 + i * 0.06 }}
    >
      {children}
    </motion.section>
  )
}

export function KpiTile({
  i,
  tone,
  label,
  tip,
  value,
  format,
  delta,
  points,
  more,
  onMore,
  children,
}: {
  i: number
  tone: 'sky' | 'mint' | 'lemon' | 'coral'
  label: string
  tip: string
  value: number
  format: (n: number) => string
  delta: number
  points?: boolean
  more: string
  onMore: () => void
  children: ReactNode
}) {
  return (
    <motion.article
      className={`cb-tile cb-${tone} grid min-w-0 gap-3 px-5 pb-4 pt-[18px] max-sm:gap-2 max-sm:p-3.5`}
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.55, ease: BACK, delay: 0.16 + i * 0.07 }}
      whileHover={{ y: -3, transition: { duration: 0.35, ease: BACK } }}
    >
      <h2 className="cb-muted flex items-center gap-1.5 text-[12.5px] font-semibold">
        {label} <InfoDot text={tip} />
      </h2>
      <div className="flex items-end justify-between gap-2">
        <div className="grid min-w-0 gap-1.5">
          <p className="text-[22px] sm:text-[25px] font-semibold leading-[1.1] tracking-[-0.025em] truncate">
            <Count value={value} format={format} duration={1.1} delay={0.25} />
          </p>
          <p className="cb-faint flex flex-wrap items-center gap-1.5 text-[11.5px]">
            <Delta v={delta} points={points} />
            <span className="max-sm:hidden">vs last month</span>
          </p>
        </div>
        <div className="flex h-11 w-[80px] flex-none items-end justify-end max-sm:hidden" aria-hidden="true">
          {children}
        </div>
      </div>
      <button
        type="button"
        onClick={onMore}
        className="cb-muted inline-flex w-full items-center gap-1.5 border-t border-dashed border-[var(--cb-line-2)] pt-2.5 text-left text-[12px] font-semibold underline decoration-[var(--cb-line-2)] underline-offset-[3px] hover:decoration-current"
      >
        {more}
      </button>
    </motion.article>
  )
}

export function MiniBars({ values, delay = 0.35 }: { values: number[]; delay?: number }) {
  const max = Math.max(...values, 1)
  return (
    <span className="flex h-[42px] items-stretch gap-[5px]">
      {values.map((v, i) => (
        <span key={i} className="cb-well relative w-[13px] overflow-hidden rounded-[5px]">
          <motion.span
            className="absolute inset-0 rounded-[5px]"
            style={{ background: i === values.length - 1 ? 'var(--cb-primary)' : 'var(--cb-c2)' }}
            initial={{ y: '100%' }}
            animate={{ y: `${fillY(v * 0.92, max)}%` }}
            transition={{ duration: 0.95, ease: EXPO, delay: delay + i * 0.07 }}
          />
        </span>
      ))}
    </span>
  )
}

export function Spark({ values, delay = 0.35 }: { values: number[]; delay?: number }) {
  const id = useId().replace(/:/g, '')
  const lo = Math.min(...values) * 0.9
  const hi = Math.max(...values, lo + 1)
  const xy = values.map((v, i) => [4 + i * (76 / Math.max(1, values.length - 1)), 34 - ((v - lo) / (hi - lo)) * 28] as const)
  const line = xy.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join(' ')
  const end = xy[xy.length - 1] ?? [80, 20]
  return (
    <svg viewBox="0 0 84 40" className="h-10 w-[80px] overflow-visible">
      <defs>
        <linearGradient id={`${id}g`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" style={{ stopColor: 'var(--cb-c1)', stopOpacity: 0.28 }} />
          <stop offset="1" style={{ stopColor: 'var(--cb-c1)', stopOpacity: 0 }} />
        </linearGradient>
      </defs>
      <motion.path
        d={`${line} L80 40 L4 40 Z`}
        fill={`url(#${id}g)`}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.7, delay: delay + 0.5 }}
      />
      <motion.path
        d={line}
        fill="none"
        stroke="var(--cb-c1)"
        strokeWidth={2.2}
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 1.1, ease: IN_OUT, delay }}
      />
      <motion.circle
        cx={end[0]}
        cy={end[1]}
        r={3.2}
        fill="var(--cb-surface)"
        stroke="var(--cb-c1)"
        strokeWidth={2.2}
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ duration: 0.45, ease: BACK, delay: delay + 0.95 }}
      />
    </svg>
  )
}

export function MiniRing({ share, delay = 0.35 }: { share: number; delay?: number }) {
  return (
    <span className="relative h-[46px] w-[46px]">
      <svg viewBox="0 0 44 44" className="h-full w-full -rotate-90">
        <circle cx="22" cy="22" r="17" fill="none" strokeWidth={5} stroke="var(--cb-well)" />
        <motion.circle
          cx="22"
          cy="22"
          r="17"
          fill="none"
          strokeWidth={5}
          stroke="var(--cb-c3)"
          strokeLinecap="round"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: Math.max(0, Math.min(1, share)) }}
          transition={{ duration: 1.2, ease: IN_OUT, delay }}
        />
      </svg>
      <b className="absolute inset-0 grid place-items-center text-[11px] font-semibold">
        <Count value={share * 100} format={(n) => `${Math.round(n)}%`} duration={1.1} delay={delay} />
      </b>
    </span>
  )
}

export function Equaliser({ values, delay = 0.35 }: { values: number[]; delay?: number }) {
  return (
    <span className="flex h-[42px] items-stretch gap-[3px]">
      {values.map((v, i) => (
        <span key={i} className="cb-well relative w-[5px] overflow-hidden rounded-[3px]">
          <motion.span
            className="absolute inset-0 rounded-[3px]"
            style={{ background: i === values.length - 1 ? 'var(--cb-primary)' : 'var(--cb-c2)' }}
            initial={{ y: '100%' }}
            animate={{ y: `${fillY(v, 1)}%` }}
            transition={{ duration: 0.8, ease: EXPO, delay: delay + i * 0.035 }}
          />
        </span>
      ))}
    </span>
  )
}

const TICKS = 31
const GAUGE_ARC = 'M30 125 A90 90 0 0 1 210 125'
const TICK_LINES = Array.from({ length: TICKS }, (_, i) => {
  const a = Math.PI - (i / (TICKS - 1)) * Math.PI
  const r1 = 104
  const r2 = i % 5 === 0 ? 113 : 109
  return { x1: 120 + r1 * Math.cos(a), y1: 125 - r1 * Math.sin(a), x2: 120 + r2 * Math.cos(a), y2: 125 - r2 * Math.sin(a) }
})

export function Gauge({ score, scoreD }: { score: number; scoreD: number }) {
  const id = useId().replace(/:/g, '')
  const reduce = useReducedMotion()
  const v = useMotionValue(score)
  const isFirst = useRef(true)
  useEffect(() => {
    if (isFirst.current) {
      isFirst.current = false
      v.set(score)
      return
    }
    if (reduce) {
      v.set(score)
      return
    }
    const c = animate(v, score, { duration: 0.9, ease: IN_OUT })
    return () => c.stop()
  }, [score, reduce, v])
  const len = useTransform(v, (x) => x / 100)
  const kx = useTransform(v, (x) => 120 + 90 * Math.cos(Math.PI - (x / 100) * Math.PI))
  const ky = useTransform(v, (x) => 125 - 90 * Math.sin(Math.PI - (x / 100) * Math.PI))
  const txt = useTransform(v, (x) => String(Math.round(x)))
  const [lit, setLit] = useState(() => (score > 0.5 ? Math.round((score / 100) * (TICKS - 1)) : -1))
  useMotionValueEvent(v, 'change', (x) => {
    const n = x > 0.5 ? Math.round((x / 100) * (TICKS - 1)) : -1
    setLit((p) => (p === n ? p : n))
  })
  return (
    <div className="relative mx-auto mt-0.5 w-full max-w-[290px]">
      <svg viewBox="0 0 240 136" className="block h-auto w-full overflow-visible" role="img" aria-label={`Fleet performance score ${score} of 100`}>
        <defs>
          <linearGradient id={`${id}g`} x1="0" x2="1" y1="0" y2="0">
            <stop offset="0" style={{ stopColor: 'var(--cb-c2)' }} />
            <stop offset=".55" style={{ stopColor: 'var(--cb-c1)' }} />
            <stop offset="1" style={{ stopColor: 'var(--cb-c4)' }} />
          </linearGradient>
        </defs>
        <g>
          {TICK_LINES.map((t, i) => (
            <line
              key={i}
              x1={t.x1}
              y1={t.y1}
              x2={t.x2}
              y2={t.y2}
              stroke="var(--cb-primary)"
              strokeWidth={2}
              strokeLinecap="round"
              style={{ opacity: i <= lit ? 0.9 : 0.16, transition: 'opacity .25s' }}
            />
          ))}
        </g>
        <path d={GAUGE_ARC} fill="none" stroke="var(--cb-well)" strokeWidth={16} strokeLinecap="round" />
        <motion.path d={GAUGE_ARC} fill="none" stroke={`url(#${id}g)`} strokeWidth={16} strokeLinecap="round" style={{ pathLength: len }} />
        <motion.circle r={10} cx={kx} cy={ky} fill="var(--cb-surface)" stroke="var(--cb-primary)" strokeWidth={3} />
        <motion.circle r={4} cx={kx} cy={ky} fill="var(--cb-primary)" />
      </svg>
      <div className="absolute inset-x-0 bottom-0 grid justify-items-center gap-0.5">
        <p className="flex items-center gap-1.5">
          <motion.b className="text-[34px] font-semibold leading-none tracking-[-0.035em]">{txt}</motion.b>
          <span className={`cb-delta ${scoreD < 0 ? 'is-down' : ''}`}>
            <ArrowUp size={11} strokeWidth={2.4} aria-hidden="true" />
            {scoreD >= 0 ? '+' : '−'}
            {Math.abs(scoreD)}
          </span>
        </p>
        <small className="cb-faint text-xs">of 100 points</small>
      </div>
    </div>
  )
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const DAYPARTS = ['5 AM – 9 AM', '9 AM – 1 PM', '1 PM – 5 PM', '5 PM – 9 PM']
const DAYPART_SHORT = ['5–9a', '9–1p', '1–5p', '5–9p']

const inr = (n: number) => `₹${Math.round(n).toLocaleString('en-IN')}`
const inrK = (n: number) => `₹${(n / 1000).toFixed(1)}k`

export function MonthlyRevenueLensChart({
  dataCur,
  dataPrev,
  bookingsByMonth,
}: {
  dataCur: number[]
  dataPrev: number[]
  bookingsByMonth: number[]
}) {
  const [year, setYear] = useState<'cur' | 'prev'>('cur')
  const [pinned, setPinned] = useState(11)
  const [shown, setShown] = useState(11)
  const [capKey, setCapKey] = useState(0)
  const colsRef = useRef<HTMLDivElement>(null)
  const data = year === 'cur' ? dataCur : dataPrev
  const max = Math.max(...dataCur, ...dataPrev, 100) * 1.12
  const avg = data.reduce((a, b) => a + b, 0) / data.length
  const total = data.reduce((a, b) => a + b, 0)
  const v = data[shown] ?? 0
  const yoy = year === 'cur' && dataPrev[shown] ? ((dataCur[shown] ?? 0) - dataPrev[shown]) / dataPrev[shown] : null
  const H = 230
  const barTop = (H * fillY(v, max)) / 100
  const tipY = Math.max(-10, barTop - 92)

  const nearest = (x: number) => {
    const box = colsRef.current?.getBoundingClientRect()
    if (!box || !box.width) return shown
    return Math.max(0, Math.min(11, Math.floor(((x - box.left) / box.width) * 12)))
  }

  const onKey = (i: number) => (e: ReactKeyboardEvent<HTMLButtonElement>) => {
    const n = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : -1
    if (n < 0 || n > 11) return
    e.preventDefault()
    setPinned(n)
    setShown(n)
  }

  return (
    <>
      <header className="mb-3.5 flex min-h-8 flex-wrap items-center gap-x-2.5 gap-y-1">
        <h2 className="flex items-center gap-1.5 text-[15px] font-semibold">
          Revenue <InfoDot text="Monthly rental revenue (₹). Hover or click any month to inspect." />
        </h2>
        <span className="cb-faint text-[12.5px] max-sm:order-3 max-sm:w-full">
          {inr(total)} in {year === 'cur' ? '2026' : '2025'} (GST-free)
        </span>
        <div className="ml-auto">
          <Segmented
            small
            label="Year"
            items={[{ id: 'prev', label: '2025' }, { id: 'cur', label: '2026' }]}
            value={year}
            onChange={(y) => setYear(y as 'cur' | 'prev')}
          />
        </div>
      </header>
      <div className="relative pb-7">
        <div className="relative h-[230px]">
          <div className="absolute inset-0 flex flex-col justify-between" aria-hidden="true">
            {Array.from({ length: 5 }, (_, i) => (
              <div key={i} className="relative h-0 pl-12">
                <i className="block border-t border-dashed border-[var(--cb-line-2)]" />
                <span className="cb-faint absolute left-0 -top-2 w-10 text-right text-[10.5px]">
                  {i === 4 ? '₹0' : `₹${Math.round((max * (1 - i / 4)) / 1000)}k`}
                </span>
              </div>
            ))}
          </div>

          <motion.div
            className="pointer-events-none absolute left-12 right-0 top-0 z-[2] h-0 border-t-[1.5px] border-dashed border-[var(--cb-c4)]"
            animate={{ y: H * (1 - avg / max) }}
            transition={{ duration: 0.7, ease: EXPO }}
            aria-hidden="true"
          >
            <span className="absolute -top-[21px] right-0 rounded-md bg-[var(--cb-sea-soft)] px-[7px] py-px text-[10.5px] font-semibold text-[var(--cb-sea)]">
              avg {inrK(avg)}
            </span>
          </motion.div>

          <div
            ref={colsRef}
            className="absolute inset-y-0 left-12 right-0 grid grid-cols-12"
            onPointerMove={(e) => {
              if (e.pointerType === 'mouse') {
                const i = nearest(e.clientX)
                if (i !== shown) setShown(i)
              }
            }}
            onPointerLeave={() => setShown(pinned)}
            onClick={(e) => {
              const i = nearest(e.clientX)
              setPinned(i)
              setShown(i)
              setCapKey((k) => k + 1)
            }}
          >
            <motion.div
              className="pointer-events-none absolute inset-y-0 left-0 z-[1] flex justify-center"
              style={{ width: 'calc(100% / 12)' }}
              animate={{ x: `${shown * 100}%` }}
              transition={{ duration: 0.45, ease: EXPO }}
              aria-hidden="true"
            >
              <span className="relative h-full w-[min(28px,66%)] overflow-hidden rounded-full">
                <motion.span
                  className="cb-lens absolute inset-0 rounded-full"
                  animate={{ y: `${fillY(v, max)}%` }}
                  transition={{ duration: 0.5, ease: EXPO }}
                >
                  <motion.span
                    key={capKey}
                    className="absolute left-1/2 top-[7px] -ml-[5px] h-2.5 w-2.5 rounded-full bg-white shadow-[0_0_0_4px_rgba(255,255,255,.3)]"
                    initial={{ scale: capKey ? 1.7 : 1 }}
                    animate={{ scale: 1 }}
                    transition={{ duration: 0.5, ease: BACK }}
                  />
                </motion.span>
              </span>
            </motion.div>

            {MONTHS.map((m, i) => (
              <button
                key={m}
                type="button"
                onFocus={() => setShown(i)}
                onBlur={() => setShown(pinned)}
                onKeyDown={onKey(i)}
                aria-label={`${m}: ${inr(data[i] ?? 0)}`}
                className="relative flex h-full justify-center rounded-[10px]"
              >
                <span className="relative h-full w-[min(28px,66%)] overflow-hidden rounded-full">
                  <motion.span
                    className="cb-hatch absolute inset-0 rounded-full"
                    initial={{ y: '100%' }}
                    animate={{ y: `${fillY(data[i] ?? 0, max)}%` }}
                    transition={{ duration: 0.8, ease: EXPO, delay: i * 0.03 }}
                  />
                </span>
                <span className={`absolute -bottom-[24px] text-[10.5px] ${i === shown ? 'font-semibold' : 'cb-faint'}`}>
                  {m}
                </span>
              </button>
            ))}

            <motion.div
              className="pointer-events-none absolute left-0 top-0 z-[3]"
              style={{ width: 'calc(100% / 12)' }}
              animate={{ x: `${shown * 100}%`, y: tipY }}
              transition={{ duration: 0.45, ease: EXPO }}
              aria-hidden="true"
            >
              <motion.div
                className="cb-tip absolute left-1/2 top-0 min-w-[162px] rounded-xl px-3 py-2 text-xs"
                animate={{ x: `-${10 + (shown / 11) * 80}%` }}
                transition={{ duration: 0.45, ease: EXPO }}
              >
                <p className="mb-1.5 font-semibold">
                  {MONTHS[shown]} {year === 'cur' ? '2026' : '2025'}
                </p>
                <dl className="grid gap-0.5">
                  <div className="flex justify-between gap-4">
                    <dt className="opacity-70">Revenue</dt>
                    <dd className="font-semibold">{inr(v)}</dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="opacity-70">Bookings</dt>
                    <dd className="font-semibold">{bookingsByMonth[shown] ?? 0}</dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="opacity-70">vs prev yr</dt>
                    <dd className={`font-semibold ${yoy === null ? '' : yoy >= 0 ? 'is-up' : 'is-down'}`}>
                      {yoy === null ? '—' : `${yoy >= 0 ? '+' : '−'}${Math.abs(yoy * 100).toFixed(1)}%`}
                    </dd>
                  </div>
                </dl>
              </motion.div>
            </motion.div>
          </div>
        </div>
      </div>
    </>
  )
}

export function FieldDemandHeatmap({ matrix }: { matrix: number[][] }) {
  const max = Math.max(...matrix.flat(), 1)
  const level = (v: number) => (v <= 0 ? 0 : Math.max(1, Math.ceil((v / max) * 4)))
  const [hot, setHot] = useState<{ r: number; c: number; x: number; y: number } | null>(null)
  const cardRef = useRef<HTMLDivElement>(null)

  const show = (r: number, c: number, el: HTMLElement) => {
    const card = cardRef.current?.getBoundingClientRect()
    const rc = el.getBoundingClientRect()
    if (!card) return
    setHot({ r, c, x: rc.left - card.left + rc.width / 2, y: rc.top - card.top })
  }

  return (
    <div ref={cardRef} className="relative">
      <header className="mb-3.5 flex min-h-8 items-center gap-2.5">
        <h2 className="flex items-center gap-1.5 text-[15px] font-semibold">
          Field demand by time <InfoDot text="Peak equipment booking windows across the week." />
        </h2>
        <div className="cb-faint ml-auto flex items-center gap-1 text-[10.5px]" aria-hidden="true">
          <span>Low</span>
          {[0, 1, 2, 3, 4].map((l) => (
            <i key={l} className="h-3 w-3 rounded" style={{ background: `var(--cb-heat-${l})` }} />
          ))}
          <span>Peak</span>
        </div>
      </header>
      <div
        className="grid grid-cols-[88px_repeat(7,minmax(0,1fr))] items-center gap-[6px] max-md:grid-cols-[44px_repeat(7,minmax(0,1fr))]"
        onPointerLeave={() => setHot(null)}
      >
        <span />
        {DAYS.map((d) => (
          <span key={d} className="cb-faint text-center text-[11px]">
            {d}
          </span>
        ))}
        {matrix.map((row, r) => (
          <div key={r} className="contents">
            <span className="cb-faint whitespace-nowrap text-[11px]">
              <span className="max-md:hidden">{DAYPARTS[r]}</span>
              <span className="md:hidden">{DAYPART_SHORT[r]}</span>
            </span>
            {row.map((v, c) => (
              <span key={c} className="h-8 max-md:h-6" onPointerEnter={(e) => show(r, c, e.currentTarget)}>
                <motion.i
                  className="block h-full rounded-[9px]"
                  style={{
                    background: `var(--cb-heat-${level(v)})`,
                    boxShadow:
                      hot && hot.r === r && hot.c === c
                        ? '0 0 0 2px var(--cb-surface), 0 0 0 3.5px var(--cb-primary)'
                        : undefined,
                    transition: 'background-color .3s, box-shadow .2s',
                  }}
                  initial={{ scale: 0.4, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ duration: 0.55, ease: BACK, delay: 0.1 + (r * 7 + c) * 0.02 }}
                />
              </span>
            ))}
          </div>
        ))}
      </div>
      <AnimatePresence>
        {hot && (
          <motion.div
            className="cb-tip pointer-events-none absolute left-0 top-0 z-[4] grid gap-px whitespace-nowrap rounded-[10px] px-3 py-1.5 text-xs"
            initial={{ opacity: 0, scale: 0.94, x: hot.x, y: hot.y - 48 }}
            animate={{ opacity: 1, scale: 1, x: hot.x, y: hot.y - 48 }}
            exit={{ opacity: 0, scale: 0.94 }}
            transition={{ duration: 0.25, ease: BACK }}
            style={{ translateX: '-50%' }}
          >
            <b className="font-semibold">{matrix[hot.r]?.[hot.c] ?? 0} bookings</b>
            <span className="opacity-70">
              {DAYS[hot.c]}, {DAYPARTS[hot.r]}
            </span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

export function StatusDonut({
  title,
  total,
  parts,
}: {
  title: string
  total: number
  parts: { label: string; value: number }[]
}) {
  const [focus, setFocus] = useState(-1)
  const safeTotal = Math.max(1, total)
  const segs = parts.reduce<{ start: number; len: number }[]>((acc, p) => {
    const start = acc.length > 0 ? acc[acc.length - 1].start + acc[acc.length - 1].len : 0
    acc.push({ start, len: (p.value / safeTotal) * 100 })
    return acc
  }, [])
  const big = parts.reduce((b, p, j) => (p.value > (parts[b]?.value ?? 0) ? j : b), 0)
  const k = focus < 0 ? big : focus
  const p = parts[k]
  const GAP = 1.6

  return (
    <>
      <header className="mb-3.5 flex min-h-8 items-center">
        <h2 className="flex items-center gap-1.5 text-[15px] font-semibold">
          {title} <InfoDot text="Live distribution from current fleet records." />
        </h2>
      </header>
      <div className="grid grid-cols-[minmax(0,1fr)_160px] items-center gap-4 max-sm:grid-cols-1">
        <div className="min-w-0">
          <p className="text-[26px] font-semibold leading-[1.1] tracking-[-0.025em]">
            <Count value={total} format={(n) => `${Math.round(n)} units`} duration={0.9} />
          </p>
          <p className="cb-faint mt-1 text-xs">Active fleet status</p>
          <ul className="mt-3.5 grid gap-0.5">
            {parts.map((part, i) => (
              <li key={part.label}>
                <button
                  type="button"
                  onPointerEnter={() => setFocus(i)}
                  onPointerLeave={() => setFocus(-1)}
                  onClick={() => setFocus((f) => (f === i ? -1 : i))}
                  className={`-ml-2 flex w-full items-center gap-2.5 rounded-[9px] px-2 py-1.5 transition hover:bg-[var(--cb-well)] ${
                    focus >= 0 && focus !== i ? 'opacity-45' : ''
                  }`}
                >
                  <i className="h-2.5 w-2.5 flex-none rounded-[3px]" style={{ background: `var(--cb-c${(i % 5) + 1})` }} />
                  <span className="cb-muted flex-1 text-left text-[12.5px]">{part.label}</span>
                  <b className="text-[12.5px] font-semibold">{part.value}</b>
                </button>
              </li>
            ))}
          </ul>
        </div>
        <div className="relative aspect-square w-[160px] max-sm:row-start-1 max-sm:justify-self-center">
          <svg viewBox="0 0 160 160" className="block h-full w-full overflow-visible">
            <circle cx="80" cy="80" r="62" fill="none" stroke="var(--cb-well)" strokeWidth={20} />
            {segs.map((s, i) => (
              <motion.circle
                key={i}
                cx="80"
                cy="80"
                r="62"
                fill="none"
                strokeWidth={20}
                stroke={`var(--cb-c${(i % 5) + 1})`}
                className="cursor-pointer"
                onPointerEnter={() => setFocus(i)}
                onPointerLeave={() => setFocus(-1)}
                initial={{ pathLength: 0, rotate: -90 }}
                animate={{
                  pathLength: Math.max(0, s.len - GAP) / 100,
                  rotate: -90 + (s.start + GAP / 2) * 3.6,
                  opacity: focus < 0 || focus === i ? 1 : 0.3,
                  scale: focus === i ? 1.05 : 1,
                }}
                transition={{ duration: 0.7, ease: IN_OUT, delay: i * 0.12 }}
                style={{ originX: '50%', originY: '50%' } as CSSProperties}
              />
            ))}
          </svg>
          <div className="pointer-events-none absolute inset-0 grid place-content-center text-center">
            <b className="text-[24px] font-semibold leading-[1.1] tracking-[-0.03em]">
              {p ? Math.round((p.value / safeTotal) * 100) : 0}%
            </b>
            <small className="cb-faint text-[11px]">{p?.label}</small>
          </div>
        </div>
      </div>
    </>
  )
}
