import { describe, expect, it } from 'vitest'
import { metresPerPixel, parseLocation, project, unproject } from './geo'

describe('map location and scale', () => {
  it('reads Google Maps links and typed coordinates', () => {
    expect(parseLocation('https://www.google.com/maps/@26.8467,75.8043,17z')).toEqual({ lat: 26.8467, lng: 75.8043, zoom: 17 })
    expect(parseLocation('https://www.google.com/maps/place/Rambagh+Palace/@26.8981,75.8079,17z/data=!3m1!4b1!4m9!3m8!1s0x0:0x0!8m2!3d26.8985!4d75.8085')).toMatchObject({ lat: 26.8985, lng: 75.8085, zoom: 17 })
    expect(parseLocation('https://maps.google.com/?q=26.9124,75.7873')).toEqual({ lat: 26.9124, lng: 75.7873 })
    expect(parseLocation('26.9124, 75.7873')).toEqual({ lat: 26.9124, lng: 75.7873 })
    expect(parseLocation('Rambagh Palace Jaipur')).toBeNull()
    expect(parseLocation('200, 75')).toBeNull()
  })

  it('projects to map pixels and back', () => {
    const p = { lat: 26.9124, lng: 75.7873 }
    const w = project(p, 17)
    const q = unproject(w.x, w.y, 17)
    expect(q.lat).toBeCloseTo(p.lat, 6)
    expect(q.lng).toBeCloseTo(p.lng, 6)
  })

  it('knows how many metres a pixel covers', () => {
    // At the equator, zoom 0: the whole 40,075 km circumference over 256 px.
    expect(metresPerPixel(0, 0)).toBeCloseTo(156543.03, 1)
    // Jaipur at zoom 18: about 0.53 m per pixel.
    expect(metresPerPixel(26.9, 18)).toBeGreaterThan(0.52)
    expect(metresPerPixel(26.9, 18)).toBeLessThan(0.54)
  })
})
