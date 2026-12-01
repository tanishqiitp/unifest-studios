// Map maths for mapping a venue from satellite view: reading a location out of a Google Maps link or typed
// coordinates, and Web Mercator tile maths (the same projection Google, Esri and OpenStreetMap use).

export interface LatLng {
  lat: number
  lng: number
}

const ok = (lat: number, lng: number) => Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 85 && Math.abs(lng) <= 180

/**
 * A location from a Google Maps link (…/@26.92,75.82,17z, ?q=26.92,75.82, !3d26.92!4d75.82) or plain
 * coordinates ("26.92, 75.82"). Returns null for anything else (then it is a place name to search for).
 */
export function parseLocation(text: string): (LatLng & { zoom?: number }) | null {
  const s = decodeURIComponent(text.trim())
  // The place pin itself (more exact than the map centre in the same link).
  let m = s.match(/!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/)
  if (m && ok(+m[1], +m[2])) return { lat: +m[1], lng: +m[2], zoom: zoomIn(s) }
  m = s.match(/@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)(?:,(\d+(?:\.\d+)?)z)?/)
  if (m && ok(+m[1], +m[2])) return { lat: +m[1], lng: +m[2], ...(m[3] ? { zoom: Math.round(+m[3]) } : {}) }
  m = s.match(/[?&](?:q|query|ll|center|destination)=(-?\d+(?:\.\d+)?),\s*(-?\d+(?:\.\d+)?)/)
  if (m && ok(+m[1], +m[2])) return { lat: +m[1], lng: +m[2] }
  m = s.match(/^(-?\d{1,2}(?:\.\d+)?)\s*[,\s]\s*(-?\d{1,3}(?:\.\d+)?)$/)
  if (m && ok(+m[1], +m[2])) return { lat: +m[1], lng: +m[2] }
  return null
}
const zoomIn = (s: string) => {
  const z = s.match(/,(\d+(?:\.\d+)?)z/)
  return z ? Math.round(+z[1]) : undefined
}

export const TILE = 256
const worldSize = (z: number) => TILE * 2 ** z

/** Position in world pixels at zoom z. */
export function project(p: LatLng, z: number) {
  const s = Math.sin((p.lat * Math.PI) / 180)
  return { x: ((p.lng + 180) / 360) * worldSize(z), y: (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * worldSize(z) }
}

export function unproject(x: number, y: number, z: number): LatLng {
  const n = Math.PI - (2 * Math.PI * y) / worldSize(z)
  return { lat: (180 / Math.PI) * Math.atan(Math.sinh(n)), lng: (x / worldSize(z)) * 360 - 180 }
}

/** Metres on the ground covered by one map pixel at this latitude and zoom. */
export const metresPerPixel = (lat: number, z: number) => (40075016.686 * Math.cos((lat * Math.PI) / 180)) / worldSize(z)

export const SAT_TILE = (z: number, x: number, y: number) => `https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/${z}/${y}/${x}`
export const LABEL_TILE = (z: number, x: number, y: number) => `https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/${z}/${y}/${x}`
export const MAX_ZOOM = 19

export interface Place extends LatLng {
  name: string
  detail: string
}

/** Places matching a name or address (OpenStreetMap data via Photon), biased towards a point if given. */
export async function searchPlaces(q: string, near?: LatLng): Promise<Place[]> {
  const bias = near ? `&lat=${near.lat.toFixed(3)}&lon=${near.lng.toFixed(3)}` : ''
  const r = await fetch(`https://photon.komoot.io/api/?q=${encodeURIComponent(q)}&limit=6${bias}`)
  if (!r.ok) throw new Error('Search is not available right now')
  const j = (await r.json()) as { features: { geometry: { coordinates: [number, number] }; properties: Record<string, string | undefined> }[] }
  return j.features.map((f) => {
    const p = f.properties
    return {
      lng: f.geometry.coordinates[0],
      lat: f.geometry.coordinates[1],
      name: p.name || p.street || p.city || 'Place',
      detail: [p.street, p.district, p.city, p.state, p.country].filter((x, i, a) => x && x !== p.name && a.indexOf(x) === i).join(', '),
    }
  })
}
