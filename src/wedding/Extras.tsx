// Wedding Planner tabs: checklists + run of show, mood board, digital invitation.
import { useEffect, useRef, useState } from 'react'
import { nanoid } from 'nanoid'
import { Check, Download, ImagePlus, Plus, RotateCcw, Send, Trash2, X } from 'lucide-react'
import type { Wedding, WFunction } from '../lib/wedding'
import { FUNCTION_INFO, ritualChecklist } from '../lib/weddingData'
import { THEMES, themeById, type Theme } from '../lib/themes'
import { DECOR, DECOR_GROUPS } from '../lib/decor'
import { Thumb } from '../components/Thumb'
import { Empty, Section, Txt } from '../components/ui'
import { readImage } from '../workspaces/Decor'

type Up = (fn: (w: Wedding) => void) => void
type TabProps = { w: Wedding; up: Up }

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

/** "Fri, 12 Dec" from YYYY-MM-DD (built by hand so every browser prints the same). */
function niceDate(iso: string) {
  const d = new Date(`${iso}T00:00:00`)
  if (!iso || Number.isNaN(d.getTime())) return ''
  return `${DAYS[d.getDay()]}, ${d.getDate()} ${MONTHS[d.getMonth()]}`
}

/** "19:30" → "7:30 pm" */
function niceTime(t: string) {
  const [h, m] = t.split(':').map(Number)
  if (!Number.isFinite(h) || !Number.isFinite(m)) return t
  return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`
}

const byDate = (fns: WFunction[]) => [...fns].sort((a, b) => a.date.localeCompare(b.date) || a.start.localeCompare(b.start))

// A text box that edits a local draft and saves on blur or Enter, so typing never rewrites the whole wedding per key.
function Inline({ value, onSave, className = '', placeholder, type = 'text' }: { value: string; onSave: (v: string) => void; className?: string; placeholder?: string; type?: string }) {
  const [draft, setDraft] = useState(value)
  useEffect(() => setDraft(value), [value])
  return (
    <input
      className={`field ${className}`}
      type={type}
      value={draft}
      placeholder={placeholder}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={() => draft !== value && onSave(draft)}
      onKeyDown={(e) => e.key === 'Enter' && (e.currentTarget as HTMLInputElement).blur()}
    />
  )
}

// ---------------------------------------------------------------- checklists

function Bar({ done, total, colour }: { done: number; total: number; colour: string }) {
  return (
    <div className="h-1.5 w-full rounded-full bg-lift overflow-hidden">
      <div className="h-full rounded-full transition-all" style={{ width: `${total ? (done / total) * 100 : 0}%`, background: colour }} />
    </div>
  )
}

export function ChecklistsTab({ w, up }: TabProps) {
  const fns = w.functions
  const done = fns.reduce((a, f) => a + f.checklist.filter((t) => t.done).length, 0)
  const total = fns.reduce((a, f) => a + f.checklist.length, 0)

  // Every edit finds its function and item by id inside the callback, so it always lands on the fresh copy.
  const edit = (fid: string, fn: (f: WFunction) => void) =>
    up((x) => {
      const f = x.functions.find((y) => y.id === fid)
      if (f) fn(f)
    })

  if (!fns.length) return <Empty title="No functions yet" text="Add a function to get its checklist and run of show." />

  return (
    <div className="p-4 space-y-4 max-w-5xl mx-auto">
      <div className="card p-4">
        <div className="flex items-baseline justify-between mb-2">
          <div className="font-display font-semibold">Everything to do</div>
          <div className="mono text-xs text-dim">
            {done}/{total} done
          </div>
        </div>
        <Bar done={done} total={total} colour="#4ade80" />
      </div>

      <div className="grid gap-4 lg:grid-cols-2 items-start">
        {fns.map((fn) => {
          const colour = FUNCTION_INFO[fn.kind]?.colour ?? '#888'
          const d = fn.checklist.filter((t) => t.done).length
          return (
            <div key={fn.id} className="card overflow-hidden" style={{ borderTop: `3px solid ${colour}` }}>
              <div className="px-4 pt-3 pb-2">
                <div className="flex items-baseline justify-between gap-2">
                  <div className="font-display font-semibold truncate" style={{ color: colour }}>
                    {fn.name}
                  </div>
                  <div className="mono text-[11px] text-mute shrink-0">{niceDate(fn.date)}</div>
                </div>
                <div className="flex items-center gap-3 mt-2">
                  <Bar done={d} total={fn.checklist.length} colour={colour} />
                  <span className="mono text-[11px] text-dim shrink-0">
                    {d}/{fn.checklist.length}
                  </span>
                </div>
              </div>

              <div className="px-4 pb-3 space-y-1.5">
                {fn.checklist.map((t) => (
                  <div key={t.id} className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      className="accent-white shrink-0"
                      checked={t.done}
                      aria-label="Done"
                      onChange={(e) => edit(fn.id, (f) => {
                        const k = f.checklist.find((y) => y.id === t.id)
                        if (k) k.done = e.target.checked
                      })}
                    />
                    <Inline
                      className={`flex-1 min-w-0 ${t.done ? 'line-through text-mute' : ''}`}
                      value={t.text}
                      onSave={(v) => edit(fn.id, (f) => {
                        const k = f.checklist.find((y) => y.id === t.id)
                        if (k) k.text = v
                      })}
                    />
                    <button className="btn btn-icon shrink-0" aria-label="Delete task" onClick={() => edit(fn.id, (f) => { f.checklist = f.checklist.filter((y) => y.id !== t.id) })}>
                      <Trash2 size={13} />
                    </button>
                  </div>
                ))}
                <div className="flex flex-wrap gap-2 pt-1">
                  <button className="btn" onClick={() => edit(fn.id, (f) => { f.checklist.push({ id: nanoid(8), text: '', done: false }) })}>
                    <Plus size={13} /> Add task
                  </button>
                  <button
                    className="btn"
                    onClick={() => {
                      if (!window.confirm(`Replace the ${fn.name} checklist with the standard list? Your own tasks will be lost.`)) return
                      edit(fn.id, (f) => { f.checklist = ritualChecklist(f.kind).map((text) => ({ id: nanoid(8), text, done: false })) })
                    }}
                  >
                    <RotateCcw size={13} /> Reset to the standard list
                  </button>
                </div>
              </div>

              <div className="border-t border-line px-4 py-3 bg-raised">
                <div className="label mb-2">Run of show</div>
                <div className="space-y-1.5">
                  {[...fn.schedule].sort((a, b) => a.time.localeCompare(b.time)).map((r) => (
                    <div key={r.id} className="flex items-center gap-2">
                      <Inline
                        type="time"
                        className="!w-28 shrink-0"
                        value={r.time}
                        onSave={(v) => edit(fn.id, (f) => {
                          const k = f.schedule.find((y) => y.id === r.id)
                          if (k) k.time = v
                        })}
                      />
                      <Inline
                        className="flex-1 min-w-0"
                        value={r.text}
                        onSave={(v) => edit(fn.id, (f) => {
                          const k = f.schedule.find((y) => y.id === r.id)
                          if (k) k.text = v
                        })}
                      />
                      <button className="btn btn-icon shrink-0" aria-label="Delete item" onClick={() => edit(fn.id, (f) => { f.schedule = f.schedule.filter((y) => y.id !== r.id) })}>
                        <Trash2 size={13} />
                      </button>
                    </div>
                  ))}
                </div>
                <button className="btn mt-2" onClick={() => edit(fn.id, (f) => { f.schedule.push({ id: nanoid(8), time: f.start || '18:00', text: '' }) })}>
                  <Plus size={13} /> Add to the run of show
                </button>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

// ---------------------------------------------------------------- mood board

const MAX_COLOURS = 6
const MAX_IMAGES = 12

// Placeable decor a couple can react to (not moving effects, not imported 3D models).
const LOVABLE = Object.entries(DECOR).filter(([kind, d]) => !d.effect && kind !== 'model')

export function MoodTab({ w, up }: TabProps) {
  const m = w.mood
  const [pending, setPending] = useState('#d4a017')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const fileRef = useRef<HTMLInputElement>(null)
  const theme = themeById(m.theme)

  const toggle = (kind: string) =>
    up((x) => {
      x.mood.picks = x.mood.picks.includes(kind) ? x.mood.picks.filter((k) => k !== kind) : [...x.mood.picks, kind]
    })

  const upload = async (files: FileList | null) => {
    if (!files?.length) return
    setBusy(true)
    setErr('')
    try {
      const room = MAX_IMAGES - m.images.length
      const out: string[] = []
      for (const f of [...files].slice(0, Math.max(0, room))) {
        try {
          out.push(await readImage(f, 900))
        } catch {
          setErr('Some files were not images and were skipped.')
        }
      }
      if (files.length > room) setErr(`Only ${MAX_IMAGES} images fit; the rest were skipped.`)
      if (out.length) up((x) => { x.mood.images = [...x.mood.images, ...out].slice(0, MAX_IMAGES) })
    } finally {
      setBusy(false)
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  const empty = !theme && !m.colours.length && !m.picks.length && !m.images.length

  return (
    <div className="max-w-5xl mx-auto">
      {/* The collage: everything chosen below, together */}
      <div className="p-4">
        <div className="card overflow-hidden p-2">
          {empty ? (
            <Empty title="Your mood board is empty" text="Pick a theme, colours, decor and photos below and they will gather here." />
          ) : (
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5 auto-rows-[72px] sm:auto-rows-[88px]">
              {theme && (
                <div className="col-span-3 row-span-2 rounded-md overflow-hidden flex flex-col" style={{ background: `linear-gradient(135deg, ${theme.content.bg[0]}, ${theme.content.bg[1]})` }}>
                  <div className="flex flex-1">
                    {theme.swatch.map((c) => (
                      <div key={c} className="flex-1" style={{ background: c }} />
                    ))}
                  </div>
                  <div className="px-3 py-2 font-display text-sm font-semibold" style={{ color: theme.content.ink }}>
                    {theme.name}
                  </div>
                </div>
              )}
              {m.images.slice(0, 5).map((src, i) => (
                <img key={i} src={src} alt="" className={`h-full w-full object-cover rounded-md ${i === 0 ? 'col-span-2 row-span-2' : ''}`} />
              ))}
              {m.colours.map((c) => (
                <div key={c} className="rounded-md flex items-end p-1" style={{ background: c }}>
                  <span className="mono text-[9px] px-1 rounded bg-black/50 text-white">{c}</span>
                </div>
              ))}
              {m.picks.slice(0, 8).map((k) => (
                <div key={k} className="rounded-md overflow-hidden bg-lift">
                  <Thumb spec={{ type: 'decor', kind: k }} className="!h-full !aspect-auto" />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <Section title="Theme">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
          {THEMES.map((t) => {
            const on = m.theme === t.id
            return (
              <button
                key={t.id}
                onClick={() => up((x) => { x.mood.theme = on ? undefined : t.id })}
                className={`text-left rounded-lg border p-2 transition-colors ${on ? 'border-white bg-lift' : 'border-line bg-raised hover:border-mute'}`}
                aria-pressed={on}
              >
                <div className="flex h-8 rounded overflow-hidden mb-2">
                  {t.swatch.map((c) => (
                    <div key={c} className="flex-1" style={{ background: c }} />
                  ))}
                </div>
                <div className="text-xs font-semibold">{t.name}</div>
                <div className="text-[11px] text-mute leading-snug mt-0.5">{t.blurb}</div>
              </button>
            )
          })}
        </div>
      </Section>

      <Section title={`Colour palette (${m.colours.length}/${MAX_COLOURS})`}>
        <div className="flex flex-wrap items-center gap-2">
          {m.colours.map((c) => (
            <span key={c} className="relative h-10 w-10 rounded-lg border border-line" style={{ background: c }} title={c}>
              <button
                className="absolute -top-1.5 -right-1.5 h-5 w-5 rounded-full bg-black border border-line flex items-center justify-center"
                aria-label={`Remove ${c}`}
                onClick={() => up((x) => { x.mood.colours = x.mood.colours.filter((y) => y !== c) })}
              >
                <X size={11} />
              </button>
            </span>
          ))}
          {m.colours.length < MAX_COLOURS && (
            <span className="flex items-center gap-2">
              <input type="color" value={pending} onChange={(e) => setPending(e.target.value)} className="h-10 w-12 rounded-lg bg-transparent cursor-pointer" aria-label="Pick a colour" />
              <button className="btn" onClick={() => up((x) => { if (x.mood.colours.length < MAX_COLOURS && !x.mood.colours.includes(pending)) x.mood.colours.push(pending) })}>
                <Plus size={13} /> Add colour
              </button>
            </span>
          )}
        </div>
      </Section>

      <Section title={`Decor we love (${m.picks.length} picked)`}>
        {DECOR_GROUPS.map((g) => {
          const items = LOVABLE.filter(([, d]) => d.group === g).sort(([a], [b]) => Number(m.picks.includes(b)) - Number(m.picks.includes(a)))
          if (!items.length) return null
          return (
            <div key={g}>
              <div className="text-[11px] text-dim mb-1.5">{g}</div>
              <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-6 gap-2">
                {items.map(([kind, d]) => {
                  const on = m.picks.includes(kind)
                  return (
                    <button
                      key={kind}
                      onClick={() => toggle(kind)}
                      aria-pressed={on}
                      title={d.tip}
                      className={`relative rounded-lg border p-1 text-left transition-colors ${on ? 'border-white bg-lift' : 'border-line bg-raised hover:border-mute'}`}
                    >
                      <Thumb spec={{ type: 'decor', kind }} />
                      <div className="text-[11px] mt-1 px-0.5 truncate">{d.name}</div>
                      {on && (
                        <span className="absolute top-1.5 right-1.5 h-5 w-5 rounded-full bg-white text-black flex items-center justify-center">
                          <Check size={12} />
                        </span>
                      )}
                    </button>
                  )
                })}
              </div>
            </div>
          )
        })}
      </Section>

      <Section
        title={`Inspiration (${m.images.length}/${MAX_IMAGES})`}
        right={
          <button className="btn" disabled={busy || m.images.length >= MAX_IMAGES} onClick={() => fileRef.current?.click()}>
            <ImagePlus size={13} /> {busy ? 'Adding…' : 'Add photos'}
          </button>
        }
      >
        <input ref={fileRef} type="file" accept="image/*" multiple className="hidden" onChange={(e) => upload(e.target.files)} />
        {err && <div className="text-xs text-dim">{err}</div>}
        {m.images.length ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
            {m.images.map((src, i) => (
              <div key={i} className="relative aspect-square rounded-lg overflow-hidden border border-line">
                <img src={src} alt="" className="h-full w-full object-cover" />
                <button className="absolute top-1.5 right-1.5 h-6 w-6 rounded-full bg-black/70 flex items-center justify-center" aria-label="Remove photo" onClick={() => up((x) => { x.mood.images.splice(i, 1) })}>
                  <X size={12} />
                </button>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-mute">Photos of looks you like: stages, flowers, outfits, tables.</p>
        )}
      </Section>

      <Section title="Notes">
        <textarea className="field min-h-24" placeholder="What the families love, what to avoid…" value={m.notes} onChange={(e) => up((x) => { x.mood.notes = e.target.value })} />
      </Section>
    </div>
  )
}

// ---------------------------------------------------------------- invitation

const CW = 1080
const CH = 1920

/** Break text into lines no wider than maxW at the context's current font. */
function wrap(ctx: CanvasRenderingContext2D, text: string, maxW: number): string[] {
  const lines: string[] = []
  for (const para of text.split('\n')) {
    let line = ''
    for (const word of para.split(/\s+/).filter(Boolean)) {
      const next = line ? `${line} ${word}` : word
      if (line && ctx.measureText(next).width > maxW) {
        lines.push(line)
        line = word
      } else line = next
    }
    lines.push(line)
  }
  return lines.filter((l, i, a) => l || (i > 0 && i < a.length - 1))
}

function inviteLines(w: Wedding) {
  return byDate(w.functions).map((f) => ({
    name: f.name,
    when: [niceDate(f.date), f.start && niceTime(f.start)].filter(Boolean).join(' · '),
    venue: f.venue,
  }))
}

function drawInvite(c: HTMLCanvasElement, w: Wedding, t: Theme) {
  const ctx = c.getContext('2d')
  if (!ctx) return
  c.width = CW
  c.height = CH
  const { headline, hosts, message, rsvpBy } = w.invite
  const ink = t.content.ink
  const g = ctx.createLinearGradient(0, 0, CW * 0.4, CH)
  g.addColorStop(0, t.content.bg[0])
  g.addColorStop(1, t.content.bg[1])
  ctx.fillStyle = g
  ctx.fillRect(0, 0, CW, CH)
  // thin double border
  ctx.strokeStyle = ink
  ctx.globalAlpha = 0.5
  ctx.lineWidth = 3
  ctx.strokeRect(40, 40, CW - 80, CH - 80)
  ctx.strokeRect(58, 58, CW - 116, CH - 116)
  ctx.globalAlpha = 1
  ctx.fillStyle = ink
  ctx.textAlign = 'center'
  ctx.textBaseline = 'alphabetic'
  const maxW = CW - 240
  const serif = 'Georgia, "Times New Roman", serif'
  let y = 170

  const block = (text: string, size: number, lh: number, style = '', alpha = 1) => {
    if (!text.trim()) return
    ctx.font = `${style} ${size}px ${serif}`.trim()
    ctx.globalAlpha = alpha
    for (const line of wrap(ctx, text, maxW)) {
      ctx.fillText(line, CW / 2, y)
      y += lh
    }
    ctx.globalAlpha = 1
  }

  block('✦', 56, 90)
  block(hosts, 36, 50, 'italic', 0.9)
  y += 20
  block(headline, 112, 124, 'bold')
  y += 10
  block(message, 36, 50, '', 0.9)
  y += 30

  const rows = inviteLines(w)
  const footer = rsvpBy ? 170 : 90
  const avail = CH - 100 - footer - y
  const rowH = Math.min(170, avail / Math.max(1, rows.length))
  const s = Math.min(1, rowH / 170)
  ctx.globalAlpha = 0.5
  ctx.fillRect(CW / 2 - 60, y - 14, 120, 3)
  ctx.globalAlpha = 1
  y += 26
  for (const r of rows) {
    y += 36 * s
    ctx.font = `bold ${46 * s}px ${serif}`
    ctx.fillText(r.name, CW / 2, y, maxW)
    y += 40 * s
    ctx.font = `${32 * s}px ${serif}`
    ctx.fillText(r.when, CW / 2, y, maxW)
    if (r.venue) {
      y += 38 * s
      ctx.globalAlpha = 0.85
      ctx.font = `italic ${30 * s}px ${serif}`
      ctx.fillText(r.venue, CW / 2, y, maxW)
      ctx.globalAlpha = 1
    }
    y += 34 * s
  }

  if (rsvpBy) {
    ctx.font = `italic 38px ${serif}`
    ctx.fillText(`Kindly RSVP by ${niceDate(rsvpBy)}`, CW / 2, CH - 130, maxW)
  }
}

function textInvite(w: Wedding) {
  const { headline, hosts, message, rsvpBy } = w.invite
  const lines = [hosts, headline, message, '', ...inviteLines(w).map((r) => `${r.name}: ${r.when}${r.venue ? `, ${r.venue}` : ''}`)]
  if (rsvpBy) lines.push('', `Kindly RSVP by ${niceDate(rsvpBy)}`)
  return lines.filter((l, i) => l || i).join('\n')
}

export function InviteTab({ w, up }: TabProps) {
  const inv = w.invite
  const theme = themeById(inv.theme) ?? THEMES[0]
  const [msg, setMsg] = useState('')
  const rows = inviteLines(w)

  const set = (k: keyof Wedding['invite'], v: string) => up((x) => { x.invite[k] = v })

  const render = () =>
    new Promise<Blob | null>((res) => {
      const c = document.createElement('canvas')
      drawInvite(c, w, theme)
      c.toBlob(res, 'image/png')
    })

  const download = async () => {
    const blob = await render()
    if (!blob) return setMsg('Could not make the image in this browser.')
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `${(inv.headline || 'invitation').replace(/[^\w-]+/g, '-')}-invitation.png`
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 2000)
    setMsg('')
  }

  const share = async () => {
    const text = textInvite(w)
    const blob = await render()
    if (blob) {
      const file = new File([blob], 'invitation.png', { type: 'image/png' })
      if (navigator.canShare?.({ files: [file] })) {
        try {
          await navigator.share({ files: [file], text: inv.headline })
          return setMsg('')
        } catch (e) {
          if ((e as Error).name === 'AbortError') return
        }
      }
    }
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener')
  }

  return (
    <div className="p-4 max-w-5xl mx-auto grid gap-6 md:grid-cols-[1fr_340px] items-start">
      <div className="card p-4 space-y-3">
        <Txt label="Headline (the couple)" value={inv.headline} onChange={(v) => set('headline', v)} />
        <Txt label="Hosts line" value={inv.hosts} onChange={(v) => set('hosts', v)} />
        <label className="block">
          <span className="block mb-1 text-[11px] text-dim">Message</span>
          <textarea className="field min-h-24" value={inv.message} onChange={(e) => set('message', e.target.value)} />
        </label>
        <label className="block">
          <span className="block mb-1 text-[11px] text-dim">RSVP by</span>
          <input className="field" type="date" value={inv.rsvpBy} onChange={(e) => set('rsvpBy', e.target.value)} />
        </label>
        <div>
          <span className="block mb-1 text-[11px] text-dim">Theme</span>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {THEMES.map((t) => {
              const on = t.id === theme.id
              return (
                <button key={t.id} aria-pressed={on} onClick={() => set('theme', t.id)} className={`rounded-lg border p-2 text-left ${on ? 'border-white bg-lift' : 'border-line bg-raised hover:border-mute'}`}>
                  <div className="flex h-5 rounded overflow-hidden mb-1.5">
                    {t.swatch.map((c) => (
                      <div key={c} className="flex-1" style={{ background: c }} />
                    ))}
                  </div>
                  <div className="text-[11px] truncate">{t.name}</div>
                </button>
              )
            })}
          </div>
        </div>
        <div className="flex flex-wrap gap-2 pt-1">
          <button className="btn btn-primary" onClick={download}>
            <Download size={14} /> Download image
          </button>
          <button className="btn" onClick={share}>
            <Send size={14} /> Share on WhatsApp
          </button>
        </div>
        {msg && <div className="text-xs text-dim">{msg}</div>}
        <p className="text-[11px] text-mute">The invitation lists every function from the Functions tab, with its date, time and venue.</p>
      </div>

      {/* Live preview, portrait like a phone story */}
      <div className="w-full max-w-[340px] mx-auto md:mx-0">
        <div
          className="aspect-[9/16] w-full rounded-xl overflow-hidden relative flex flex-col items-center text-center px-6 py-8"
          style={{ background: `linear-gradient(160deg, ${theme.content.bg[0]}, ${theme.content.bg[1]})`, color: theme.content.ink, fontFamily: 'Georgia, "Times New Roman", serif' }}
        >
          <div className="absolute inset-2 rounded-lg pointer-events-none" style={{ border: `1px solid ${theme.content.ink}55` }} />
          <div className="text-xl mt-2">✦</div>
          {inv.hosts && <div className="text-[11px] italic opacity-90 mt-1 leading-snug">{inv.hosts}</div>}
          <div className="text-3xl font-bold leading-tight mt-2 break-words max-w-full">{inv.headline}</div>
          {inv.message && <div className="text-[11px] opacity-90 mt-2 leading-snug">{inv.message}</div>}
          <div className="h-px w-10 my-3" style={{ background: theme.content.ink, opacity: 0.5 }} />
          <div className="flex-1 min-h-0 w-full overflow-hidden space-y-2">
            {rows.map((r, i) => (
              <div key={i}>
                <div className="text-[13px] font-bold leading-tight">{r.name}</div>
                <div className="text-[10.5px] leading-tight">{r.when}</div>
                {r.venue && <div className="text-[10px] italic opacity-85 leading-tight">{r.venue}</div>}
              </div>
            ))}
          </div>
          {inv.rsvpBy && <div className="text-[11px] italic mt-2">Kindly RSVP by {niceDate(inv.rsvpBy)}</div>}
        </div>
      </div>
    </div>
  )
}
