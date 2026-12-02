// Wedding Planner: one wedding, many functions (haldi, mehendi, sangeet, baraat, pheras, reception…).
// Each function has its own date, venue, theme and layout (a normal studio project); the guest list, budget,
// vendors, mood board and invitation are shared by all of them. Weddings live in this browser.
import { nanoid } from 'nanoid'
import type { Project } from '../types'
import { FUNCTION_INFO, FUNCTION_ORDER, ritualChecklist, runOfShow } from './weddingData'

export type FnKind = 'haldi' | 'mehendi' | 'sangeet' | 'baraat' | 'pheras' | 'reception' | 'cocktail' | 'other'
export type Rsvp = 'yes' | 'no' | 'maybe'
export type WMeal = 'veg' | 'jain' | 'non-veg'
export type Side = 'bride' | 'groom' | 'both'

export interface Task {
  id: string
  text: string
  done: boolean
}
export interface RunItem {
  id: string
  time: string // HH:MM
  text: string
}

export interface WFunction {
  id: string
  kind: FnKind
  name: string
  date: string // YYYY-MM-DD
  start: string // HH:MM
  end: string
  venue: string
  outdoor: boolean
  theme: string // theme pack id
  expected: number // guests expected before RSVPs come in
  projectId?: string // the layout, a project in this browser's library
  checklist: Task[]
  schedule: RunItem[]
  notes: string
  approval?: 'approved' | 'changes' // the couple's answer on the design
}

export interface WGuest {
  id: string
  name: string
  side: Side
  family: string
  phone: string
  pax: number // people on this invitation (guest + family)
  meal: WMeal
  vip: boolean
  invited: string[] // function ids
  rsvp: Record<string, Rsvp> // function id → answer
  stay?: string // hotel / room
  notes?: string
  review?: boolean // came in from the website without matching anyone on the list: check before counting on them
}

export const CATEGORIES = ['Venue', 'Decor', 'Catering', 'Photo & video', 'Music & DJ', 'Makeup & mehendi', 'Attire & jewellery', 'Invitations', 'Transport', 'Stay', 'Pandit & rituals', 'Gifts & favours', 'Other'] as const
export type Category = (typeof CATEGORIES)[number]

export interface BudgetLine {
  id: string
  fnId: string // a function id, or 'all' for the whole wedding
  category: Category
  item: string
  estimate: number
  actual: number
  vendorId?: string
  auto?: 'quote' // filled from the function's design quotation (updated, not typed)
}
export interface Payment {
  id: string
  label: string
  vendorId?: string
  amount: number
  due: string // YYYY-MM-DD
  paid: boolean
  paidOn?: string
}
export interface Vendor {
  id: string
  category: Category
  name: string
  contact: string
  phone: string
  email: string
  quote: number
  contract: 'none' | 'sent' | 'signed'
  fnIds: string[]
  notes: string
}

export interface Wedding {
  id: string
  version: 1
  name: string // e.g. "Diya & Aarav"
  bride: string
  groom: string
  city: string
  functions: WFunction[]
  guests: WGuest[]
  budget: { total: number; lines: BudgetLine[] }
  payments: Payment[]
  vendors: Vendor[]
  mood: { theme?: string; picks: string[]; colours: string[]; images: string[]; notes: string }
  invite: { headline: string; message: string; hosts: string; rsvpBy: string; theme: string }
  shareCode?: string // the couple's portal / wedding website link
  rsvpSince?: string // created_at of the newest website reply already merged into the guest list
  createdAt: number
  updatedAt: number
}

// ---------------------------------------------------------------- making things

const id = () => nanoid(8)
// Calendar maths in UTC: local midnight in India is the previous day in UTC, which shifted every date by one.
const addDays = (iso: string, n: number) => {
  const d = new Date(`${iso}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + n)
  return d.toISOString().slice(0, 10)
}

export function newFunction(kind: FnKind, date: string, expected: number): WFunction {
  const info = FUNCTION_INFO[kind]
  return {
    id: id(),
    kind,
    name: info.name,
    date,
    start: info.start,
    end: info.end,
    venue: '',
    outdoor: info.outdoor,
    theme: info.theme,
    expected: Math.round(expected * info.share),
    checklist: ritualChecklist(kind).map((text) => ({ id: id(), text, done: false })),
    schedule: runOfShow(kind, info.start).map(([time, text]) => ({ id: id(), time, text })),
    notes: '',
  }
}

/** A new wedding with the usual functions spread over three days, ending on the wedding day. */
export function newWedding(o: { bride: string; groom: string; city: string; date: string; guests: number; kinds?: FnKind[] }): Wedding {
  const kinds = o.kinds ?? ['haldi', 'mehendi', 'sangeet', 'baraat', 'pheras', 'reception']
  const now = Date.now()
  const functions = FUNCTION_ORDER.filter((k) => kinds.includes(k)).map((k) => newFunction(k, addDays(o.date, FUNCTION_INFO[k].day), o.guests))
  const name = [o.bride, o.groom].filter(Boolean).join(' & ') || 'Our wedding'
  return {
    id: nanoid(10),
    version: 1,
    name,
    bride: o.bride,
    groom: o.groom,
    city: o.city,
    functions,
    guests: [],
    budget: { total: 0, lines: [] },
    payments: [],
    vendors: [],
    mood: { picks: [], colours: [], images: [], notes: '' },
    invite: { headline: name, message: 'With the blessings of our families, we invite you to celebrate our wedding.', hosts: '', rsvpBy: addDays(o.date, -21), theme: 'royal' },
    createdAt: now,
    updatedAt: now,
  }
}

export const newGuest = (fnIds: string[]): WGuest => ({ id: id(), name: '', side: 'bride', family: '', phone: '', pax: 1, meal: 'veg', vip: false, invited: [...fnIds], rsvp: {} })
export const newVendor = (category: Category = 'Decor'): Vendor => ({ id: id(), category, name: '', contact: '', phone: '', email: '', quote: 0, contract: 'none', fnIds: [], notes: '' })
export const newLine = (category: Category = 'Decor', fnId = 'all'): BudgetLine => ({ id: id(), fnId, category, item: '', estimate: 0, actual: 0 })
export const newPayment = (due: string): Payment => ({ id: id(), label: '', amount: 0, due, paid: false })

// ---------------------------------------------------------------- headcounts

/** People expected at a function: confirmed + maybes, or the planner's estimate before anyone answers. */
export function headcount(w: Wedding, fn: WFunction) {
  const invited = w.guests.filter((g) => g.invited.includes(fn.id))
  const pax = (g: WGuest) => Math.max(1, g.pax || 1)
  const yes = invited.filter((g) => g.rsvp[fn.id] === 'yes').reduce((a, g) => a + pax(g), 0)
  const maybe = invited.filter((g) => g.rsvp[fn.id] === 'maybe').reduce((a, g) => a + pax(g), 0)
  const no = invited.filter((g) => g.rsvp[fn.id] === 'no').reduce((a, g) => a + pax(g), 0)
  const waiting = invited.filter((g) => !g.rsvp[fn.id]).reduce((a, g) => a + pax(g), 0)
  const invitedPax = invited.reduce((a, g) => a + pax(g), 0)
  // Plan on the estimate until the guest list is complete (at least as many people invited as expected) and a
  // third have answered; after that, on yes + maybe + 70% of those still to answer. A half-typed guest list
  // must not shrink a 400-guest reception to the dozen people entered so far.
  const answered = invitedPax ? (yes + maybe + no) / invitedPax : 0
  const complete = invitedPax >= fn.expected
  const plan = !complete || answered < 1 / 3 ? Math.max(fn.expected, yes + maybe) : Math.round(yes + maybe + waiting * 0.7)
  const meals = { veg: 0, jain: 0, 'non-veg': 0 } as Record<WMeal, number>
  for (const g of invited) if (g.rsvp[fn.id] !== 'no') meals[g.meal] += pax(g)
  return { invited: invitedPax, yes, maybe, no, waiting, plan, meals }
}

/** Catering for a function from its headcount: plates, counters and staff (Indian wedding planning norms). */
export function catering(w: Wedding, fn: WFunction) {
  const h = headcount(w, fn)
  const n = h.plan
  const buffetLines = Math.max(1, Math.ceil(n / 175)) // one double-sided buffet line serves about 150–200 guests
  const liveCounters = n < 80 ? 1 : Math.min(8, Math.ceil(n / 100) + 1)
  return {
    guests: n,
    plates: Math.ceil(n * 1.15), // spare plates for second helpings and breakage
    buffetLines,
    liveCounters,
    dessertCounters: Math.max(1, Math.ceil(n / 300)),
    drinkStations: Math.max(1, Math.ceil(n / 200)),
    servers: Math.ceil(n / 25),
    meals: h.meals,
  }
}

// ---------------------------------------------------------------- money

export function budgetTotals(w: Wedding, fnId?: string) {
  const lines = w.budget.lines.filter((l) => !fnId || l.fnId === fnId)
  const estimate = lines.reduce((a, l) => a + (l.estimate || 0), 0)
  const actual = lines.reduce((a, l) => a + (l.actual || 0), 0)
  // What the wedding will cost: each line's actual where known, else its estimate (not one or the other overall).
  const spend = lines.reduce((a, l) => a + (l.actual || l.estimate || 0), 0)
  const paid = w.payments.filter((p) => p.paid && (!fnId || lines.some((l) => l.vendorId && l.vendorId === p.vendorId))).reduce((a, p) => a + p.amount, 0)
  const byCategory = CATEGORIES.map((c) => {
    const ls = lines.filter((l) => l.category === c)
    return { category: c, estimate: ls.reduce((a, l) => a + l.estimate, 0), actual: ls.reduce((a, l) => a + l.actual, 0), spend: ls.reduce((a, l) => a + (l.actual || l.estimate), 0) }
  }).filter((r) => r.estimate || r.actual)
  return { estimate, actual, spend, paid, due: Math.max(0, spend - paid), byCategory }
}

/** Payments not yet made that fall due within `days` (or are overdue), soonest first. */
export function duePayments(w: Wedding, today = new Date().toLocaleDateString('en-CA'), days = 14) {
  const limit = addDays(today, days)
  return w.payments
    .filter((p) => !p.paid && p.due && p.due <= limit)
    .map((p) => ({ ...p, overdue: p.due < today }))
    .sort((a, b) => a.due.localeCompare(b.due))
}

/** Put a function's design quotation into the budget as its Decor line (kept up to date on each sync). */
export function syncQuoteLine(w: Wedding, fn: WFunction, total: number) {
  const l = w.budget.lines.find((x) => x.fnId === fn.id && x.auto === 'quote')
  if (l) l.estimate = Math.round(total)
  else w.budget.lines.push({ id: id(), fnId: fn.id, category: 'Decor', item: `${fn.name}: stage, decor & production (from the design)`, estimate: Math.round(total), actual: 0, auto: 'quote' })
}

// ---------------------------------------------------------------- guests into a function's seating plan

const MEAL: Record<WMeal, Project['guests'][number]['meal']> = { veg: 'veg', jain: 'jain', 'non-veg': 'non-veg' }

/**
 * The function's seating plan gets everyone invited who hasn't said no (one row per person on the invitation),
 * keeping table assignments already made. Returns the new guest list.
 */
export function guestsFor(w: Wedding, fn: WFunction, existing: Project['guests']): Project['guests'] {
  const seated = new Map(existing.map((g) => [g.id, g.tableId]))
  const out: Project['guests'] = []
  for (const g of w.guests) {
    if (!g.invited.includes(fn.id) || g.rsvp[fn.id] === 'no' || !g.name.trim()) continue
    const n = Math.max(1, g.pax || 1)
    for (let i = 0; i < n; i++) {
      const gid = i ? `${g.id}-${i}` : g.id
      out.push({ id: gid, name: i ? `${g.name} +${i}` : g.name, group: g.family || (g.side === 'groom' ? "Groom's side" : g.side === 'bride' ? "Bride's side" : 'Family'), meal: MEAL[g.meal], vip: g.vip, tableId: seated.get(gid) })
    }
  }
  return out
}

/** Guest list from pasted spreadsheet rows: name, phone, side, family, people, meal (any order of the last ones). */
export function parseGuests(text: string, fnIds: string[]): WGuest[] {
  const out: WGuest[] = []
  for (const raw of text.split(/\r?\n/)) {
    const cells = raw.split(/\t|,|;/).map((c) => c.trim())
    if (!cells[0] || /^name$/i.test(cells[0])) continue
    const g = newGuest(fnIds)
    g.name = cells[0]
    for (const c of cells.slice(1)) {
      const l = c.toLowerCase()
      if (/^\+?[\d\s-]{8,}$/.test(c)) g.phone = c
      else if (/bride|ladki|girl/.test(l)) g.side = 'bride'
      else if (/groom|ladka|boy/.test(l)) g.side = 'groom'
      else if (/^jain$/.test(l)) g.meal = 'jain'
      else if (/non.?veg/.test(l)) g.meal = 'non-veg'
      else if (/^veg$/.test(l)) g.meal = 'veg'
      else if (/^vip$/.test(l)) g.vip = true
      else if (/^\d{1,2}$/.test(c)) g.pax = Math.max(1, +c)
      else if (c && !g.family) g.family = c
    }
    out.push(g)
  }
  return out
}

// ---------------------------------------------------------------- storage (this browser)

const LIST = 'unifest:weddings'
const key = (wid: string) => `unifest:w:${wid}`

export interface WeddingEntry {
  id: string
  name: string
  date: string
  functions: number
  updatedAt: number
}

export function listWeddings(): WeddingEntry[] {
  try {
    return (JSON.parse(localStorage.getItem(LIST) || '[]') as WeddingEntry[]).sort((a, b) => b.updatedAt - a.updatedAt)
  } catch {
    return []
  }
}

export function readWedding(wid: string): Wedding | null {
  try {
    const raw = localStorage.getItem(key(wid))
    return raw ? (JSON.parse(raw) as Wedding) : null
  } catch {
    return null
  }
}

export function saveWedding(w: Wedding): boolean {
  try {
    w.updatedAt = Date.now()
    localStorage.setItem(key(w.id), JSON.stringify(w))
    const first = [...w.functions].sort((a, b) => a.date.localeCompare(b.date))[0]
    const e: WeddingEntry = { id: w.id, name: w.name, date: first?.date ?? '', functions: w.functions.length, updatedAt: w.updatedAt }
    localStorage.setItem(LIST, JSON.stringify([e, ...listWeddings().filter((x) => x.id !== w.id)]))
    return true
  } catch {
    return false
  }
}

export function deleteWedding(wid: string) {
  try {
    localStorage.removeItem(key(wid))
    localStorage.setItem(LIST, JSON.stringify(listWeddings().filter((x) => x.id !== wid)))
  } catch {
    /* storage blocked */
  }
}

export const inr = (n: number) => `₹${Math.round(n || 0).toLocaleString('en-IN')}`

// ---------------------------------------------------------------- online RSVPs into the guest list

export interface RsvpReply {
  id: string
  name: string
  phone: string
  pax: number
  meal: WMeal
  answers: Record<string, Rsvp>
  message: string
  created_at: string
}

const digits = (s: string) => s.replace(/\D/g, '').slice(-10)

/**
 * Merge replies from the wedding website into the guest list. Only replies newer than the last merge are used, so
 * the planner's later edits stay. A reply matches a guest by phone (last 10 digits), or by exact name when either
 * side has no phone. A matched guest only answers for functions they were invited to; their people count and
 * notes stay as the planner set them (the message is added). Someone not on the list is added for review.
 */
export function applyRsvps(w: Wedding, replies: RsvpReply[]) {
  let updated = 0
  let added = 0
  const fnIds = new Set(w.functions.map((f) => f.id))
  const fresh = [...replies].filter((r) => !w.rsvpSince || r.created_at > w.rsvpSince).sort((a, b) => a.created_at.localeCompare(b.created_at))
  for (const r of fresh) {
    const answers = Object.entries(r.answers ?? {}).filter(([k, v]) => fnIds.has(k) && ['yes', 'no', 'maybe'].includes(v)) as [string, Rsvp][]
    const phone = digits(r.phone || '')
    const name = r.name.trim().toLowerCase()
    let g = w.guests.find((x) => phone.length >= 8 && digits(x.phone) === phone) ?? w.guests.find((x) => x.name.trim().toLowerCase() === name && (!phone || digits(x.phone).length < 8))
    if (g) {
      updated++
      for (const [fid, a] of answers) if (g.invited.includes(fid)) g.rsvp[fid] = a
      g.meal = r.meal
    } else {
      g = newGuest([])
      g.name = r.name.trim()
      g.phone = r.phone
      g.pax = Math.max(1, r.pax || 1)
      g.meal = r.meal
      g.review = true
      for (const [fid, a] of answers) {
        g.invited.push(fid)
        g.rsvp[fid] = a
      }
      w.guests.push(g)
      added++
    }
    if (r.message) g.notes = [g.notes, `Website: ${r.message}`].filter(Boolean).join(' · ')
    w.rsvpSince = r.created_at
  }
  return { updated, added }
}
