// The Wedding Planner page: one wedding with all its functions over the days, the shared guest list, budget,
// vendors, checklists, mood board, invitation and the couple's online pages. A function's layout opens in the
// studio like any design, with a link back here.
import { Fragment, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { ArrowLeft, Box, CalendarDays, ChefHat, Clapperboard, Heart, IndianRupee, ListChecks, Mail, Palette, Plus, RefreshCw, Store, Trash2, Users, Wand2, Globe } from 'lucide-react'
import { useStore } from '../store'
import { readProject, writeProject } from '../lib/library'
import { THEMES, themeById } from '../lib/themes'
import { Thumb } from '../components/Thumb'
import { Check, Modal } from '../components/ui'
import { FUNCTION_INFO, FUNCTION_ORDER, MANDAP_STYLES } from '../lib/weddingData'
import { functionProject } from '../lib/weddingLayouts'
import { budgetTotals, catering, deleteWedding, duePayments, guestsFor, headcount, inr, newFunction, newWedding, readWedding, saveWedding, syncQuoteLine, type FnKind, type Wedding, type WFunction } from '../lib/wedding'
import { designTotal } from '../lib/weddingCloud'
import { NumberField } from './fields'
import { GuestsTab } from './Guests'
import { BudgetTab, VendorsTab } from './Money'
import { ChecklistsTab, InviteTab, MoodTab } from './Extras'
import { OnlineTab } from './Online'
import type { Decor } from '../types'

export type Up = (fn: (w: Wedding) => void) => void

const TABS = [
  { id: 'plan', label: 'Functions', icon: CalendarDays },
  { id: 'guests', label: 'Guests & RSVP', icon: Users },
  { id: 'budget', label: 'Budget', icon: IndianRupee },
  { id: 'vendors', label: 'Vendors', icon: Store },
  { id: 'checklists', label: 'Checklists', icon: ListChecks },
  { id: 'mood', label: 'Mood board', icon: Palette },
  { id: 'invite', label: 'Invitation', icon: Mail },
  { id: 'online', label: 'Website & portal', icon: Globe },
] as const
type Tab = (typeof TABS)[number]['id']

const today = () => new Date().toLocaleDateString('en-CA')
export const fmtDate = (iso: string, long = false) =>
  iso ? new Date(`${iso}T00:00:00`).toLocaleDateString('en-IN', long ? { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' } : { weekday: 'short', day: 'numeric', month: 'short' }) : 'Date not set'

export function WeddingPlanner({ id }: { id: string }) {
  if (id === 'new') return <NewWedding />
  return <Planner key={id} id={id} />
}

function Planner({ id }: { id: string }) {
  const [w, setW] = useState<Wedding | null>(() => readWedding(id))
  const [tab, setTab] = useState<Tab>(() => (sessionStorage.getItem(`unifest:wtab:${id}`) as Tab) || 'plan')
  const { setUI } = useStore.getState()
  const up: Up = (fn) =>
    setW((prev) => {
      if (!prev) return prev
      const next = structuredClone(prev)
      fn(next)
      return next
    })
  // Saved a moment after the last change (typing doesn't save on every key), and straight away on leaving.
  const [saveFailed, setSaveFailed] = useState(false)
  const pending = useRef<Wedding | null>(null)
  useEffect(() => {
    if (!w) return
    pending.current = w
    const t = setTimeout(() => {
      pending.current = null
      setSaveFailed(!saveWedding(w))
    }, 400)
    return () => clearTimeout(t)
  }, [w])
  useEffect(
    () => () => {
      const last = pending.current
      if (!last) return
      // Opening a layout saves its link straight to storage as this page closes: keep those links.
      const stored = readWedding(last.id)
      for (const f of last.functions) f.projectId ||= stored?.functions.find((x) => x.id === f.id)?.projectId
      saveWedding(last)
    },
    [],
  )
  useEffect(() => {
    try {
      sessionStorage.setItem(`unifest:wtab:${id}`, tab)
    } catch {
      /* private mode */
    }
  }, [id, tab])
  // Designs change in the studio: bring their quotation totals into the budget when the planner opens.
  useEffect(() => {
    if (!w) return
    const totals = w.functions.map((f) => [f, designTotal(f.projectId)] as const).filter(([, t]) => t !== null)
    const changed = totals.some(([f, t]) => w.budget.lines.find((l) => l.fnId === f.id && l.auto === 'quote')?.estimate !== Math.round(t!))
    if (changed) up((x) => totals.forEach(([f, t]) => syncQuoteLine(x, x.functions.find((y) => y.id === f.id)!, t!)))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  if (!w)
    return (
      <div className="h-full flex flex-col items-center justify-center gap-3 text-sm text-dim">
        This wedding isn’t in this browser any more.
        <button className="btn" onClick={() => setUI({ wedding: null, home: true })}>
          Back to home
        </button>
      </div>
    )

  const dates = w.functions.map((f) => f.date).filter(Boolean).sort()
  const first = dates[0]
  const last = dates[dates.length - 1]
  const dayDiff = (iso: string) => Math.ceil((new Date(`${iso}T00:00:00`).getTime() - new Date(`${today()}T00:00:00`).getTime()) / 86400000)
  // Counting down to the first function; "Done" only once the last one is over.
  const days = first ? dayDiff(first) : null
  const over = last ? dayDiff(last) < 0 : false

  return (
    <div className="h-full flex flex-col">
      <header className="shrink-0 border-b border-line bg-ink">
        <div className="h-14 flex items-center gap-3 px-3 sm:px-5">
          <button className="btn btn-icon" title="Back to home" onClick={() => setUI({ wedding: null, home: true })}>
            <ArrowLeft size={14} />
          </button>
          <Heart size={16} className="text-pink-400 shrink-0" />
          <input className="bg-transparent font-display text-base font-semibold min-w-0 flex-1 sm:flex-none sm:w-64 rounded-md px-2 h-8 border border-transparent hover:border-line focus:border-white outline-none" value={w.name} onChange={(e) => up((x) => void (x.name = e.target.value))} aria-label="Wedding name" />
          <div className="hidden md:block text-xs text-mute">
            {first ? `${fmtDate(first)} – ${fmtDate(dates[dates.length - 1])}` : 'Set the dates'}
            {w.city && ` · ${w.city}`}
          </div>
          <div className="ml-auto flex items-center gap-2">
            {days !== null && (
              <div className="rounded-full border border-line px-3 h-7 hidden sm:flex items-center text-[11px] whitespace-nowrap">
                {over ? 'Done' : days! > 0 ? `${days} days to go` : 'Wedding days!'}
              </div>
            )}
            <button
              className="btn btn-icon"
              title="Delete this wedding"
              onClick={() => {
                if (!confirm(`Delete “${w.name}” and its plan from this browser? Function layouts stay in your projects.${w.shareCode ? ' The wedding website stays online until you delete it from your account.' : ''}`)) return
                deleteWedding(w.id)
                setUI({ wedding: null, home: true })
              }}
            >
              <Trash2 size={13} />
            </button>
          </div>
        </div>
        <nav className="flex gap-1 px-3 sm:px-5 pb-2 overflow-x-auto" aria-label="Wedding planner sections">
          {TABS.map((t) => (
            <button key={t.id} className={`h-8 px-3 rounded-lg text-xs whitespace-nowrap flex items-center gap-1.5 transition-colors ${tab === t.id ? 'bg-lift text-white font-medium' : 'text-dim hover:text-white hover:bg-lift'}`} onClick={() => setTab(t.id)}>
              <t.icon size={13} /> {t.label}
            </button>
          ))}
        </nav>
      </header>
      {saveFailed && (
        <div role="alert" className="shrink-0 bg-red-500/15 border-b border-red-500/40 text-red-200 text-xs px-4 py-2">
          Not saved: this browser’s storage is full. Remove some mood-board photos or old projects, then make any change to save again.
        </div>
      )}
      <main className="flex-1 min-h-0 overflow-y-auto">
        <div className="max-w-6xl mx-auto p-3 sm:p-6">
          {tab === 'plan' && <PlanTab w={w} up={up} />}
          {tab === 'guests' && <GuestsTab w={w} up={up} />}
          {tab === 'budget' && <BudgetTab w={w} up={up} />}
          {tab === 'vendors' && <VendorsTab w={w} up={up} />}
          {tab === 'checklists' && <ChecklistsTab w={w} up={up} />}
          {tab === 'mood' && <MoodTab w={w} up={up} />}
          {tab === 'invite' && <InviteTab w={w} up={up} />}
          {tab === 'online' && <OnlineTab w={w} up={up} />}
        </div>
      </main>
    </div>
  )
}

// ---------------------------------------------------------------- opening a function's layout in the studio

/** Open (making it first if needed) the layout of a function, with this wedding's guests in its seating plan. */
export function openFunction(w: Wedding, fn: WFunction, up: Up, workspace: 'ground' | 'viz' | 'seating' = 'ground') {
  const { setProject, setUI, notify } = useStore.getState()
  let p = fn.projectId ? readProject(fn.projectId) : null
  if (!p) {
    p = functionProject(w, fn)
    // Saved straight away: this page closes as the studio opens, so a queued state update could be lost.
    const x = structuredClone(w)
    x.functions.find((f) => f.id === fn.id)!.projectId = p.id
    saveWedding(x)
    const pid = p.id
    up((y) => void (y.functions.find((f) => f.id === fn.id)!.projectId = pid))
  }
  // The wedding's guests, plus any added by hand in this layout's seating (kept with their tables).
  const wid = new Set(w.guests.map((g) => g.id))
  p.guests = [...guestsFor(w, fn, p.guests), ...p.guests.filter((g) => !wid.has(g.id.replace(/-\d+$/, '')))]
  writeProject(p)
  setProject(p)
  useStore.temporal.getState().clear()
  setUI({ wedding: null, home: false, weddingFn: { wid: w.id, fnId: fn.id, name: `${w.name} · ${fn.name}` }, workspace, tool: 'select' })
  if (workspace === 'viz') notify('For a WhatsApp video: Record → Story 9:16. For presentations: Record → Walkthrough 16:9.')
}

// ---------------------------------------------------------------- functions and the timeline

function PlanTab({ w, up }: { w: Wedding; up: Up }) {
  const [adding, setAdding] = useState<FnKind>('other')
  const byDay = useMemo(() => {
    const m = new Map<string, WFunction[]>()
    // Undated functions go last, so the real days are numbered from Day 1.
    for (const f of [...w.functions].sort((a, b) => `${a.date || '9999'}${a.start}`.localeCompare(`${b.date || '9999'}${b.start}`))) m.set(f.date, [...(m.get(f.date) ?? []), f])
    return [...m.entries()]
  }, [w.functions])
  const guests = w.guests.reduce((a, g) => a + Math.max(1, g.pax), 0)
  const confirmed = w.guests.filter((g) => Object.values(g.rsvp).includes('yes')).reduce((a, g) => a + Math.max(1, g.pax), 0)
  const b = budgetTotals(w)
  const due = duePayments(w)
  const tasks = w.functions.flatMap((f) => f.checklist)
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Tile label="Functions" value={w.functions.length} sub={`${byDay.length} day${byDay.length === 1 ? '' : 's'}`} />
        <Tile label="Guests" value={guests} sub={`${confirmed} confirmed`} />
        <Tile label="Budget" value={inr(b.spend)} sub={b.spend ? `${inr(b.paid)} paid of ${inr(b.spend)}` : 'Not set yet'} />
        <Tile label="Checklists" value={`${tasks.filter((t) => t.done).length}/${tasks.length}`} sub="tasks done" />
      </div>
      {due.length > 0 && (
        <div className="rounded-xl border border-amber-500/40 bg-amber-500/5 p-3">
          <div className="text-xs font-semibold mb-1.5">Payments due in the next 2 weeks</div>
          {due.map((p) => (
            <div key={p.id} className="flex justify-between text-[11px] py-0.5">
              <span className={p.overdue ? 'text-red-400' : ''}>
                {p.overdue ? 'Overdue · ' : ''}
                {fmtDate(p.due)} · {p.label || w.vendors.find((v) => v.id === p.vendorId)?.name || 'Payment'}
              </span>
              <span className="mono">{inr(p.amount)}</span>
            </div>
          ))}
        </div>
      )}

      {byDay.map(([date, fns], i) => (
        <section key={date || 'none'}>
          <h2 className="font-display text-base font-semibold mb-2">
            {date ? `Day ${i + 1} · ${fmtDate(date, true)}` : 'No date yet'}
          </h2>
          <div className="grid gap-3 lg:grid-cols-2">
            {fns.map((f) => (
              <FunctionCard key={f.id} w={w} fn={f} up={up} />
            ))}
          </div>
        </section>
      ))}

      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-dashed border-line p-3">
        <span className="text-xs text-mute">Add a function:</span>
        <select className="field h-8 w-auto pr-6" value={adding} onChange={(e) => setAdding(e.target.value as FnKind)} aria-label="Function to add">
          {FUNCTION_ORDER.map((k) => (
            <option key={k} value={k}>
              {FUNCTION_INFO[k].name}
            </option>
          ))}
        </select>
        <button className="btn" onClick={() =>
            up((x) => {
              const f = newFunction(adding, x.functions.find((y) => y.kind === 'pheras')?.date || today(), Math.max(100, x.guests.reduce((a, g) => a + g.pax, 0)))
              x.functions.push(f)
              // Everyone already on the list is invited to it; untick per guest in Guests & RSVP.
              for (const g of x.guests) g.invited.push(f.id)
            })
          }>
          <Plus size={13} /> Add
        </button>
      </div>
    </div>
  )
}

function Tile({ label, value, sub }: { label: string; value: ReactNode; sub?: string }) {
  return (
    <div className="rounded-xl border border-line p-3">
      <div className="label">{label}</div>
      <div className="font-display text-xl font-semibold mt-1">{value}</div>
      {sub && <div className="text-[10px] text-mute mt-0.5">{sub}</div>}
    </div>
  )
}

function FunctionCard({ w, fn, up }: { w: Wedding; fn: WFunction; up: Up }) {
  const info = FUNCTION_INFO[fn.kind]
  const h = headcount(w, fn)
  const c = catering(w, fn)
  const set = (patch: Partial<WFunction>) => up((x) => Object.assign(x.functions.find((f) => f.id === fn.id)!, patch))
  const theme = themeById(fn.theme)
  const [edit, setEdit] = useState(false)
  // Reading a layout parses it from storage: once per card, not on every key press elsewhere on the page.
  const total = useMemo(() => designTotal(fn.projectId), [fn.projectId])
  return (
    <div className="rounded-xl border border-line overflow-hidden flex">
      <div className="w-1.5 shrink-0" style={{ background: info.colour }} />
      <div className="flex-1 p-3 space-y-2.5 min-w-0">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="font-display text-base font-semibold truncate">{fn.name}</div>
            <div className="text-[11px] text-mute">
              {fn.start}–{fn.end}
              {fn.venue ? ` · ${fn.venue}` : ' · venue not set'}
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {fn.approval && <span className={`rounded-full px-2 py-0.5 text-[10px] ${fn.approval === 'approved' ? 'bg-emerald-500/15 text-emerald-300' : 'bg-amber-500/15 text-amber-300'}`}>{fn.approval === 'approved' ? 'Couple approved' : 'Changes asked'}</span>}
            {theme && (
              <span className="flex gap-0.5" title={theme.name}>
                {theme.swatch.map((s) => (
                  <span key={s} className="h-3 w-3 rounded-full border border-black/30" style={{ background: s }} />
                ))}
              </span>
            )}
            <button className="btn h-7 px-2 text-[11px]" onClick={() => setEdit(true)}>
              Edit
            </button>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2 text-center">
          <Mini label="Planning for" value={h.plan} sub={h.invited ? `${h.yes} yes · ${h.maybe} maybe · ${h.waiting} waiting` : 'estimate'} />
          <Mini label="Plates" value={c.plates} sub={`${c.meals.veg} veg · ${c.meals.jain} jain · ${c.meals['non-veg']} non-veg`} />
          <Mini label="Design" value={total !== null ? inr(total) : '—'} sub={total !== null ? 'from the quotation' : 'no layout yet'} />
        </div>
        <div className="flex items-center gap-1.5 text-[11px] text-dim">
          <ChefHat size={12} className="shrink-0" />
          {c.buffetLines} buffet line{c.buffetLines > 1 ? 's' : ''} · {c.liveCounters} live counter{c.liveCounters > 1 ? 's' : ''} · {c.dessertCounters} dessert · {c.drinkStations} drinks · about {c.servers} servers
        </div>

        {fn.kind === 'pheras' && <MandapDesigner w={w} fn={fn} up={up} />}

        <div className="flex flex-wrap gap-1.5 pt-1">
          <button className="btn btn-primary h-8" onClick={() => openFunction(w, fn, up)}>
            <Wand2 size={13} /> {fn.projectId ? 'Open layout' : 'Create layout'}
          </button>
          <button className="btn h-8" onClick={() => openFunction(w, fn, up, 'viz')}>
            <Box size={13} /> 3D
          </button>
          <button className="btn h-8" onClick={() => openFunction(w, fn, up, 'seating')}>
            <Users size={13} /> Seating
          </button>
          <button className="btn h-8" title="Record a walkthrough video of the 3D venue" onClick={() => openFunction(w, fn, up, 'viz')}>
            <Clapperboard size={13} /> Video
          </button>
          {fn.projectId && (
            <button
              className="btn h-8"
              title="Start the layout again from the ready-made one for this function"
              onClick={() => {
                if (!confirm(`Replace the ${fn.name} layout with a fresh ready-made one? Your changes to it will be lost (the old one stays in your projects).`)) return
                const p = functionProject(w, fn)
                writeProject(p, false)
                set({ projectId: p.id })
              }}
            >
              <RefreshCw size={13} />
            </button>
          )}
        </div>
      </div>
      {edit && <EditFunction fn={fn} up={up} onClose={() => setEdit(false)} />}
    </div>
  )
}

function Mini({ label, value, sub }: { label: string; value: ReactNode; sub: string }) {
  return (
    <div className="rounded-lg bg-raised px-2 py-1.5">
      <div className="text-[9px] uppercase tracking-wider text-mute">{label}</div>
      <div className="text-sm font-semibold">{value}</div>
      <div className="text-[9px] text-mute truncate" title={sub}>
        {sub}
      </div>
    </div>
  )
}

function EditFunction({ fn, up, onClose }: { fn: WFunction; up: Up; onClose: () => void }) {
  const set = (patch: Partial<WFunction>) => up((x) => Object.assign(x.functions.find((f) => f.id === fn.id)!, patch))
  return (
    <Modal title={`${fn.name} details`} onClose={onClose}>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Name">
          <input className="field w-full" value={fn.name} onChange={(e) => set({ name: e.target.value })} />
        </Field>
        <Field label="Date">
          <input type="date" className="field w-full" value={fn.date} onChange={(e) => set({ date: e.target.value })} />
        </Field>
        <Field label="Starts">
          <input type="time" className="field w-full" value={fn.start} onChange={(e) => set({ start: e.target.value })} />
        </Field>
        <Field label="Ends">
          <input type="time" className="field w-full" value={fn.end} onChange={(e) => set({ end: e.target.value })} />
        </Field>
        <Field label="Venue" wide>
          <input className="field w-full" placeholder="e.g. Rambagh Palace lawns" value={fn.venue} onChange={(e) => set({ venue: e.target.value })} />
        </Field>
        <Field label="Guests expected (before RSVPs)">
          <NumberField label="Guests expected" className="w-full" value={fn.expected} onChange={(expected) => set({ expected })} />
        </Field>
        <Field label="Theme">
          <select className="field w-full" value={fn.theme} onChange={(e) => set({ theme: e.target.value })}>
            {THEMES.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        </Field>
        <div className="col-span-2">
          <Check label="Outdoors" checked={fn.outdoor} onChange={(outdoor) => set({ outdoor })} />
        </div>
        <Field label="Notes" wide>
          <textarea className="field w-full h-20 py-2" value={fn.notes} onChange={(e) => set({ notes: e.target.value })} />
        </Field>
      </div>
      <p className="text-[11px] text-mute mt-3">The theme and guest numbers shape the ready-made layout when you create it. An existing layout keeps its own look; change it in the studio.</p>
      <div className="flex justify-between mt-4">
        <button
          className="btn text-red-300"
          onClick={() => {
            if (!confirm(`Remove ${fn.name} from the wedding? Its layout stays in your projects.`)) return
            up((x) => {
              x.functions = x.functions.filter((f) => f.id !== fn.id)
              x.budget.lines = x.budget.lines.filter((l) => l.fnId !== fn.id || !l.auto)
              // Lines typed for this function stay in the budget, now under the whole wedding.
              for (const l of x.budget.lines) if (l.fnId === fn.id) l.fnId = 'all'
              for (const g of x.guests) g.invited = g.invited.filter((i) => i !== fn.id)
            })
            onClose()
          }}
        >
          <Trash2 size={13} /> Remove function
        </button>
        <button className="btn btn-primary" onClick={onClose}>
          Done
        </button>
      </div>
    </Modal>
  )
}

export function Field({ label, children, wide }: { label: string; children: ReactNode; wide?: boolean }) {
  return (
    <label className={`block ${wide ? 'col-span-2' : ''}`}>
      <span className="label block mb-1">{label}</span>
      {children}
    </label>
  )
}

// ---------------------------------------------------------------- mandap designer (pheras)

function MandapDesigner({ w, fn, up }: { w: Wedding; fn: WFunction; up: Up }) {
  const p = useMemo(() => (fn.projectId ? readProject(fn.projectId) : null), [fn.projectId])
  const current = (p?.decor ?? []).find((d) => d.kind === 'mandap')?.style ?? 'floral'
  const [style, setStyle] = useState<string>(current)
  const pick = (s: Decor['style']) => {
    let proj = fn.projectId ? readProject(fn.projectId) : null
    if (!proj) {
      proj = functionProject(w, fn)
      const pid = proj.id
      up((x) => void (x.functions.find((f) => f.id === fn.id)!.projectId = pid))
    }
    for (const d of proj.decor ?? []) if (d.kind === 'mandap') d.style = s
    proj.updatedAt = Date.now()
    writeProject(proj, false)
    setStyle(s ?? 'traditional')
  }
  return (
    <div>
      <div className="label mb-1.5">Mandap style</div>
      <div className="grid grid-cols-4 gap-1.5">
        {MANDAP_STYLES.map((m) => (
          <button key={m.id} className={`lib-tile ${style === m.id ? '!border-white bg-raised' : ''}`} title={m.blurb} onClick={() => pick(m.id)}>
            <Thumb spec={{ type: 'decor', kind: `mandap:${m.id}` }} />
            <span className="lib-name">{m.name}</span>
          </button>
        ))}
      </div>
      <p className="text-[10px] text-mute mt-1.5 leading-relaxed">The layout seats the couple and pandit-ji at the havan, the bride’s parents for the kanyadaan and the groom’s parents beside them, families in front and guests facing the mandap.</p>
    </div>
  )
}

// ---------------------------------------------------------------- a new wedding

function NewWedding() {
  const { setUI } = useStore.getState()
  const [f, setF] = useState({ bride: '', groom: '', city: 'Jaipur', date: '', guests: 400 })
  const [kinds, setKinds] = useState<FnKind[]>(['haldi', 'mehendi', 'sangeet', 'baraat', 'pheras', 'reception'])
  const create = () => {
    const w = newWedding({ ...f, date: f.date || new Date(Date.now() + 90 * 86400000).toLocaleDateString('en-CA'), kinds })
    saveWedding(w)
    setUI({ wedding: w.id })
  }
  return (
    <div className="h-full overflow-y-auto">
      <div className="max-w-2xl mx-auto p-4 sm:p-8">
        <button className="btn mb-6" onClick={() => setUI({ wedding: null, home: true })}>
          <ArrowLeft size={13} /> Back
        </button>
        <Heart size={22} className="text-pink-400" />
        <h1 className="font-display text-2xl font-semibold mt-2">Plan a wedding</h1>
        <p className="text-sm text-dim mt-1">Every function from haldi to the reception in one plan: one guest list, one budget, one set of vendors, and a ready layout for each function.</p>
        <div className="grid grid-cols-2 gap-3 mt-6">
          <Field label="Bride">
            <input className="field w-full" autoFocus value={f.bride} onChange={(e) => setF({ ...f, bride: e.target.value })} placeholder="Diya" />
          </Field>
          <Field label="Groom">
            <input className="field w-full" value={f.groom} onChange={(e) => setF({ ...f, groom: e.target.value })} placeholder="Aarav" />
          </Field>
          <Field label="City">
            <input className="field w-full" value={f.city} onChange={(e) => setF({ ...f, city: e.target.value })} />
          </Field>
          <Field label="Wedding day (pheras)">
            <input type="date" className="field w-full" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} />
          </Field>
          <Field label="Guests (about)">
            <NumberField label="Guests (about)" min={10} max={20000} className="w-full" value={f.guests} onChange={(guests) => setF({ ...f, guests })} />
          </Field>
        </div>
        <div className="label mt-6 mb-2">Functions</div>
        <div className="grid sm:grid-cols-2 gap-2">
          {FUNCTION_ORDER.filter((k) => k !== 'other').map((k) => (
            <Fragment key={k}>
              <label className={`rounded-xl border p-3 flex gap-3 cursor-pointer ${kinds.includes(k) ? 'border-white bg-raised' : 'border-line'}`}>
                <input type="checkbox" className="mt-0.5" checked={kinds.includes(k)} onChange={(e) => setKinds(e.target.checked ? [...kinds, k] : kinds.filter((x) => x !== k))} />
                <span>
                  <span className="text-sm font-medium flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full" style={{ background: FUNCTION_INFO[k].colour }} />
                    {FUNCTION_INFO[k].name}
                  </span>
                  <span className="text-[11px] text-mute block mt-0.5">{FUNCTION_INFO[k].blurb}</span>
                </span>
              </label>
            </Fragment>
          ))}
        </div>
        <p className="text-[11px] text-mute mt-3">Dates are spread around the wedding day the usual way (mehendi two days before, haldi and sangeet the day before, reception the day after). Change any of them later.</p>
        <button className="btn btn-primary mt-6 h-10 px-5" disabled={!kinds.length} onClick={create}>
          <Heart size={14} /> Start planning
        </button>
      </div>
    </div>
  )
}
