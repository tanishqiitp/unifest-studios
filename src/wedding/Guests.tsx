// One guest list for the whole wedding: who is invited to which function, their answers, meals and stay.
// A function's seating plan picks up everyone invited to it who hasn't said no.
import { useMemo, useState } from 'react'
import { ClipboardPaste, Download, Plus, Search, Trash2 } from 'lucide-react'
import { Modal } from '../components/ui'
import { FUNCTION_INFO } from '../lib/weddingData'
import { headcount, newGuest, parseGuests, type Rsvp, type WGuest, type Wedding } from '../lib/wedding'
import type { Up } from './WeddingPlanner'
import { NumberField } from './fields'

// Tapping a function cell steps through: not invited → invited (no answer) → yes → maybe → no → not invited.
type Cell = 'none' | 'invited' | Rsvp
const NEXT: Record<Cell, Cell> = { none: 'invited', invited: 'yes', yes: 'maybe', maybe: 'no', no: 'none' }
const CELL: Record<Cell, { text: string; cls: string }> = {
  none: { text: '—', cls: 'text-mute' },
  invited: { text: '?', cls: 'bg-lift text-dim' },
  yes: { text: 'Yes', cls: 'bg-emerald-500/20 text-emerald-300' },
  maybe: { text: 'Maybe', cls: 'bg-amber-500/20 text-amber-300' },
  no: { text: 'No', cls: 'bg-red-500/15 text-red-300' },
}

export function GuestsTab({ w, up }: { w: Wedding; up: Up }) {
  const [q, setQ] = useState('')
  const [side, setSide] = useState<'all' | WGuest['side']>('all')
  const [paste, setPaste] = useState(false)
  const fns = useMemo(() => [...w.functions].sort((a, b) => `${a.date}${a.start}`.localeCompare(`${b.date}${b.start}`)), [w.functions])
  const list = w.guests.filter((g) => (side === 'all' || g.side === side) && (!q || `${g.name} ${g.family} ${g.phone}`.toLowerCase().includes(q.toLowerCase())))
  const set = (id: string, patch: Partial<WGuest>) => up((x) => Object.assign(x.guests.find((g) => g.id === id)!, patch))
  const cellOf = (g: WGuest, fid: string): Cell => (!g.invited.includes(fid) ? 'none' : g.rsvp[fid] ?? 'invited')
  const step = (g: WGuest, fid: string) =>
    up((x) => {
      const y = x.guests.find((z) => z.id === g.id)!
      const next = NEXT[cellOf(y, fid)]
      y.invited = next === 'none' ? y.invited.filter((i) => i !== fid) : y.invited.includes(fid) ? y.invited : [...y.invited, fid]
      if (next === 'none' || next === 'invited') delete y.rsvp[fid]
      else y.rsvp[fid] = next
    })
  const csv = () => {
    const head = ['Name', 'Side', 'Family', 'Phone', 'People', 'Meal', 'VIP', 'Stay', ...fns.map((f) => f.name)]
    const rows = w.guests.map((g) => [g.name, g.side, g.family, g.phone, g.pax, g.meal, g.vip ? 'yes' : '', g.stay ?? '', ...fns.map((f) => (cellOf(g, f.id) === 'none' ? '' : cellOf(g, f.id)))])
    // The BOM tells Excel the file is UTF-8, so Hindi / Devanagari names don't turn into garbage.
    const text = '\uFEFF' + [head, ...rows].map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n')
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([text], { type: 'text/csv' }))
    a.download = `${w.name} guests.csv`
    a.click()
  }
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-2">
        {fns.map((f) => {
          const h = headcount(w, f)
          return (
            <div key={f.id} className="rounded-xl border border-line p-2.5">
              <div className="flex items-center gap-1.5 text-xs font-medium">
                <span className="h-2 w-2 rounded-full" style={{ background: FUNCTION_INFO[f.kind].colour }} />
                {f.name}
              </div>
              <div className="font-display text-lg font-semibold">{h.plan}</div>
              <div className="text-[10px] text-mute">
                {h.yes} yes · {h.maybe} maybe · {h.no} no · {h.waiting} waiting
              </div>
            </div>
          )
        })}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative">
          <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-mute" />
          <input className="field h-8 pl-8 w-52" placeholder="Search guests" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search guests" />
        </div>
        <select className="field h-8 w-auto pr-6" value={side} onChange={(e) => setSide(e.target.value as typeof side)} aria-label="Side">
          <option value="all">Both sides</option>
          <option value="bride">Bride’s side</option>
          <option value="groom">Groom’s side</option>
          <option value="both">Common</option>
        </select>
        <div className="ml-auto flex gap-1.5">
          <button className="btn h-8" onClick={() => setPaste(true)}>
            <ClipboardPaste size={13} /> Paste a list
          </button>
          <button className="btn h-8" disabled={!w.guests.length} onClick={csv}>
            <Download size={13} /> CSV
          </button>
          <button
            className="btn btn-primary h-8"
            onClick={() =>
              up((x) => {
                x.guests.unshift(newGuest(x.functions.map((f) => f.id)))
              })
            }
          >
            <Plus size={13} /> Guest
          </button>
        </div>
      </div>

      {w.guests.length === 0 ? (
        <div className="rounded-xl border border-dashed border-line p-8 text-center text-sm text-dim">
          No guests yet. Add them one by one, paste a list from Excel or WhatsApp, or share the wedding website so guests answer online (Website & portal).
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-line">
          <table className="w-full text-xs min-w-[860px]">
            <thead className="bg-raised text-[10px] uppercase tracking-wider text-mute">
              <tr>
                <th className="text-left p-2 sticky left-0 z-10 bg-raised">Name</th>
                <th className="text-left p-2">Side</th>
                <th className="text-left p-2">Family</th>
                <th className="text-left p-2">Phone</th>
                <th className="p-2">People</th>
                <th className="p-2">Meal</th>
                <th className="p-2">VIP</th>
                {fns.map((f) => (
                  <th key={f.id} className="p-2 whitespace-nowrap">
                    {f.name}
                  </th>
                ))}
                <th className="text-left p-2">Stay</th>
                <th />
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {list.map((g) => (
                <tr key={g.id}>
                  <td className="p-1 sticky left-0 z-10 bg-ink">
                    <input className="field h-7 w-36" value={g.name} placeholder="Name" onChange={(e) => set(g.id, { name: e.target.value })} aria-label="Guest name" />
                    {g.review && (
                      <button className="block mt-0.5 text-[10px] text-amber-300 underline underline-offset-2" title="Replied on the website but wasn't on your list. Check the name and which functions they're invited to, then tap to confirm." onClick={() => set(g.id, { review: undefined })}>
                        From website: check
                      </button>
                    )}
                  </td>
                  <td className="p-1">
                    <select className="field h-7 w-24 px-1" value={g.side} onChange={(e) => set(g.id, { side: e.target.value as WGuest['side'] })} aria-label="Side">
                      <option value="bride">Bride</option>
                      <option value="groom">Groom</option>
                      <option value="both">Common</option>
                    </select>
                  </td>
                  <td className="p-1">
                    <input className="field h-7 w-28" value={g.family} placeholder="Family" onChange={(e) => set(g.id, { family: e.target.value })} aria-label="Family" />
                  </td>
                  <td className="p-1">
                    <input className="field h-7 w-28" value={g.phone} placeholder="Phone" inputMode="tel" onChange={(e) => set(g.id, { phone: e.target.value })} aria-label="Phone" />
                  </td>
                  <td className="p-1 text-center">
                    <NumberField label={`People with ${g.name || "this guest"}`} min={1} max={30} className="h-7 w-12 text-center" value={g.pax} onChange={(pax) => set(g.id, { pax })} />
                  </td>
                  <td className="p-1 text-center">
                    <select className="field h-7 w-24 px-1" value={g.meal} onChange={(e) => set(g.id, { meal: e.target.value as WGuest['meal'] })} aria-label="Meal">
                      <option value="veg">Veg</option>
                      <option value="jain">Jain</option>
                      <option value="non-veg">Non-veg</option>
                    </select>
                  </td>
                  <td className="p-1 text-center">
                    <input type="checkbox" checked={g.vip} onChange={(e) => set(g.id, { vip: e.target.checked })} aria-label="VIP" />
                  </td>
                  {fns.map((f) => {
                    const c = cellOf(g, f.id)
                    return (
                      <td key={f.id} className="p-1 text-center">
                        <button className={`h-7 min-w-[52px] rounded-md px-2 text-[11px] ${CELL[c].cls}`} title="Tap: invite → yes → maybe → no → not invited" aria-label={`${g.name || 'Guest'} at ${f.name}: ${c === 'none' ? 'not invited' : c === 'invited' ? 'invited, no answer yet' : c}`} onClick={() => step(g, f.id)}>
                          {CELL[c].text}
                        </button>
                      </td>
                    )
                  })}
                  <td className="p-1">
                    <input className="field h-7 w-28" value={g.stay ?? ''} placeholder="Hotel / room" onChange={(e) => set(g.id, { stay: e.target.value || undefined })} aria-label="Stay" />
                  </td>
                  <td className="p-1">
                    <button className="btn btn-icon h-7 w-7" title="Remove guest" onClick={() => up((x) => void (x.guests = x.guests.filter((y) => y.id !== g.id)))}>
                      <Trash2 size={12} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="text-[11px] text-mute">Each function’s seating plan gets everyone invited to it who hasn’t said no, one seat per person, when you open its layout. Tables you’ve already assigned are kept.</p>
      {paste && <PasteGuests w={w} up={up} onClose={() => setPaste(false)} />}
    </div>
  )
}

function PasteGuests({ w, up, onClose }: { w: Wedding; up: Up; onClose: () => void }) {
  const [text, setText] = useState('')
  const parsed = parseGuests(text, w.functions.map((f) => f.id))
  return (
    <Modal title="Paste a guest list" onClose={onClose} wide>
      <p className="text-xs text-dim">Copy rows from Excel or Google Sheets (or type one guest per line). The first column is the name; the app picks out phone numbers, bride/groom side, number of people, veg / jain / non-veg and VIP from the other columns. Everyone is invited to every function; change that in the table.</p>
      <textarea className="field w-full h-48 mt-3 py-2 mono text-xs" autoFocus placeholder={'Sharma ji\t98290 12345\tbride\t4\tveg\nMehta family\t98111 22233\tgroom\t3\tjain'} value={text} onChange={(e) => setText(e.target.value)} />
      <div className="flex items-center justify-between mt-3">
        <span className="text-xs text-mute">{parsed.length} guest{parsed.length === 1 ? '' : 's'} found</span>
        <button
          className="btn btn-primary"
          disabled={!parsed.length}
          onClick={() => {
            up((x) => void x.guests.push(...parsed))
            onClose()
          }}
        >
          Add {parsed.length} guests
        </button>
      </div>
    </Modal>
  )
}
