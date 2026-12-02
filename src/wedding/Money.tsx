// The wedding's money: budget by function and category (estimate, actual, paid), the payment schedule with
// due dates, and the vendors with their quotes and contracts.
import { useState } from 'react'
import { CheckCircle2, Circle, Mail, MessageCircle, Phone, Plus, Trash2 } from 'lucide-react'
import { budgetTotals, CATEGORIES, inr, newLine, newPayment, newVendor, type BudgetLine, type Category, type Payment, type Vendor, type Wedding } from '../lib/wedding'
import { fmtDate, type Up } from './WeddingPlanner'
import { NumberField } from './fields'

const today = () => new Date().toLocaleDateString('en-CA')

export function BudgetTab({ w, up }: { w: Wedding; up: Up }) {
  const [fn, setFn] = useState('all-lines')
  const t = budgetTotals(w)
  const lines = w.budget.lines.filter((l) => fn === 'all-lines' || l.fnId === fn)
  const setLine = (id: string, patch: Partial<BudgetLine>) => up((x) => Object.assign(x.budget.lines.find((l) => l.id === id)!, patch))
  const setPay = (id: string, patch: Partial<Payment>) => up((x) => Object.assign(x.payments.find((p) => p.id === id)!, patch))
  const total = w.budget.total
  const spent = t.spend
  const pct = total ? Math.min(100, (spent / total) * 100) : 0
  const fnName = (id: string) => (id === 'all' ? 'Whole wedding' : w.functions.find((f) => f.id === id)?.name ?? '—')
  return (
    <div className="space-y-6">
      <div className="grid md:grid-cols-[1fr_2fr] gap-4">
        <div className="rounded-xl border border-line p-4 space-y-3">
          <label className="block">
            <span className="label">Total budget</span>
            <NumberField money label="Total budget" className="w-full h-10 text-lg font-semibold mt-1" value={total} placeholder="₹ e.g. 50,00,000" onChange={(v) => up((x) => void (x.budget.total = v))} />
          </label>
          <div className="h-2 rounded-full bg-lift overflow-hidden">
            <div className={`h-full ${spent > total && total ? 'bg-red-400' : 'bg-white'}`} style={{ width: `${pct}%` }} />
          </div>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <Kv k="Estimated" v={inr(t.estimate)} />
            <Kv k="Actual" v={inr(t.actual)} />
            <Kv k="Paid" v={inr(t.paid)} />
            <Kv k="Still to pay" v={inr(t.due)} />
          </div>
          {total > 0 && <div className={`text-[11px] ${spent > total ? 'text-red-300' : 'text-mute'}`}>{spent > total ? `${inr(spent - total)} over budget` : `${inr(total - spent)} left in the budget`}</div>}
        </div>
        <div className="rounded-xl border border-line p-4">
          <div className="label mb-2">By category</div>
          {t.byCategory.length === 0 && <div className="text-xs text-mute">Add budget lines below. Each function’s design quotation is added automatically once its layout exists.</div>}
          <div className="space-y-1.5">
            {t.byCategory.map((c) => {
              const v = c.spend
              const max = Math.max(...t.byCategory.map((r) => r.spend), 1)
              return (
                <div key={c.category} className="grid grid-cols-[120px_1fr_90px] items-center gap-2 text-xs">
                  <span className="truncate">{c.category}</span>
                  <div className="h-2 rounded-full bg-lift overflow-hidden">
                    <div className="h-full bg-white/80" style={{ width: `${(v / max) * 100}%` }} />
                  </div>
                  <span className="mono text-right">{inr(v)}</span>
                </div>
              )
            })}
          </div>
        </div>
      </div>

      <section>
        <div className="flex flex-wrap items-center gap-2 mb-2">
          <h2 className="font-display text-base font-semibold">Budget lines</h2>
          <select className="field h-8 w-auto pr-6 ml-auto" value={fn} onChange={(e) => setFn(e.target.value)} aria-label="Show lines for">
            <option value="all-lines">All functions</option>
            <option value="all">Whole wedding</option>
            {w.functions.map((f) => (
              <option key={f.id} value={f.id}>
                {f.name}
              </option>
            ))}
          </select>
          <button className="btn btn-primary h-8" onClick={() => up((x) => void x.budget.lines.push(newLine('Decor', fn === 'all-lines' ? 'all' : fn)))}>
            <Plus size={13} /> Line
          </button>
        </div>
        <div className="overflow-x-auto rounded-xl border border-line">
          <table className="w-full text-xs min-w-[760px]">
            <thead className="bg-raised text-[10px] uppercase tracking-wider text-mute">
              <tr>
                <th className="text-left p-2">Item</th>
                <th className="text-left p-2">Function</th>
                <th className="text-left p-2">Category</th>
                <th className="text-left p-2">Vendor</th>
                <th className="text-right p-2">Estimate</th>
                <th className="text-right p-2">Actual</th>
                <th />
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {lines.map((l) => (
                <tr key={l.id}>
                  <td className="p-1">
                    {l.auto ? <span className="px-2 text-dim">{l.item}</span> : <input className="field h-7 w-full min-w-[160px]" value={l.item} placeholder="What for" onChange={(e) => setLine(l.id, { item: e.target.value })} aria-label="Item" />}
                  </td>
                  <td className="p-1">
                    <select className="field h-7 w-32 px-1" value={l.fnId} disabled={!!l.auto} onChange={(e) => setLine(l.id, { fnId: e.target.value })} aria-label="Function">
                      <option value="all">Whole wedding</option>
                      {w.functions.map((f) => (
                        <option key={f.id} value={f.id}>
                          {f.name}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="p-1">
                    <select className="field h-7 w-36 px-1" value={l.category} onChange={(e) => setLine(l.id, { category: e.target.value as Category })} aria-label="Category">
                      {CATEGORIES.map((c) => (
                        <option key={c}>{c}</option>
                      ))}
                    </select>
                  </td>
                  <td className="p-1">
                    <select className="field h-7 w-32 px-1" value={l.vendorId ?? ''} onChange={(e) => setLine(l.id, { vendorId: e.target.value || undefined })} aria-label="Vendor">
                      <option value="">—</option>
                      {w.vendors.map((v) => (
                        <option key={v.id} value={v.id}>
                          {v.name || v.category}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="p-1 text-right">
                    {l.auto ? <span className="mono px-2" title="From the design quotation; changes when the design changes">{inr(l.estimate)}</span> : <NumberField money label={`Estimate for ${l.item || "this line"}`} className="h-7 w-28 text-right" value={l.estimate} onChange={(estimate) => setLine(l.id, { estimate })} />}
                  </td>
                  <td className="p-1 text-right">
                    <NumberField money label={`Actual cost of ${l.item || "this line"}`} className="h-7 w-28 text-right" value={l.actual} onChange={(actual) => setLine(l.id, { actual })} />
                  </td>
                  <td className="p-1">
                    <button className="btn btn-icon h-7 w-7" title="Remove line" onClick={() => up((x) => void (x.budget.lines = x.budget.lines.filter((y) => y.id !== l.id)))}>
                      <Trash2 size={12} />
                    </button>
                  </td>
                </tr>
              ))}
              {lines.length === 0 && (
                <tr>
                  <td colSpan={7} className="p-4 text-center text-mute">
                    No lines yet for {fn === 'all-lines' ? 'any function' : fnName(fn)}.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section>
        <div className="flex items-center gap-2 mb-2">
          <h2 className="font-display text-base font-semibold">Payment schedule</h2>
          <span className="text-[11px] text-mute">Advances and balances with due dates. Ones due in the next two weeks show on the Functions page.</span>
          <button className="btn btn-primary h-8 ml-auto" onClick={() => up((x) => void x.payments.push(newPayment(today())))}>
            <Plus size={13} /> Payment
          </button>
        </div>
        <div className="space-y-1.5">
          {[...w.payments]
            .sort((a, b) => Number(a.paid) - Number(b.paid) || a.due.localeCompare(b.due))
            .map((p) => {
              const overdue = !p.paid && p.due && p.due < today()
              return (
                <div key={p.id} className={`flex flex-wrap items-center gap-2 rounded-xl border p-2 ${overdue ? 'border-red-500/50' : 'border-line'} ${p.paid ? 'opacity-60' : ''}`}>
                  <button className="btn btn-icon h-8 w-8" title={p.paid ? 'Paid (tap to undo)' : 'Mark as paid'} onClick={() => setPay(p.id, { paid: !p.paid, paidOn: p.paid ? undefined : today() })}>
                    {p.paid ? <CheckCircle2 size={15} className="text-emerald-400" /> : <Circle size={15} />}
                  </button>
                  <input className="field h-8 flex-1 min-w-[140px]" value={p.label} placeholder="e.g. Decorator advance (30%)" onChange={(e) => setPay(p.id, { label: e.target.value })} aria-label="Payment" />
                  <select className="field h-8 w-36" value={p.vendorId ?? ''} onChange={(e) => setPay(p.id, { vendorId: e.target.value || undefined })} aria-label="Vendor">
                    <option value="">No vendor</option>
                    {w.vendors.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.name || v.category}
                      </option>
                    ))}
                  </select>
                  <input type="date" className="field h-8" value={p.due} onChange={(e) => setPay(p.id, { due: e.target.value })} aria-label="Due date" />
                  <NumberField money label={`Amount for ${p.label || "this payment"}`} className="h-8 w-28 text-right" value={p.amount} placeholder="₹" onChange={(amount) => setPay(p.id, { amount })} />
                  <span className={`text-[10px] w-24 ${overdue ? 'text-red-300' : 'text-mute'}`}>{p.paid ? `Paid ${p.paidOn ? fmtDate(p.paidOn) : ''}` : overdue ? 'Overdue' : p.due ? `Due ${fmtDate(p.due)}` : ''}</span>
                  <button className="btn btn-icon h-8 w-8" title="Remove" onClick={() => up((x) => void (x.payments = x.payments.filter((y) => y.id !== p.id)))}>
                    <Trash2 size={12} />
                  </button>
                </div>
              )
            })}
          {w.payments.length === 0 && <div className="rounded-xl border border-dashed border-line p-4 text-center text-xs text-mute">No payments scheduled yet.</div>}
        </div>
      </section>
    </div>
  )
}

function Kv({ k, v }: { k: string; v: string }) {
  return (
    <div className="rounded-lg bg-raised px-2 py-1.5">
      <div className="text-[9px] uppercase tracking-wider text-mute">{k}</div>
      <div className="text-sm font-semibold mono">{v}</div>
    </div>
  )
}

export function VendorsTab({ w, up }: { w: Wedding; up: Up }) {
  const [cat, setCat] = useState<'all' | Category>('all')
  const list = w.vendors.filter((v) => cat === 'all' || v.category === cat)
  const set = (id: string, patch: Partial<Vendor>) => up((x) => Object.assign(x.vendors.find((v) => v.id === id)!, patch))
  const wa = (phone: string) => `https://wa.me/${phone.replace(/\D/g, '').replace(/^0+/, '').replace(/^(\d{10})$/, '91$1')}`
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="font-display text-base font-semibold">Vendors</h2>
        <span className="text-[11px] text-mute">
          {w.vendors.length} vendors · {w.vendors.filter((v) => v.contract === 'signed').length} contracts signed · quotes {inr(w.vendors.reduce((a, v) => a + v.quote, 0))}
        </span>
        <select className="field h-8 w-auto pr-6 ml-auto" value={cat} onChange={(e) => setCat(e.target.value as typeof cat)} aria-label="Category">
          <option value="all">All categories</option>
          {CATEGORIES.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
        <button className="btn btn-primary h-8" onClick={() => up((x) => void x.vendors.unshift(newVendor(cat === 'all' ? 'Decor' : cat)))}>
          <Plus size={13} /> Vendor
        </button>
      </div>
      {list.length === 0 && <div className="rounded-xl border border-dashed border-line p-8 text-center text-sm text-dim">Add your caterer, decorator, DJ, photographer, pandit-ji, mehendi artist, makeup artist… with their quotes and contracts.</div>}
      <div className="grid md:grid-cols-2 gap-3">
        {list.map((v) => {
          const inBudget = w.budget.lines.some((l) => l.vendorId === v.id)
          return (
            <div key={v.id} className="rounded-xl border border-line p-3 space-y-2">
              <div className="flex gap-2">
                <input className="field h-8 flex-1 font-medium" value={v.name} placeholder="Vendor name" onChange={(e) => set(v.id, { name: e.target.value })} aria-label="Vendor name" />
                <select className="field h-8 w-36" value={v.category} onChange={(e) => set(v.id, { category: e.target.value as Category })} aria-label="Category">
                  {CATEGORIES.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input className="field h-8" value={v.contact} placeholder="Contact person" onChange={(e) => set(v.id, { contact: e.target.value })} aria-label="Contact person" />
                <input className="field h-8" value={v.phone} placeholder="Phone" inputMode="tel" onChange={(e) => set(v.id, { phone: e.target.value })} aria-label="Phone" />
                <input className="field h-8" value={v.email} placeholder="Email" inputMode="email" onChange={(e) => set(v.id, { email: e.target.value })} aria-label="Email" />
                <NumberField money label={`Quote from ${v.name || "this vendor"}`} className="h-8 text-right" value={v.quote} placeholder="Quote ₹" onChange={(quote) => set(v.id, { quote })} />
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="label">Contract</span>
                {(['none', 'sent', 'signed'] as const).map((c) => (
                  <button key={c} className={`h-7 px-2.5 rounded-md text-[11px] border ${v.contract === c ? 'border-white bg-lift' : 'border-line text-dim'}`} onClick={() => set(v.id, { contract: c })}>
                    {c === 'none' ? 'Not yet' : c === 'sent' ? 'Sent' : 'Signed'}
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap gap-1">
                {w.functions.map((f) => (
                  <button key={f.id} className={`h-6 px-2 rounded-full text-[10px] border ${v.fnIds.includes(f.id) ? 'border-white bg-lift' : 'border-line text-mute'}`} onClick={() => set(v.id, { fnIds: v.fnIds.includes(f.id) ? v.fnIds.filter((i) => i !== f.id) : [...v.fnIds, f.id] })}>
                    {f.name}
                  </button>
                ))}
              </div>
              <textarea className="field w-full h-14 py-1.5 text-xs" value={v.notes} placeholder="Notes: what’s included, advance terms, arrival time…" onChange={(e) => set(v.id, { notes: e.target.value })} aria-label="Notes" />
              <div className="flex flex-wrap gap-1.5">
                {v.phone && (
                  <>
                    <a className="btn h-7 text-[11px]" href={`tel:${v.phone}`}>
                      <Phone size={12} /> Call
                    </a>
                    <a className="btn h-7 text-[11px]" href={wa(v.phone)} target="_blank" rel="noreferrer">
                      <MessageCircle size={12} /> WhatsApp
                    </a>
                  </>
                )}
                {v.email && (
                  <a className="btn h-7 text-[11px]" href={`mailto:${v.email}`}>
                    <Mail size={12} /> Email
                  </a>
                )}
                <button
                  className="btn h-7 text-[11px]"
                  disabled={!v.quote || inBudget}
                  title={inBudget ? 'Already in the budget' : 'Add this quote as a budget line'}
                  onClick={() =>
                    up((x) => {
                      const l = newLine(v.category, v.fnIds.length === 1 ? v.fnIds[0] : 'all')
                      l.item = v.name || v.category
                      l.estimate = v.quote
                      l.vendorId = v.id
                      x.budget.lines.push(l)
                    })
                  }
                >
                  <Plus size={12} /> {inBudget ? 'In budget' : 'Add quote to budget'}
                </button>
                <button className="btn btn-icon h-7 w-7 ml-auto" title="Remove vendor" onClick={() =>
                    confirm(`Remove ${v.name || 'this vendor'}? Their budget lines and payments stay, without the vendor.`) &&
                    up((x) => {
                      x.vendors = x.vendors.filter((y) => y.id !== v.id)
                      for (const l of x.budget.lines) if (l.vendorId === v.id) l.vendorId = undefined
                      for (const p of x.payments) if (p.vendorId === v.id) p.vendorId = undefined
                    })
                  }>
                  <Trash2 size={12} />
                </button>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
