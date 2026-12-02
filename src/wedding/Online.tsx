// The couple's online pages: the wedding website (invitation + RSVP for guests) and the couple's portal
// (their designs in 3D to approve, the mood board and the plan). Published from the planner as /w/<code>.
import { lazy, Suspense, useEffect, useState, type ReactNode } from 'react'
import { Check as CheckIcon, Copy, ExternalLink, Globe, Heart, Loader2, MapPin, MessageCircle, RefreshCw, Send } from 'lucide-react'
import { useStore } from '../store'
import { addFeedback, cloudEnabled, useAuth } from '../lib/cloud'
import { AccountButton } from '../components/Account'
import { Check } from '../components/ui'
import { retryImport, Safe3D } from '../components/Safe3D'
import { themeById } from '../lib/themes'
import { applyRsvps, inr, type Rsvp, type Wedding, type WMeal } from '../lib/wedding'
import { fetchRsvps, fetchWeddingShare, mapsLink, portalFeedback, publishWedding, submitRsvp, weddingLink, type PortalFunction, type WeddingPortal, type WeddingSite } from '../lib/weddingCloud'
import type { Up } from './WeddingPlanner'

const Viewer = lazy(() => retryImport(() => import('../workspaces/Viz3D')).then((m) => ({ default: m.Viewer })))
const day = (iso: string) => (iso ? new Date(`${iso}T00:00:00`).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }) : '')

// ---------------------------------------------------------------- in the planner

export function OnlineTab({ w, up }: { w: Wedding; up: Up }) {
  const user = useAuth((s) => s.user)
  const { notify } = useStore.getState()
  const [busy, setBusy] = useState<string | null>(null)
  // Remembered per wedding, so updating the portal doesn't quietly drop a budget shown before.
  const [withBudget, setWithBudgetState] = useState(() => localStorage.getItem(`unifest:wportal-budget:${w.id}`) === '1')
  const setWithBudget = (v: boolean) => {
    setWithBudgetState(v)
    try {
      localStorage.setItem(`unifest:wportal-budget:${w.id}`, v ? '1' : '0')
    } catch {
      /* private mode */
    }
  }
  const [portalCode, setPortalCode] = useState<string | null>(() => localStorage.getItem(`unifest:wportal:${w.id}`))
  const run = async (what: string, f: () => Promise<void>) => {
    setBusy(what)
    try {
      await f()
    } catch (e) {
      notify((e as Error).message)
    } finally {
      setBusy(null)
    }
  }
  const publishSite = () =>
    run('site', async () => {
      const code = await publishWedding(w, 'site')
      up((x) => void (x.shareCode = code))
      notify('Wedding website is live')
    })
  const publishPortal = () =>
    run('portal', async () => {
      const code = await publishWedding(w, 'portal', withBudget)
      localStorage.setItem(`unifest:wportal:${w.id}`, code)
      setPortalCode(code)
      notify('Couple’s portal updated')
    })
  const getRsvps = () =>
    run('rsvp', async () => {
      if (!w.shareCode) throw new Error('Publish the website first')
      const replies = await fetchRsvps(w.shareCode)
      let res = { updated: 0, added: 0 }
      up((x) => void (res = applyRsvps(x, replies)))
      notify(res.updated + res.added ? `${res.updated} guests updated, ${res.added} new (marked “check” in Guests & RSVP)` : 'No new replies since the last time')
    })
  const getApprovals = () =>
    run('approvals', async () => {
      if (!portalCode) throw new Error('Publish the portal first')
      const notes = await portalFeedback(portalCode)
      // The newest approval for each function wins.
      up((x) => {
        for (const f of x.functions) {
          const n = notes.find((m) => m.kind === 'approval' && m.body.startsWith(`[${f.id}]`))
          if (n?.status) f.approval = n.status
        }
      })
      setNotes(notes)
    })
  const [notes, setNotes] = useState<Awaited<ReturnType<typeof portalFeedback>> | null>(null)

  if (!cloudEnabled) return <div className="text-sm text-dim">Online pages need the cloud, which isn’t set up on this site.</div>
  if (!user)
    return (
      <div className="rounded-xl border border-line p-6 max-w-lg space-y-3">
        <Globe size={20} />
        <div className="font-display text-lg font-semibold">Sign in to publish</div>
        <p className="text-sm text-dim">The wedding website and the couple’s portal are online pages, so they need your account. Your plan stays in this browser either way.</p>
        <AccountButton />
      </div>
    )

  return (
    <div className="grid lg:grid-cols-2 gap-4">
      <Panel
        title="Wedding website"
        blurb="For guests: the invitation, every function with date, time and a map link, and an RSVP form (who’s coming to which function, how many, veg / jain / non-veg)."
        code={w.shareCode}
        actions={
          <>
            <button className="btn btn-primary" disabled={!!busy} onClick={() => void publishSite()}>
              {busy === 'site' ? <Loader2 size={13} className="animate-spin" /> : <Globe size={13} />} {w.shareCode ? 'Update website' : 'Publish website'}
            </button>
            <button className="btn" disabled={!!busy || !w.shareCode} onClick={() => void getRsvps()}>
              {busy === 'rsvp' ? <Loader2 size={13} className="animate-spin" /> : <RefreshCw size={13} />} Get RSVPs into the guest list
            </button>
          </>
        }
        share={(link) => `You're invited to ${w.name}'s wedding! Details and RSVP: ${link}`}
      />
      <Panel
        title="Couple’s portal"
        blurb="For the bride and groom: each function’s design in 3D to approve or ask for changes, the mood board, guest numbers and checklist progress. Keep this link private."
        code={portalCode ?? undefined}
        actions={
          <>
            <button className="btn btn-primary" disabled={!!busy} onClick={() => void publishPortal()}>
              {busy === 'portal' ? <Loader2 size={13} className="animate-spin" /> : <Heart size={13} />} {portalCode ? 'Update portal' : 'Publish portal'}
            </button>
            <button className="btn" disabled={!!busy || !portalCode} onClick={() => void getApprovals()}>
              {busy === 'approvals' ? <Loader2 size={13} className="animate-spin" /> : <RefreshCw size={13} />} Get approvals
            </button>
            <div className="w-full">
              <Check label="Show the budget summary to the couple" checked={withBudget} onChange={setWithBudget} />
            </div>
          </>
        }
        share={(link) => `Here's your wedding plan to review and approve: ${link}`}
      >
        {notes && (
          <div className="space-y-1.5 max-h-60 overflow-y-auto">
            {notes.length === 0 && <div className="text-xs text-mute">No comments yet.</div>}
            {notes.map((n) => (
              <div key={n.id} className="rounded-lg bg-raised p-2 text-xs">
                <div className="flex justify-between text-[10px] text-mute">
                  <span>{n.author || 'Couple'}</span>
                  <span>{new Date(n.created_at).toLocaleString('en-IN')}</span>
                </div>
                {n.status && <div className={n.status === 'approved' ? 'text-emerald-300' : 'text-amber-300'}>{n.status === 'approved' ? 'Approved' : 'Asked for changes'}</div>}
                <div>{n.body.replace(/^\[[^\]]+\]\s*/, '')}</div>
              </div>
            ))}
          </div>
        )}
      </Panel>
      <p className="lg:col-span-2 text-[11px] text-mute">Pages show what you publish: press Update after changing the plan or the designs. RSVPs come in from the website; press “Get RSVPs” to put them into the guest list (matched by phone number or name).</p>
    </div>
  )
}

function Panel({ title, blurb, code, actions, share, children }: { title: string; blurb: string; code?: string; actions: ReactNode; share: (link: string) => string; children?: ReactNode }) {
  const [copied, setCopied] = useState(false)
  const link = code ? weddingLink(code) : null
  return (
    <div className="rounded-xl border border-line p-4 space-y-3">
      <div className="font-display text-base font-semibold">{title}</div>
      <p className="text-xs text-dim leading-relaxed">{blurb}</p>
      {link && (
        <div className="flex flex-wrap items-center gap-1.5">
          <code className="text-[11px] rounded bg-raised px-2 py-1 truncate max-w-full">{link}</code>
          <button className="btn h-7 text-[11px]" onClick={() => void navigator.clipboard.writeText(link).then(() => (setCopied(true), setTimeout(() => setCopied(false), 1500)))}>
            {copied ? <CheckIcon size={12} /> : <Copy size={12} />} Copy
          </button>
          <a className="btn h-7 text-[11px]" href={link} target="_blank" rel="noreferrer">
            <ExternalLink size={12} /> Open
          </a>
          <a className="btn h-7 text-[11px]" href={`https://wa.me/?text=${encodeURIComponent(share(link))}`} target="_blank" rel="noreferrer">
            <MessageCircle size={12} /> WhatsApp
          </a>
        </div>
      )}
      <div className="flex flex-wrap gap-2">{actions}</div>
      {children}
    </div>
  )
}

// ---------------------------------------------------------------- the public page

export function WeddingPublic({ code }: { code: string }) {
  const [data, setData] = useState<WeddingSite | WeddingPortal | null | undefined>(undefined)
  useEffect(() => {
    fetchWeddingShare(code).then(setData, () => setData(null))
  }, [code])
  if (data === undefined)
    return (
      <div className="h-full flex items-center justify-center">
        <Loader2 className="animate-spin" />
      </div>
    )
  if (!data) return <div className="h-full flex items-center justify-center text-sm text-dim p-6 text-center">This wedding link is broken or was removed.</div>
  return data.type === 'wedding-site' ? <Site code={code} s={data} /> : <Portal code={code} s={data} />
}

function Site({ code, s }: { code: string; s: WeddingSite }) {
  const t = themeById(s.invite.theme) ?? themeById('royal')!
  const [bg0, bg1] = t.content.bg
  const ink = t.content.ink
  return (
    <div className="h-full overflow-y-auto" style={{ background: `linear-gradient(160deg, ${bg0}, ${bg1})`, color: ink }}>
      <div className="max-w-xl mx-auto px-5 py-10 text-center">
        <div className="uppercase tracking-[0.3em] text-[11px] opacity-80">Wedding invitation</div>
        {s.photo && <img src={s.photo} alt="" className="mx-auto mt-6 h-40 w-40 rounded-full object-cover border-4" style={{ borderColor: ink }} />}
        <h1 className="font-display text-4xl sm:text-5xl font-semibold mt-6 leading-tight">{s.invite.headline || s.name}</h1>
        {s.invite.hosts && <p className="mt-4 text-sm opacity-90">{s.invite.hosts}</p>}
        <p className="mt-3 text-sm opacity-90 whitespace-pre-line">{s.invite.message}</p>
        <div className="mt-8 space-y-3 text-left">
          {s.functions.map((f) => (
            <div key={f.id} className="rounded-2xl p-4 backdrop-blur" style={{ background: 'rgba(0,0,0,0.22)', border: `1px solid ${ink}40` }}>
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full" style={{ background: f.colour }} />
                <span className="font-display text-lg font-semibold">{f.name}</span>
              </div>
              <div className="text-sm opacity-90 mt-1">
                {day(f.date)} · {f.start}
                {f.end ? `–${f.end}` : ''}
              </div>
              {(f.venue || s.city) && (
                <a className="text-sm underline underline-offset-2 opacity-90 inline-flex items-center gap-1 mt-1" href={mapsLink(f.venue, s.city)} target="_blank" rel="noreferrer">
                  <MapPin size={13} /> {[f.venue, s.city].filter(Boolean).join(', ')}
                </a>
              )}
            </div>
          ))}
        </div>
        <RsvpForm code={code} s={s} ink={ink} />
      </div>
    </div>
  )
}

function RsvpForm({ code, s, ink }: { code: string; s: WeddingSite; ink: string }) {
  const [f, setF] = useState({ name: '', phone: '', pax: '1', meal: 'veg' as WMeal, message: '' })
  const [answers, setAnswers] = useState<Record<string, Rsvp>>({})
  const [state, setState] = useState<'idle' | 'sending' | 'done'>('idle')
  const [err, setErr] = useState('')
  const field = 'w-full rounded-xl px-3 h-11 text-sm text-black bg-white/95 outline-none'
  if (state === 'done')
    return (
      <div className="mt-8 rounded-2xl p-6" style={{ background: 'rgba(0,0,0,0.25)' }}>
        <Heart className="mx-auto" />
        <div className="font-display text-xl font-semibold mt-2">Thank you, {f.name.split(' ')[0]}!</div>
        <p className="text-sm opacity-90 mt-1">Your reply has reached the family.</p>
      </div>
    )
  return (
    <form
      className="mt-10 rounded-2xl p-5 text-left space-y-3"
      style={{ background: 'rgba(0,0,0,0.25)', border: `1px solid ${ink}40` }}
      onSubmit={(e) => {
        e.preventDefault()
        setErr('')
        if (!f.name.trim()) return setErr('Please enter your name')
        if (!Object.keys(answers).length) return setErr('Please answer for at least one function')
        setState('sending')
        submitRsvp(code, { ...f, pax: Math.max(1, Math.min(30, Math.round(+f.pax) || 1)), answers }).then(
          () => setState('done'),
          (x) => (setErr((x as Error).message), setState('idle')),
        )
      }}
    >
      <div className="font-display text-xl font-semibold text-center">RSVP</div>
      {s.invite.rsvpBy && <div className="text-xs text-center opacity-80">Kindly reply by {day(s.invite.rsvpBy)}</div>}
      <label className="block text-xs">
        Your name
        <input className={`${field} mt-1`} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} autoComplete="name" />
      </label>
      <label className="block text-xs">
        Phone (WhatsApp)
        <input className={`${field} mt-1`} inputMode="tel" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} autoComplete="tel" />
      </label>
      <div className="grid grid-cols-2 gap-2">
        <label className="text-xs">
          People coming
          <input inputMode="numeric" className={`${field} mt-1`} value={f.pax} onChange={(e) => setF({ ...f, pax: e.target.value.replace(/\D/g, '').slice(0, 2) })} />
        </label>
        <label className="text-xs">
          Food
          <select className={`${field} mt-1`} value={f.meal} onChange={(e) => setF({ ...f, meal: e.target.value as WMeal })}>
            <option value="veg">Veg</option>
            <option value="jain">Jain</option>
            <option value="non-veg">Non-veg</option>
          </select>
        </label>
      </div>
      <div className="space-y-1.5">
        {s.functions.map((fn) => (
          <div key={fn.id} className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 text-sm" role="group" aria-label={`${fn.name}: are you coming?`}>
            <span>{fn.name}</span>
            <span className="flex gap-1">
              {(['yes', 'maybe', 'no'] as const).map((a) => (
                <button key={a} type="button" aria-pressed={answers[fn.id] === a} className="h-8 px-3 rounded-full text-xs border" style={answers[fn.id] === a ? { background: ink, color: '#000', borderColor: ink } : { borderColor: `${ink}80` }} onClick={() => setAnswers({ ...answers, [fn.id]: a })}>
                  {a === 'yes' ? 'Coming' : a === 'maybe' ? 'Maybe' : 'Can’t come'}
                </button>
              ))}
            </span>
          </div>
        ))}
      </div>
      <label className="block text-xs">
        A message for the couple (optional)
        <textarea className={`${field} h-20 py-2 mt-1`} value={f.message} onChange={(e) => setF({ ...f, message: e.target.value })} />
      </label>
      {err && <div className="text-sm font-medium" style={{ color: '#ffd1d1' }}>{err}</div>}
      <button className="w-full h-11 rounded-xl font-semibold text-sm flex items-center justify-center gap-2" style={{ background: ink, color: '#000' }} disabled={state === 'sending'}>
        {state === 'sending' ? <Loader2 size={15} className="animate-spin" /> : <Send size={15} />} Send reply
      </button>
    </form>
  )
}

function Portal({ code, s }: { code: string; s: WeddingPortal }) {
  const [open, setOpen] = useState<PortalFunction | null>(null)
  const mood = themeById(s.mood.theme)
  return (
    <div className="h-full overflow-y-auto">
      <header className="h-14 flex items-center justify-between px-4 border-b border-line">
        <div className="flex items-center gap-2 font-display font-semibold">
          <Heart size={16} className="text-pink-400" /> {s.name}
        </div>
        <div className="text-[11px] text-mute">Your wedding plan · designed with Unifest Studios</div>
      </header>
      <div className="max-w-5xl mx-auto p-4 sm:p-6 space-y-6">
        {s.budget && (
          <div className="grid grid-cols-3 gap-2">
            {(
              [
                ['Estimated', s.budget.estimate],
                ['Booked', s.budget.actual],
                ['Paid', s.budget.paid],
              ] as const
            ).map(([k, v]) => (
              <div key={k} className="rounded-xl border border-line p-3">
                <div className="label">{k}</div>
                <div className="font-display text-lg font-semibold">{inr(v)}</div>
              </div>
            ))}
          </div>
        )}
        <section>
          <h2 className="font-display text-lg font-semibold mb-3">Your functions</h2>
          <div className="grid md:grid-cols-2 gap-3">
            {s.functions.map((f) => (
              <div key={f.id} className="rounded-xl border border-line p-3 space-y-2">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ background: f.colour }} />
                  <span className="font-display font-semibold">{f.name}</span>
                  <span className="text-[11px] text-mute ml-auto">
                    {day(f.date)} · {f.start}
                  </span>
                </div>
                <div className="text-xs text-dim">
                  {f.venue || 'Venue to be confirmed'} · about {f.guests} guests · {f.plates} plates · checklist {f.checklist[0]}/{f.checklist[1]}
                </div>
                {f.project ? (
                  <button className="btn btn-primary w-full justify-center" onClick={() => setOpen(f)}>
                    See the design in 3D
                  </button>
                ) : (
                  <div className="text-[11px] text-mute">Design coming soon.</div>
                )}
                <Approve code={code} f={f} />
              </div>
            ))}
          </div>
        </section>
        {(mood || s.mood.colours.length > 0 || s.mood.images.length > 0) && (
          <section>
            <h2 className="font-display text-lg font-semibold mb-3">Mood board</h2>
            {mood && (
              <div className="flex items-center gap-2 text-sm mb-2">
                {mood.swatch.map((c) => (
                  <span key={c} className="h-5 w-5 rounded-full" style={{ background: c }} />
                ))}
                {mood.name}
              </div>
            )}
            <div className="flex gap-1.5 mb-3">
              {s.mood.colours.map((c) => (
                <span key={c} className="h-8 w-8 rounded-lg" style={{ background: c }} />
              ))}
            </div>
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
              {s.mood.images.map((src, i) => (
                <img key={i} src={src} alt="" className="aspect-square w-full object-cover rounded-lg" />
              ))}
            </div>
            {s.mood.notes && <p className="text-sm text-dim mt-3 whitespace-pre-line">{s.mood.notes}</p>}
          </section>
        )}
      </div>
      {open?.project && (
        <div className="fixed inset-0 z-50 bg-black flex flex-col">
          <div className="h-12 flex items-center justify-between px-3 border-b border-line">
            <span className="text-sm font-medium">{open.name}</span>
            <button className="btn" onClick={() => setOpen(null)}>
              Close
            </button>
          </div>
          <div className="flex-1 min-h-0 relative">
            <Safe3D>
              <Suspense fallback={<div className="h-full flex items-center justify-center"><Loader2 className="animate-spin" /></div>}>
                <Viewer project={open.project} compact />
              </Suspense>
            </Safe3D>
          </div>
        </div>
      )}
    </div>
  )
}

function Approve({ code, f }: { code: string; f: PortalFunction }) {
  const [text, setText] = useState('')
  const [who, setWho] = useState(() => localStorage.getItem('unifest:portal-name') ?? '')
  const [state, setState] = useState<'idle' | 'sending' | 'approved' | 'changes'>('idle')
  const [err, setErr] = useState('')
  const send = (status: 'approved' | 'changes') => {
    setState('sending')
    setErr('')
    try {
      localStorage.setItem('unifest:portal-name', who)
    } catch {
      /* private mode */
    }
    addFeedback(code, { kind: 'approval', status, author: who, body: `[${f.id}] ${f.name}: ${text || (status === 'approved' ? 'Approved' : 'Please change this')}` }).then(
      () => setState(status),
      (e) => (setErr((e as Error).message || 'Could not send. Check the connection and try again.'), setState('idle')),
    )
  }
  if (state === 'approved' || state === 'changes') return <div className={`text-xs ${state === 'approved' ? 'text-emerald-300' : 'text-amber-300'}`}>{state === 'approved' ? 'You approved this design. Thank you!' : 'Sent to your planner.'}</div>
  return (
    <div className="space-y-1.5">
      <input className="field w-full h-8 text-xs" placeholder="Your name" value={who} onChange={(e) => setWho(e.target.value)} />
      <textarea className="field w-full h-14 py-1.5 text-xs" placeholder="Anything to change? (optional)" value={text} onChange={(e) => setText(e.target.value)} />
      {err && (
        <div className="text-[11px] text-red-300" role="alert">
          {err}
        </div>
      )}
      <div className="flex gap-1.5">
        <button className="btn flex-1 justify-center h-8 text-xs" disabled={state === 'sending'} onClick={() => send('approved')}>
          Approve
        </button>
        <button className="btn flex-1 justify-center h-8 text-xs" disabled={state === 'sending' || !text.trim()} onClick={() => send('changes')}>
          Ask for changes
        </button>
      </div>
    </div>
  )
}
