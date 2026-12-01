// Map a venue from satellite view: find it by name or a Google Maps link, frame it with the box, and it comes
// into the Ground plan as a to-scale site image ready to trace over. No scale setting needed.
import { useEffect, useRef, useState, type PointerEvent as RPE } from 'react'
import { Loader2, MapPin, Minus, Plus, Search } from 'lucide-react'
import { Modal, Check } from './ui'
import { LABEL_TILE, MAX_ZOOM, metresPerPixel, parseLocation, project, SAT_TILE, searchPlaces, TILE, unproject, type LatLng, type Place } from '../lib/geo'

type Box = { x: number; y: number; w: number; h: number }
export interface MapImport {
  image: string
  w: number // metres
  l: number // metres
  resize: boolean
  centre: LatLng
}

const JAIPUR = { lat: 26.9124, lng: 75.7873 }

export function MapPicker({ onClose, onImport, start, current }: { onClose: () => void; onImport: (m: MapImport) => void; start?: LatLng; current?: { w: number; l: number } }) {
  const [centre, setCentre] = useState<LatLng>(start ?? JAIPUR)
  const [zoom, setZoom] = useState(start ? 17 : 12)
  const [size, setSize] = useState({ w: 800, h: 480 })
  const [box, setBox] = useState<Box | null>(null)
  const [q, setQ] = useState('')
  const [places, setPlaces] = useState<Place[] | null>(null)
  const [busy, setBusy] = useState<'search' | 'import' | null>(null)
  const [err, setErr] = useState('')
  const [labels, setLabels] = useState(true)
  const [resize, setResize] = useState(true)
  const el = useRef<HTMLDivElement>(null)

  // Follow the map's size; the frame starts as a box in the middle.
  useEffect(() => {
    const n = el.current
    if (!n) return
    const ro = new ResizeObserver(() => setSize({ w: n.clientWidth, h: n.clientHeight }))
    ro.observe(n)
    setSize({ w: n.clientWidth, h: n.clientHeight })
    return () => ro.disconnect()
  }, [])
  const frame = box ?? { x: size.w * 0.2, y: size.h * 0.15, w: size.w * 0.6, h: size.h * 0.7 }

  const c = project(centre, zoom)
  const left = c.x - size.w / 2
  const top = c.y - size.h / 2
  const mpp = metresPerPixel(centre.lat, zoom)
  const wm = frame.w * mpp
  const hm = frame.h * mpp

  // ---------------------------------------------------------------- moving the map
  const drag = useRef<{ x: number; y: number; cx: number; cy: number } | null>(null)
  const down = (e: RPE) => {
    if ((e.target as HTMLElement).dataset.handle) return
    ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
    drag.current = { x: e.clientX, y: e.clientY, cx: c.x, cy: c.y }
  }
  const move = (e: RPE) => {
    const d = drag.current
    if (!d) return
    setCentre(unproject(d.cx - (e.clientX - d.x), d.cy - (e.clientY - d.y), zoom))
  }
  const up = () => (drag.current = null)
  // Zoom one step, keeping the point under the cursor (or the centre) where it is.
  const zoomBy = (dz: number, at?: { x: number; y: number }) => {
    const nz = Math.max(3, Math.min(MAX_ZOOM, zoom + dz))
    if (nz === zoom) return
    const px = at ?? { x: size.w / 2, y: size.h / 2 }
    const ll = unproject(left + px.x, top + px.y, zoom)
    const p = project(ll, nz)
    setCentre(unproject(p.x - px.x + size.w / 2, p.y - px.y + size.h / 2, nz))
    setZoom(nz)
  }
  useEffect(() => {
    const n = el.current
    if (!n) return
    // Passive listeners can't stop the page from scrolling, so this one is added by hand.
    const wheel = (e: WheelEvent) => {
      e.preventDefault()
      const r = n.getBoundingClientRect()
      zoomBy(e.deltaY < 0 ? 1 : -1, { x: e.clientX - r.left, y: e.clientY - r.top })
    }
    n.addEventListener('wheel', wheel, { passive: false })
    return () => n.removeEventListener('wheel', wheel)
  })

  // ---------------------------------------------------------------- resizing the frame from its corners
  const corner = useRef<{ k: string; x: number; y: number; b: Box } | null>(null)
  const cornerDown = (k: string) => (e: RPE) => {
    e.stopPropagation()
    ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
    corner.current = { k, x: e.clientX, y: e.clientY, b: frame }
  }
  const cornerMove = (e: RPE) => {
    const g = corner.current
    if (!g) return
    const dx = e.clientX - g.x
    const dy = e.clientY - g.y
    let { x, y, w, h } = g.b
    if (g.k.includes('l')) (x += dx), (w -= dx)
    if (g.k.includes('r')) w += dx
    if (g.k.includes('t')) (y += dy), (h -= dy)
    if (g.k.includes('b')) h += dy
    if (w < 40 || h < 40) return
    setBox({ x: Math.max(0, x), y: Math.max(0, y), w: Math.min(w, size.w - Math.max(0, x)), h: Math.min(h, size.h - Math.max(0, y)) })
  }

  // ---------------------------------------------------------------- finding the venue
  const go = async () => {
    const s = q.trim()
    if (!s) return
    setErr('')
    const at = parseLocation(s)
    if (at) {
      setCentre(at)
      setZoom(Math.min(MAX_ZOOM, Math.max(16, at.zoom ?? 18)))
      setPlaces(null)
      return
    }
    if (/goo\.gl|maps\.app/.test(s)) {
      setErr('Short links can’t be read here. Open the link, then copy the full address from the browser bar, or type the venue name.')
      return
    }
    setBusy('search')
    try {
      const r = await searchPlaces(s, zoom > 8 ? centre : undefined)
      setPlaces(r)
      if (!r.length) setErr('No match. Try the venue name with the city, or paste its Google Maps link.')
    } catch (e) {
      setErr((e as Error).message)
    } finally {
      setBusy(null)
    }
  }
  const pick = (p: Place) => {
    setCentre(p)
    setZoom(17)
    setPlaces(null)
  }

  // ---------------------------------------------------------------- bringing the framed area in
  const importArea = async () => {
    setBusy('import')
    setErr('')
    try {
      // Fetch sharper tiles than shown, up to about 2000 px across, so tracing is crisp but the project stays small.
      const k = Math.max(0, Math.min(MAX_ZOOM - zoom, Math.floor(Math.log2(2048 / Math.max(frame.w, frame.h)))))
      const zc = zoom + k
      const f = 2 ** k
      const x0 = (left + frame.x) * f
      const y0 = (top + frame.y) * f
      const W = Math.round(frame.w * f)
      const H = Math.round(frame.h * f)
      const cv = document.createElement('canvas')
      cv.width = W
      cv.height = H
      const g = cv.getContext('2d')!
      g.fillStyle = '#3a3a3a'
      g.fillRect(0, 0, W, H)
      const jobs: Promise<void>[] = []
      for (let tx = Math.floor(x0 / TILE); tx <= Math.floor((x0 + W) / TILE); tx++)
        for (let ty = Math.floor(y0 / TILE); ty <= Math.floor((y0 + H) / TILE); ty++)
          jobs.push(
            new Promise<void>((res) => {
              const im = new Image()
              im.crossOrigin = 'anonymous'
              im.onload = () => (g.drawImage(im, tx * TILE - x0, ty * TILE - y0), res())
              im.onerror = () => res()
              im.src = SAT_TILE(zc, tx, ty)
            }),
          )
      await Promise.all(jobs)
      const mid = unproject(left + frame.x + frame.w / 2, top + frame.y + frame.h / 2, zoom)
      onImport({ image: cv.toDataURL('image/jpeg', 0.82), w: +wm.toFixed(2), l: +hm.toFixed(2), resize, centre: mid })
    } catch {
      setErr('Could not load the satellite picture. Check the internet connection and try again.')
    } finally {
      setBusy(null)
    }
  }

  // Tiles covering the view.
  const tiles: { x: number; y: number; key: string }[] = []
  const n = 2 ** zoom
  for (let tx = Math.floor(left / TILE); tx <= Math.floor((left + size.w) / TILE); tx++)
    for (let ty = Math.floor(top / TILE); ty <= Math.floor((top + size.h) / TILE); ty++) if (ty >= 0 && ty < n) tiles.push({ x: tx, y: ty, key: `${zoom}/${tx}/${ty}` })
  const wrap = (x: number) => ((x % n) + n) % n
  const tooBig = wm > 1500 || hm > 1500
  // The layout keeps its size: a smaller frame would leave part of it outside the new venue.
  const tooSmall = resize && current && (wm < current.w - 1 || hm < current.l - 1)

  return (
    <Modal title="Map the venue from satellite view" onClose={onClose} wide>
      <div className="space-y-3">
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            void go()
          }}
        >
          <div className="relative flex-1">
            <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-mute" />
            <input className="field w-full pl-8" autoFocus placeholder="Venue name and city, or paste a Google Maps link" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Find the venue" />
          </div>
          <button className="btn btn-primary" type="submit" disabled={busy === 'search'}>
            {busy === 'search' ? <Loader2 size={13} className="animate-spin" /> : <Search size={13} />} Find
          </button>
        </form>
        {err && <p className="text-[11px] text-amber-400">{err}</p>}
        {places && places.length > 0 && (
          <div className="grid gap-1 max-h-40 overflow-y-auto">
            {places.map((p, i) => (
              <button key={i} type="button" className="text-left rounded-lg px-3 py-1.5 hover:bg-raised border border-line" onClick={() => pick(p)}>
                <div className="text-xs font-medium flex items-center gap-1.5">
                  <MapPin size={12} /> {p.name}
                </div>
                <div className="text-[10px] text-mute">{p.detail}</div>
              </button>
            ))}
          </div>
        )}

        <div
          ref={el}
          className="relative h-[52vh] min-h-[280px] overflow-hidden rounded-lg border border-line bg-[#1b1b1b] select-none touch-none cursor-grab active:cursor-grabbing"
          onPointerDown={down}
          onPointerMove={(e) => (move(e), cornerMove(e))}
          onPointerUp={() => (up(), (corner.current = null))}
          onPointerCancel={() => (up(), (corner.current = null))}
          onDoubleClick={(e) => {
            const r = e.currentTarget.getBoundingClientRect()
            zoomBy(1, { x: e.clientX - r.left, y: e.clientY - r.top })
          }}
        >
          {tiles.map((t) => (
            <img key={t.key} src={SAT_TILE(zoom, wrap(t.x), t.y)} alt="" draggable={false} className="absolute pointer-events-none" style={{ left: t.x * TILE - left, top: t.y * TILE - top, width: TILE, height: TILE }} />
          ))}
          {labels &&
            tiles.map((t) => (
              <img key={`l${t.key}`} src={LABEL_TILE(zoom, wrap(t.x), t.y)} alt="" draggable={false} className="absolute pointer-events-none" style={{ left: t.x * TILE - left, top: t.y * TILE - top, width: TILE, height: TILE }} />
            ))}

          {/* The frame: everything inside it becomes the site plan. Outside is dimmed. */}
          <div className="absolute pointer-events-none border-2 border-white" style={{ left: frame.x, top: frame.y, width: frame.w, height: frame.h, boxShadow: '0 0 0 9999px rgba(0,0,0,0.45)' }}>
            <div className="absolute -top-7 left-0 rounded bg-white text-black text-[11px] font-semibold px-2 py-0.5 whitespace-nowrap">
              {wm < 1000 ? `${Math.round(wm)} × ${Math.round(hm)} m` : `${(wm / 1000).toFixed(2)} × ${(hm / 1000).toFixed(2)} km`}
            </div>
            {(['tl', 'tr', 'bl', 'br'] as const).map((k) => (
              <div
                key={k}
                data-handle="1"
                onPointerDown={cornerDown(k)}
                className="absolute h-4 w-4 rounded-sm bg-white border border-black pointer-events-auto"
                style={{ [k.includes('l') ? 'left' : 'right']: -9, [k.includes('t') ? 'top' : 'bottom']: -9, cursor: k === 'tl' || k === 'br' ? 'nwse-resize' : 'nesw-resize' }}
              />
            ))}
          </div>

          <div className="absolute right-2 top-2 flex flex-col gap-1">
            <button type="button" data-handle="1" className="btn btn-icon h-8 w-8 bg-panel" onClick={() => zoomBy(1)} aria-label="Zoom in">
              <Plus size={14} />
            </button>
            <button type="button" data-handle="1" className="btn btn-icon h-8 w-8 bg-panel" onClick={() => zoomBy(-1)} aria-label="Zoom out">
              <Minus size={14} />
            </button>
          </div>
          <div className="absolute left-2 bottom-1 text-[9px] text-white/80 pointer-events-none [text-shadow:0_1px_2px_#000]">Imagery © Esri, Maxar, Earthstar Geographics · Search © OpenStreetMap contributors</div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="text-[11px] text-mute leading-relaxed max-w-md">
            Drag the map so the venue sits inside the white frame, and drag the frame’s corners to fit it. Scroll or double-click to zoom in close.
            {tooBig && <span className="text-amber-400"> That’s a very big area: zoom in to the venue for a sharper picture.</span>}
            {tooSmall && (
              <span className="text-amber-400">
                {' '}
                The venue is now {Math.round(current.w)} × {Math.round(current.l)} m: with a smaller frame, parts of your layout may end up outside it. Make the frame bigger, or untick “Set venue size”.
              </span>
            )}
          </div>
          <div className="flex items-center gap-3">
            <Check label="Show place names" checked={labels} onChange={setLabels} />
            <Check label="Set venue size to the frame" checked={resize} onChange={setResize} />
            <button className="btn btn-primary" disabled={busy === 'import' || zoom < 14} title={zoom < 14 ? 'Zoom in to the venue first' : undefined} onClick={() => void importArea()}>
              {busy === 'import' ? <Loader2 size={13} className="animate-spin" /> : <MapPin size={13} />} Use this area
            </button>
          </div>
        </div>
      </div>
    </Modal>
  )
}
