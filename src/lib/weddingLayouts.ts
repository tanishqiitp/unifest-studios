// A ready layout for each wedding function, sized from its headcount: a starting point the planner then
// moves around in the studio like any other design.
import { nanoid } from 'nanoid'
import type { Decor, DecorKind, GroundItem, Project } from '../types'
import { emptyProject, generateProject } from './templates'
import { newDecor } from './decor'
import { autoLayout, newTable, TABLE_PRESETS } from './seating'
import { applyTheme } from './themes'
import { fixAddExits } from './fixes'
import { catering, headcount, type Wedding, type WFunction } from './wedding'

const r1 = (n: number) => Math.round(n * 10) / 10

function dec(p: Project, kind: DecorKind, x: number, y: number, extra: Partial<Decor> = {}) {
  const d = newDecor(kind, r1(x), r1(y), extra)
  // Small venues: keep every piece inside the walls rather than past them.
  const half = Math.max(d.w, d.d) / 2
  d.x = r1(Math.min(Math.max(half, d.x), p.venue.w - half))
  d.y = r1(Math.min(Math.max(half, d.y), p.venue.l - half))
  ;(p.decor ??= []).push(d)
  return d
}
function ground(p: Project, kind: GroundItem['kind'], x: number, y: number, w: number, h: number, label: string) {
  p.ground.push({ id: nanoid(8), kind, x: r1(x), y: r1(y), w: r1(w), h: r1(h), rotation: 0, label })
}
function deck(p: Project, x: number, y: number, w: number, l: number, h: number) {
  p.decks.push({ id: nanoid(8), x: r1(x), y: r1(y), w, l, h })
}
// Venue size for a seated crowd of n (with stage, buffet and circulation): about 1.6 m² a guest, 4:3.
function venueFor(n: number, perGuest = 1.6, min = 30) {
  const area = Math.max(min * min * 0.75, n * perGuest)
  const w = Math.max(min, Math.round(Math.sqrt(area * 0.75) / 2) * 2)
  return { w, l: Math.max(Math.round(w * 0.75), Math.round(area / w)) }
}

// Catering along one side: buffet lines, then live counters, dessert and drinks.
function cateringRow(p: Project, w: Wedding, fn: WFunction, x0: number, y0: number, along: 'x' | 'y', room: number) {
  const c = catering(w, fn)
  const items: { kind: DecorKind; label: string; len: number }[] = [
    ...Array.from({ length: c.buffetLines }, (_, i) => ({ kind: 'buffet' as DecorKind, label: `Buffet ${i + 1}`, len: 3.2 })),
    ...['Chaat', 'Dosa', 'Pasta', 'Tandoor', 'Jalebi', 'Paan', 'Pizza', 'Chinese'].slice(0, c.liveCounters).map((n) => ({ kind: 'live-counter' as DecorKind, label: `${n} live counter`, len: 2.6 })),
    ...Array.from({ length: c.dessertCounters }, () => ({ kind: 'buffet' as DecorKind, label: 'Desserts', len: 3.2 })),
    ...Array.from({ length: c.drinkStations }, () => ({ kind: 'live-counter' as DecorKind, label: 'Drinks', len: 2.6 })),
  ]
  let at = 0
  for (const it of items) {
    if (at + it.len > room) break
    const pos = at + it.len / 2
    dec(p, it.kind, along === 'x' ? x0 + pos : x0, along === 'x' ? y0 : y0 + pos, { label: it.label, rotation: along === 'x' ? 0 : 90 })
    at += it.len + 1.2
  }
}

function seated(p: Project, n: number, area: { x: number; y: number; w: number; l: number }, style: 'banquet' | 'theatre' = 'banquet') {
  const { tables } = autoLayout({ style, guests: n, area, aisle: 2 })
  p.tables.push(...tables)
}

/** The starting layout for a wedding function. */
export function functionProject(w: Wedding, fn: WFunction): Project {
  const n = Math.max(30, headcount(w, fn).plan)
  const name = `${w.name} · ${fn.name}`
  let p: Project

  switch (fn.kind) {
    case 'sangeet':
    case 'cocktail': {
      const v = venueFor(n, fn.kind === 'sangeet' ? 1.5 : 1.2, 30)
      p = generateProject({ name, eventType: fn.kind === 'sangeet' ? 'Wedding Sangeet' : 'DJ Night', audience: n, venueW: v.w, venueL: v.l + 10, outdoor: fn.outdoor })
      p.venue.l = v.l + 10
      if (fn.kind === 'cocktail') {
        p.tables.push(newTable(TABLE_PRESETS[11], p.venue.w / 2, p.venue.l - 4, 'Bar'))
        for (let i = 0; i < Math.min(6, Math.ceil(n / 40)); i++) p.tables.push(newTable(TABLE_PRESETS[8], 4 + (i % 2) * (p.venue.w - 8), p.venue.l * 0.45 + Math.floor(i / 2) * 4, `Lounge ${i + 1}`))
      } else cateringRow(p, w, fn, 2, p.venue.l - 3, 'x', p.venue.w - 4)
      break
    }

    case 'reception': {
      const v = venueFor(n, 1.7)
      p = { ...emptyProject(name), eventType: 'Wedding Sangeet' }
      p.venue = { w: v.w, l: v.l + 6 }
      const sw = Math.min(14, Math.max(8, Math.round(v.w * 0.35)))
      const sx = p.venue.w / 2 - sw / 2
      deck(p, sx, 2, sw, 5, 0.9)
      dec(p, 'flower-wall', p.venue.w / 2, 2.4, { z: 0.9, w: sw - 2, label: 'Couple backdrop' })
      dec(p, 'couple-sofa', p.venue.w / 2, 4.3, { z: 0.9, label: 'Couple sofa' })
      dec(p, 'pillar', sx + 0.6, 6.4, { z: 0.9 })
      dec(p, 'pillar', sx + sw - 0.6, 6.4, { z: 0.9 })
      dec(p, 'floral-arch', p.venue.w / 2, p.venue.l - 1.5, { label: 'Entrance' })
      // Tables in the middle; buffet down the right side, live counters down the left.
      const ax = 8
      seated(p, Math.round(n * 0.6), { x: ax, y: 10, w: p.venue.w - ax * 2, l: p.venue.l - 16 })
      cateringRow(p, w, fn, p.venue.w - 2.5, 10, 'y', p.venue.l - 16)
      for (let i = 0; i < 3; i++) dec(p, 'chandelier', p.venue.w * (0.3 + i * 0.2), p.venue.l * 0.5)
      ground(p, 'label', p.venue.w / 2 - 6, 7.5, 12, 1.5, 'Photo queue both sides of the stage')
      break
    }

    case 'pheras': {
      const v = venueFor(n, 1.1, 32)
      p = { ...emptyProject(name), eventType: 'Wedding Sangeet' }
      p.venue = { w: v.w, l: v.l + 12 }
      const cx = p.venue.w / 2
      // Mandap on a low platform, havan in the middle, seats for the couple, pandit and kanyadaan.
      deck(p, cx - 5, 3, 10, 8, 0.45)
      const m = dec(p, 'mandap', cx, 7, { z: 0.45, w: 6, d: 6, style: 'floral' } as Partial<Decor>)
      m.label = 'Mandap'
      dec(p, 'havan', cx, 7, { z: 0.45, label: 'Havan kund' })
      dec(p, 'floor-seating', cx, 9.2, { z: 0.45, w: 2.4, d: 0.9, label: 'Couple' })
      dec(p, 'floor-seating', cx, 4.8, { z: 0.45, w: 1.6, d: 0.9, rotation: 180, label: 'Pandit-ji' })
      dec(p, 'floor-seating', cx - 2.6, 7, { z: 0.45, w: 1.8, d: 0.9, rotation: 90, label: 'Kanyadaan: bride’s parents' })
      dec(p, 'floor-seating', cx + 2.6, 7, { z: 0.45, w: 1.8, d: 0.9, rotation: -90, label: 'Groom’s parents' })
      dec(p, 'kalash', cx - 3.2, 10.4, { z: 0.45 })
      dec(p, 'kalash', cx + 3.2, 10.4, { z: 0.45 })
      // Families in front, then guests in rows facing the mandap, with an aisle to it.
      ground(p, 'vip', cx - 12, 12, 24, 4, 'Families')
      seated(p, Math.round(n * 0.75), { x: 4, y: 16.5, w: p.venue.w - 8, l: p.venue.l - 26 }, 'theatre')
      dec(p, 'floral-arch', cx, p.venue.l - 6, { label: 'Aisle entrance' })
      for (let i = 0; i < 4; i++) {
        dec(p, 'pillar', cx - 2, 14 + i * 5)
        dec(p, 'pillar', cx + 2, 14 + i * 5)
      }
      ground(p, 'food', 2, p.venue.l - 4, p.venue.w - 4, 3, 'Dinner after the pheras (see Reception catering)')
      break
    }

    case 'haldi': {
      const v = venueFor(n, 1.3, 26)
      p = { ...emptyProject(name), eventType: 'Wedding Sangeet' }
      p.venue = v
      const cx = v.w / 2
      dec(p, 'flower-wall', cx, 2, { label: 'Marigold backdrop' })
      dec(p, 'floor-seating', cx, 4.5, { w: 2.4, d: 1.6, label: 'Bride / groom (haldi seat)' })
      dec(p, 'kalash', cx - 1.8, 4.5)
      dec(p, 'kalash', cx + 1.8, 4.5)
      // Baithak around three sides for the family.
      const rows = Math.min(10, Math.ceil(n / 12))
      for (let i = 0; i < rows; i++) {
        const side = i % 3
        const k = Math.floor(i / 3)
        if (side === 0) dec(p, 'floor-seating', cx - 8 - k * 3.6, 7 + k, { rotation: 90, label: 'Baithak' })
        if (side === 1) dec(p, 'floor-seating', cx + 8 + k * 3.6, 7 + k, { rotation: -90, label: 'Baithak' })
        if (side === 2) dec(p, 'floor-seating', cx - 4 + k * 3.6, 11 + k * 2.6, { rotation: 180, label: 'Baithak' })
      }
      dec(p, 'jhoola', cx + v.w * 0.32, v.l * 0.75, { label: 'Swing photo corner' })
      for (let i = 0; i < 4; i++) dec(p, 'drape', 4 + i * ((v.w - 8) / 3), 1, { label: 'Marigold drape' })
      cateringRow(p, w, fn, 3, v.l - 3, 'x', v.w - 6)
      break
    }

    case 'mehendi': {
      const v = venueFor(n, 1.5, 30)
      p = { ...emptyProject(name), eventType: 'Wedding Sangeet' }
      p.venue = v
      const cx = v.w / 2
      deck(p, cx - 4, 2, 8, 4, 0.45)
      dec(p, 'floor-seating', cx, 4, { z: 0.45, w: 3, d: 1.8, label: "Bride's mehendi seat" })
      dec(p, 'flower-wall', cx, 2.3, { z: 0.45, w: 7 })
      // Artist stations along both sides (one artist for 15–20 guests).
      const artists = Math.max(2, Math.min(14, Math.ceil(n / 18)))
      for (let i = 0; i < artists; i++) {
        const left = i % 2 === 0
        dec(p, 'mehendi-station', left ? 3 : v.w - 3, 8 + Math.floor(i / 2) * 2.4, { rotation: left ? 90 : -90, label: `Mehendi artist ${i + 1}` })
      }
      dec(p, 'jhoola', cx - 6, v.l * 0.45, { label: 'Swing' })
      dec(p, 'jhoola', cx + 6, v.l * 0.45, { label: 'Swing' })
      for (let i = 0; i < Math.min(6, Math.ceil(n / 30)); i++) p.tables.push(newTable(TABLE_PRESETS[8], cx - 7 + (i % 3) * 7, v.l * 0.62 + Math.floor(i / 3) * 4, `Lounge ${i + 1}`))
      p.tables.push(newTable(TABLE_PRESETS[9], cx, v.l * 0.3, 'Dholki & dance'))
      cateringRow(p, w, fn, 3, v.l - 3, 'x', v.w - 6)
      break
    }

    case 'baraat': {
      // The procession route up to the venue gate, the welcome (milni) at the gate and the varmala stage.
      p = { ...emptyProject(name), eventType: 'Wedding Sangeet' }
      const route = Math.min(200, 80 + Math.round(n / 10))
      p.venue = { w: 36, l: route + 30 }
      const cx = 18
      deck(p, cx - 4, 2, 8, 4, 0.9)
      dec(p, 'flower-wall', cx, 2.3, { z: 0.9, w: 7, label: 'Varmala stage' })
      dec(p, 'entrance-gate', cx, 18, { label: 'Venue gate' })
      ground(p, 'label', cx - 8, 20, 16, 4, 'Milni & aarti welcome')
      for (const dx of [-4, -2, 2, 4]) dec(p, 'cold-pyro', cx + dx, 16.5)
      ground(p, 'crowd', cx - 5, 25, 10, route - 10, 'Baraat route: ghodi, dhol, band')
      ground(p, 'label', cx - 8, p.venue.l - 6, 16, 4, 'Assembly point: safas, ghodi, band')
      ground(p, 'barricade', cx - 6, 25, 0.3, route - 10, 'Barricade')
      ground(p, 'barricade', cx + 6, 25, 0.3, route - 10, 'Barricade')
      break
    }

    default: {
      const v = venueFor(n)
      p = { ...emptyProject(name), eventType: 'Wedding Sangeet' }
      p.venue = v
      deck(p, v.w / 2 - 4, 2, 8, 4, 0.6)
      seated(p, n, { x: 4, y: 9, w: v.w - 8, l: v.l - 14 })
      cateringRow(p, w, fn, 3, v.l - 3, 'x', v.w - 6)
    }
  }

  p.id = nanoid(10)
  p.name = name
  p.audience = n
  if (!p.ground.some((g) => g.kind === 'exit')) fixAddExits.apply(p)
  applyTheme(p, fn.theme, { screens: true })
  p.updatedAt = Date.now()
  return p
}
