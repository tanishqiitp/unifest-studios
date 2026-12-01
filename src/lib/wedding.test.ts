import { describe, expect, it } from 'vitest'
import { applyRsvps, budgetTotals, catering, duePayments, guestsFor, headcount, newGuest, newPayment, newWedding, parseGuests, syncQuoteLine } from './wedding'
import { functionProject } from './weddingLayouts'
import { getWarnings } from './warnings'
import { DECOR } from './decor'

const make = () => newWedding({ bride: 'Diya', groom: 'Aarav', city: 'Jaipur', date: '2027-02-14', guests: 400 })

describe('wedding planner', () => {
  it('spreads the usual functions around the wedding day', () => {
    const w = make()
    expect(w.name).toBe('Diya & Aarav')
    const on = (k: string) => w.functions.find((f) => f.kind === k)!.date
    expect(on('pheras')).toBe('2027-02-14')
    expect(on('mehendi')).toBe('2027-02-12')
    expect(on('haldi')).toBe('2027-02-13')
    expect(on('reception')).toBe('2027-02-15')
    for (const f of w.functions) {
      expect(f.checklist.length).toBeGreaterThan(3)
      expect(f.schedule.length).toBeGreaterThan(3)
    }
  })

  it('plans on the estimate until enough guests answer, then on the answers', () => {
    const w = make()
    const fn = w.functions.find((f) => f.kind === 'reception')!
    expect(headcount(w, fn).plan).toBe(400)
    for (let i = 0; i < 10; i++) {
      const g = newGuest([fn.id])
      g.name = `Guest ${i}`
      g.pax = 4
      if (i < 6) g.rsvp[fn.id] = 'yes'
      if (i === 6) g.rsvp[fn.id] = 'no'
      w.guests.push(g)
    }
    const h = headcount(w, fn)
    expect(h.yes).toBe(24)
    expect(h.no).toBe(4)
    expect(h.plan).toBe(Math.round(24 + 12 * 0.7))
  })

  it('works out plates, counters and servers', () => {
    const w = make()
    const c = catering(w, w.functions.find((f) => f.kind === 'reception')!)
    expect(c.plates).toBe(460)
    expect(c.buffetLines).toBe(3)
    expect(c.servers).toBe(16)
  })

  it('puts guests into a function’s seating plan, one seat per person, keeping tables', () => {
    const w = make()
    const fn = w.functions[0]
    const a = newGuest([fn.id])
    a.name = 'Sharma family'
    a.pax = 3
    const b = newGuest([fn.id])
    b.name = 'Declined'
    b.rsvp[fn.id] = 'no'
    w.guests.push(a, b)
    const seats = guestsFor(w, fn, [{ id: a.id, name: 'x', group: '', meal: 'veg', vip: false, tableId: 't1' }])
    expect(seats).toHaveLength(3)
    expect(seats[0].tableId).toBe('t1')
  })

  it('reads a pasted guest list', () => {
    const g = parseGuests('Name\tPhone\nSharma ji\t98290 12345\tbride\t4\tjain\nMehta family,98111 22233,groom,2,non-veg,vip', ['f1'])
    expect(g).toHaveLength(2)
    expect(g[0]).toMatchObject({ name: 'Sharma ji', phone: '98290 12345', side: 'bride', pax: 4, meal: 'jain', invited: ['f1'] })
    expect(g[1]).toMatchObject({ side: 'groom', meal: 'non-veg', vip: true })
  })

  it('merges website RSVPs by phone or name, and adds new guests', () => {
    const w = make()
    const fn = w.functions[0]
    const g = newGuest([])
    g.name = 'Ravi Kumar'
    g.phone = '+91 98290 12345'
    w.guests.push(g)
    const res = applyRsvps(w, [
      { id: '1', name: 'Ravi', phone: '9829012345', pax: 2, meal: 'veg', answers: { [fn.id]: 'yes', bogus: 'yes' }, message: '', created_at: '2027-01-01' },
      { id: '2', name: 'New Person', phone: '', pax: 1, meal: 'jain', answers: { [fn.id]: 'maybe' }, message: 'See you!', created_at: '2027-01-02' },
    ])
    expect(res).toEqual({ updated: 1, added: 1 })
    expect(g.rsvp[fn.id]).toBe('yes')
    expect(g.rsvp.bogus).toBeUndefined()
    expect(w.guests[1].invited).toContain(fn.id)
  })

  it('adds up the budget and finds payments due soon', () => {
    const w = make()
    syncQuoteLine(w, w.functions[0], 250000)
    syncQuoteLine(w, w.functions[0], 300000) // updates, doesn't add a second line
    expect(w.budget.lines).toHaveLength(1)
    const p = newPayment('2027-01-05')
    p.amount = 50000
    const q = newPayment('2027-03-01')
    q.amount = 10000
    w.payments.push(p, q)
    expect(budgetTotals(w).estimate).toBe(300000)
    expect(duePayments(w, '2027-01-10').map((x) => x.overdue)).toEqual([true])
  })

  it('builds a sensible ready layout for every function', () => {
    const w = make()
    for (const fn of w.functions) {
      const p = functionProject(w, fn)
      expect(p.venue.w).toBeGreaterThan(10)
      // Everything placed inside the venue.
      for (const d of p.decor ?? []) {
        expect(DECOR[d.kind]).toBeTruthy()
        expect(d.x).toBeGreaterThanOrEqual(0)
        expect(d.x).toBeLessThanOrEqual(p.venue.w)
        expect(d.y).toBeGreaterThanOrEqual(0)
        expect(d.y).toBeLessThanOrEqual(p.venue.l)
      }
      for (const t of p.tables) {
        expect(t.x).toBeLessThanOrEqual(p.venue.w)
        expect(t.y).toBeLessThanOrEqual(p.venue.l)
      }
      const errors = getWarnings(p).filter((x) => x.level === 'error')
      expect(errors.map((e) => `${fn.kind}: ${e.text}`)).toEqual([])
    }
    const pheras = functionProject(w, w.functions.find((f) => f.kind === 'pheras')!)
    expect(pheras.decor!.some((d) => d.kind === 'mandap')).toBe(true)
    expect(pheras.decor!.some((d) => d.kind === 'havan')).toBe(true)
    const reception = functionProject(w, w.functions.find((f) => f.kind === 'reception')!)
    expect(reception.decor!.filter((d) => d.kind === 'buffet').length).toBeGreaterThanOrEqual(3)
    expect(reception.decor!.some((d) => d.kind === 'couple-sofa')).toBe(true)
  })
})
