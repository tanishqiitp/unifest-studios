// Wedding Planner online: the couple's wedding website (invitation + RSVP form, for guests) and the couple's
// portal (designs to approve, mood board, plan), both published as short links under /w/<code>.
import { supabase } from './cloud'
import { liteProject } from './export/files'
import { readProject } from './library'
import { quoteTotals } from './quote'
import { FUNCTION_INFO } from './weddingData'
import { budgetTotals, catering, headcount, type Rsvp, type RsvpReply, type Wedding, type WMeal } from './wedding'
import type { Project } from '../types'

function need() {
  if (!supabase) throw new Error('Online features are not set up on this site')
  return supabase
}

export const weddingLink = (code: string) => `${location.origin}/w/${code}`
export const mapsLink = (venue: string, city: string) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([venue, city].filter(Boolean).join(', '))}`

export interface SiteFunction {
  id: string
  name: string
  kind: string
  date: string
  start: string
  end: string
  venue: string
  colour: string
}
export interface WeddingSite {
  type: 'wedding-site'
  name: string
  bride: string
  groom: string
  city: string
  invite: Wedding['invite']
  functions: SiteFunction[]
  photo?: string
}
export interface PortalFunction extends SiteFunction {
  theme: string
  project: Project | null
  guests: number
  plates: number
  checklist: [number, number]
}
export interface WeddingPortal {
  type: 'wedding-portal'
  name: string
  city: string
  functions: PortalFunction[]
  mood: Wedding['mood']
  budget?: { estimate: number; actual: number; paid: number }
}

const siteFunctions = (w: Wedding): SiteFunction[] =>
  [...w.functions]
    .sort((a, b) => `${a.date}${a.start}`.localeCompare(`${b.date}${b.start}`))
    .map((f) => ({ id: f.id, name: f.name, kind: f.kind, date: f.date, start: f.start, end: f.end, venue: f.venue, colour: FUNCTION_INFO[f.kind].colour }))

export function siteData(w: Wedding): WeddingSite {
  return { type: 'wedding-site', name: w.name, bride: w.bride, groom: w.groom, city: w.city, invite: w.invite, functions: siteFunctions(w), photo: w.mood.images[0] }
}

export function portalData(w: Wedding, withBudget: boolean): WeddingPortal {
  const fns = siteFunctions(w).map((sf) => {
    const f = w.functions.find((x) => x.id === sf.id)!
    const p = f.projectId ? readProject(f.projectId) : null
    return { ...sf, theme: f.theme, project: p ? liteProject(p, false) : null, guests: headcount(w, f).plan, plates: catering(w, f).plates, checklist: [f.checklist.filter((t) => t.done).length, f.checklist.length] as [number, number] }
  })
  const b = budgetTotals(w)
  return { type: 'wedding-portal', name: w.name, city: w.city, functions: fns, mood: w.mood, ...(withBudget ? { budget: { estimate: b.estimate, actual: b.actual, paid: b.paid } } : {}) }
}

/** Publish (or update) the website or the portal. Needs a signed-in planner; returns the short code. */
export async function publishWedding(w: Wedding, kind: 'site' | 'portal', withBudget = false): Promise<string> {
  const db = need()
  const projectId = `wedding-${kind}:${w.id}`
  const data = kind === 'site' ? siteData(w) : portalData(w, withBudget)
  const { data: existing, error } = await db.from('shares').select('code').eq('project_id', projectId).maybeSingle()
  if (error) throw new Error(error.message)
  if (existing) {
    const u = await db.from('shares').update({ data, updated_at: new Date().toISOString() }).eq('code', existing.code)
    if (u.error) throw new Error(u.error.message)
    return existing.code
  }
  const bytes = crypto.getRandomValues(new Uint8Array(8))
  const code = Array.from(bytes, (b) => 'abcdefghijkmnpqrstuvwxyz23456789'[b % 32]).join('') + 'w'
  const ins = await db.from('shares').insert({ code, project_id: projectId, data })
  if (ins.error) throw new Error(ins.error.message)
  return code
}

export async function fetchWeddingShare(code: string): Promise<WeddingSite | WeddingPortal | null> {
  if (!supabase) return null
  const { data, error } = await supabase.rpc('get_share', { share_code: code })
  const type = (data as { type?: string } | null)?.type
  if (error || !data || (type !== 'wedding-site' && type !== 'wedding-portal')) return null
  return data as WeddingSite | WeddingPortal
}

const notReady = (m: string) => /does not exist|Could not find/i.test(m)

export async function submitRsvp(code: string, r: { name: string; phone: string; pax: number; meal: WMeal; answers: Record<string, Rsvp>; message: string }) {
  const { error } = await need().rpc('submit_rsvp', { share_code: code, name: r.name, phone: r.phone, pax: r.pax, meal: r.meal, answers: r.answers, message: r.message })
  if (error) throw new Error(notReady(error.message) ? 'Online RSVPs are not switched on yet. Please reply to the family directly.' : error.message)
}

export async function fetchRsvps(code: string): Promise<RsvpReply[]> {
  const res = await need().from('rsvps').select('*').eq('share_code', code).order('created_at', { ascending: true })
  if (res.error) throw new Error(notReady(res.error.message) ? 'Online RSVPs are not switched on yet for this site.' : res.error.message)
  return res.data as RsvpReply[]
}

export interface PortalNote {
  id: string
  kind: 'comment' | 'approval'
  status: 'approved' | 'changes' | null
  author: string
  body: string
  created_at: string
}

/** The couple's approvals and comments on the portal (newest first). Only the planner who published it can read them. */
export async function portalFeedback(code: string): Promise<PortalNote[]> {
  const res = await need().from('feedback').select('*').eq('share_code', code).order('created_at', { ascending: false })
  if (res.error) throw new Error(res.error.message)
  return res.data as PortalNote[]
}

/** Total of a function's design quotation (stage, decor, screens…), for the budget. Null without a layout. */
export function designTotal(projectId?: string) {
  const p = projectId ? readProject(projectId) : null
  return p ? quoteTotals(p).total : null
}
