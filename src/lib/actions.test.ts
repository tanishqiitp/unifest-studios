import { describe, expect, it } from 'vitest'
import { emptyProject } from './templates'
import { fixturesOn, hoistsOn, nextTableNumber, onTruss, removeTruss } from './actions'
import type { Project, Truss } from '../types'

const truss = (id: string, x1: number, y1: number, x2: number, y2: number): Truss => ({ id, type: 'box30', x1, y1, x2, y2, height: 8, legs: false })

function rig(): Project {
  const p = emptyProject()
  p.truss = [truss('a', 0, 5, 10, 5), truss('b', 10, 5, 10, 12)]
  p.fixtures = [
    { id: 'f1', kind: 'spot', x: 3, y: 5, z: 8 },
    { id: 'f2', kind: 'spot', x: 10, y: 9, z: 8 },
    { id: 'f3', kind: 'spot', x: 3, y: 5, z: 4 }, // on a stand below, not hung on the truss
  ] as unknown as Project['fixtures']
  p.hoists = [
    { id: 'h1', x: 0, y: 5, capacity: 1000 },
    { id: 'h2', x: 10, y: 5, capacity: 1000 }, // corner: holds both trusses
  ]
  return p
}

describe('truss edit actions', () => {
  it('knows which lights and hoists are on a truss', () => {
    const p = rig()
    expect(onTruss(p.truss[0], 5, 5.1)).toBe(true)
    expect(onTruss(p.truss[0], 5, 6)).toBe(false)
    expect(fixturesOn(p, p.truss[0]).map((f) => f.id)).toEqual(['f1'])
    expect(hoistsOn(p, p.truss[0]).map((h) => h.id)).toEqual(['h1', 'h2'])
  })

  it('deleting a truss takes its lights and its own hoists, but keeps a shared corner hoist', () => {
    const p = rig()
    removeTruss(p, 'a')
    expect(p.truss.map((t) => t.id)).toEqual(['b'])
    expect(p.fixtures.map((f) => f.id)).toEqual(['f2', 'f3'])
    expect(p.hoists.map((h) => h.id)).toEqual(['h2'])
  })

  it('numbers a new table with the first free number', () => {
    const p = emptyProject()
    p.tables = ['1', '2', '4'].map((label, i) => ({ id: `t${i}`, kind: 'round', x: 0, y: 0, w: 1.5, l: 1.5, rotation: 0, seats: 8, label })) as Project['tables']
    expect(nextTableNumber(p)).toBe(3)
  })
})

describe('venue width', () => {
  it('keeps the design centred so mirrored screens stay on their truss', async () => {
    const { generateProject, TEMPLATES } = await import('./templates')
    const { setVenueWidth } = await import('./actions')
    const { getWarnings: warnings } = await import('./warnings')
    const p = generateProject(TEMPLATES.find((t) => t.name.includes('JECC'))!)
    const before = warnings(p).filter((w) => w.level === 'error').length
    setVenueWidth(p, p.venue.w + 60)
    expect(warnings(p).filter((w) => w.level === 'error').length).toBe(before)
  })
})
