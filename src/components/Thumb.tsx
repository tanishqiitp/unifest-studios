// A picture tile for a library item, rendered from its real 3D model (see workspaces/ThumbStudio).
// The 3D code loads only when the first tile is shown; pictures are kept for the rest of the session.
import { useEffect, useId, useState, type ReactNode } from 'react'
import { retryImport } from './Safe3D'

export type ThumbSpec = { type: 'decor' | 'set' | 'table'; kind: string }

const cache = new Map<string, string>()
const keyOf = (s: ThumbSpec) => `${s.type}:${s.kind}`

export function Thumb({ spec, className = '' }: { spec: ThumbSpec; className?: string }) {
  // Effects are moving particles: a still photo of them reads as nothing, so they get a drawing instead.
  if (spec.type === 'decor' && spec.kind in EFFECT_ART) return <EffectArt kind={spec.kind} className={className} />
  return <Photo spec={spec} className={className} />
}

// Gradient ids must be unique on the page, or a hidden copy of the panel breaks the visible one.
function EffectArt({ kind, className }: { kind: string; className: string }) {
  const id = useId().replace(/:/g, '')
  return (
      <div className={`thumb-tile relative aspect-[4/3] w-full overflow-hidden rounded-md ${className}`} aria-hidden>
        <svg viewBox="0 0 120 90" className="h-full w-full">
          {EFFECT_ART[kind](id)}
        </svg>
      </div>
  )
}

function Photo({ spec, className }: { spec: ThumbSpec; className: string }) {
  const key = keyOf(spec)
  const [url, setUrl] = useState(() => cache.get(key))
  useEffect(() => {
    const have = cache.get(key)
    if (have) return setUrl(have)
    setUrl(undefined)
    let live = true
    retryImport(() => import('../workspaces/ThumbStudio'))
      .then((m) => m.thumb(spec))
      .then((u) => {
        if (!u) return
        cache.set(key, u)
        if (live) setUrl(u)
      })
      .catch(() => {})
    return () => {
      live = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])
  return (
    <div className={`thumb-tile relative aspect-[4/3] w-full overflow-hidden rounded-md ${className}`} aria-hidden>
      {url ? <img src={url} alt="" draggable={false} className="h-full w-full object-contain fade-in" /> : <div className="absolute inset-0 animate-pulse bg-lift/60" />}
    </div>
  )
}

// ---------------------------------------------------------------- effect drawings

// The machine on the floor, drawn the same for every effect.
const base = (w = 14) => <rect x={60 - w / 2} y={74} width={w} height={8} rx={1.5} fill="#3a3a40" stroke="#55555c" strokeWidth={0.6} />
const rnd = (i: number) => (Math.sin(i * 12.9898) * 43758.5453) % 1
const r = (i: number) => Math.abs(rnd(i))

const EFFECT_ART: Record<string, (id: string) => ReactNode> = {
  'cold-pyro': (id) => (
    <>
      <defs>
        <radialGradient id={`cp${id}`} cx="50%" cy="100%" r="80%">
          <stop offset="0" stopColor="#fff6d0" />
          <stop offset="1" stopColor="#ffb347" stopOpacity="0" />
        </radialGradient>
      </defs>
      <path d="M54 74 L60 14 L66 74 Z" fill={`url(#cp${id})`} opacity={0.85} />
      {Array.from({ length: 46 }, (_, i) => {
        const y = 74 - r(i) * 60
        const spread = (74 - y) * 0.16
        return <circle key={i} cx={60 + (r(i + 99) - 0.5) * 2 * spread} cy={y} r={0.5 + r(i + 7) * 0.9} fill={r(i + 3) > 0.5 ? '#fff3c4' : '#ffc861'} />
      })}
      {base()}
    </>
  ),
  smoke: () => (
    <>
      {[
        [34, 66, 14],
        [50, 60, 17],
        [70, 58, 18],
        [88, 64, 14],
        [58, 46, 13],
        [78, 44, 11],
        [42, 52, 10],
      ].map(([x, y, rr], i) => (
        <circle key={i} cx={x} cy={y} r={rr} fill="#d9dbe2" opacity={0.28 + (i % 3) * 0.08} />
      ))}
      <rect x={14} y={70} width={20} height={11} rx={2} fill="#3a3a40" stroke="#55555c" strokeWidth={0.6} />
      <rect x={32} y={73} width={6} height={4} fill="#55555c" />
    </>
  ),
  'co2-jet': (id) => (
    <>
      <defs>
        <linearGradient id={`co2${id}`} x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor="#ffffff" stopOpacity={0.95} />
          <stop offset="1" stopColor="#dfeaff" stopOpacity={0} />
        </linearGradient>
      </defs>
      <path d="M57 74 C50 50 40 30 38 6 L82 6 C80 30 70 50 63 74 Z" fill={`url(#co2${id})`} />
      {base(10)}
    </>
  ),
  confetti: () => (
    <>
      {Array.from({ length: 60 }, (_, i) => {
        const a = -Math.PI / 2 + (r(i) - 0.5) * 1.9
        const d = 12 + r(i + 50) * 58
        const x = 60 + Math.cos(a) * d
        const y = 74 + Math.sin(a) * d * 0.95
        const cols = ['#ff4d9d', '#ffd60a', '#2ec4b6', '#3a86ff', '#ff7b00', '#ffffff']
        return <rect key={i} x={x} y={y} width={2.6} height={1.4} fill={cols[i % cols.length]} transform={`rotate(${r(i + 9) * 180} ${x} ${y})`} />
      })}
      <path d="M54 82 L57 66 L63 66 L66 82 Z" fill="#3a3a40" stroke="#55555c" strokeWidth={0.6} />
    </>
  ),
  flame: (id) => (
    <>
      <defs>
        <linearGradient id={`fl${id}`} x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor="#fff2b0" />
          <stop offset="0.35" stopColor="#ffb02e" />
          <stop offset="0.75" stopColor="#ff5a1a" />
          <stop offset="1" stopColor="#c81e1e" stopOpacity={0} />
        </linearGradient>
      </defs>
      <path d="M60 74 C44 62 46 44 54 32 C54 42 58 44 60 36 C62 26 58 18 64 8 C66 22 78 30 74 48 C72 58 68 66 60 74 Z" fill={`url(#fl${id})`} />
      <path d="M60 74 C54 68 54 58 58 52 C59 58 62 58 63 54 C67 60 66 68 60 74 Z" fill="#fff6cf" opacity={0.9} />
      {base()}
    </>
  ),
  firework: () => (
    <>
      {Array.from({ length: 28 }, (_, i) => {
        const a = (i / 28) * Math.PI * 2
        const x2 = 60 + Math.cos(a) * 26
        const y2 = 30 + Math.sin(a) * 22
        return <line key={i} x1={60 + Math.cos(a) * 6} y1={30 + Math.sin(a) * 5} x2={x2} y2={y2} stroke={i % 2 ? '#ffcf5a' : '#ff6fb1'} strokeWidth={1} strokeLinecap="round" />
      })}
      <circle cx={60} cy={30} r={3} fill="#fff6d8" />
      <line x1={60} y1={74} x2={60} y2={38} stroke="#ffcf5a" strokeWidth={0.8} strokeDasharray="1.5 2.5" opacity={0.7} />
      {base(8)}
    </>
  ),
  bubble: () => (
    <>
      {Array.from({ length: 16 }, (_, i) => {
        const cx = 22 + r(i) * 80
        const cy = 10 + r(i + 30) * 56
        const rr = 2.5 + r(i + 60) * 5
        return (
          <g key={i}>
            <circle cx={cx} cy={cy} r={rr} fill="#cfe8ff" fillOpacity={0.12} stroke="#d8ecff" strokeWidth={0.7} />
            <circle cx={cx - rr * 0.35} cy={cy - rr * 0.35} r={rr * 0.22} fill="#ffffff" opacity={0.8} />
          </g>
        )
      })}
      <rect x={48} y={70} width={24} height={11} rx={2} fill="#3a3a40" stroke="#55555c" strokeWidth={0.6} />
    </>
  ),
}
