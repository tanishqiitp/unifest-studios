// Picture tiles for the item libraries (decor, effects, set blocks, furniture), like Canva's element panel.
// Each item is built exactly as the 3D view builds it, photographed once on a small hidden canvas and kept
// as an image for the rest of the session. One renderer, one item at a time, closed again when idle.
import { Suspense, useRef, type ReactNode } from 'react'
import { createRoot, extend, useFrame, useThree, type ReconcilerRoot } from '@react-three/fiber'
import * as THREE from 'three'
import type { Decor, DecorKind, Project, SetKind } from '../types'
import { emptyProject } from '../lib/templates'
import { DECOR, newDecor } from '../lib/decor'
import { newPiece } from '../lib/setpieces'
import { newTable, TABLE_PRESETS } from '../lib/seating'
import type { ThumbSpec } from '../components/Thumb'

// <Canvas> registers the three.js classes; a bare root has to do it itself.
extend(THREE as unknown as Parameters<typeof extend>[0])

const W = 240
const H = 180
const noop = () => {}

// Built in the 3D modules (loaded only when a tile is first needed).
async function sceneFor(spec: ThumbSpec): Promise<{ node: ReactNode; frames: number; fit?: THREE.Box3 }> {
  const p: Project = { ...emptyProject('Thumb'), decks: [], truss: [], fixtures: [], screens: [], hoists: [], ground: [], tables: [], decor: [], set: [] }
  if (spec.type === 'decor') {
    const { DecorItems } = await import('./Decor3D')
    // 'mandap:floral' = a mandap in that style (the Wedding Planner's mandap designer).
    const [kind, style] = spec.kind.split(':') as [DecorKind, Decor['style']]
    const d = newDecor(kind, 0, 0, { z: 0, ...(style ? { style } : {}), ...(DECOR[kind].artwork ? { sponsor: 'YOUR BRAND' } : {}) })
    p.decor = [d]
        // Framed on the item's own size, so a chandelier's hanging cable doesn't shrink it to a dot.
    const fit = new THREE.Box3(new THREE.Vector3(-d.w / 2, 0, -d.d / 2), new THREE.Vector3(d.w / 2, d.h, d.d / 2))
    return { node: <DecorItems project={p} show motion dropAt={0} onInfo={noop} />, frames: 8, fit }
  }
  if (spec.type === 'set') {
    const { SetItems } = await import('./Set3D')
    p.set = [newPiece(spec.kind as SetKind, 0, 0)]
    return { node: <SetItems project={p} show dropAt={0} onInfo={noop} />, frames: 6 }
  }
  const { Furniture } = await import('./Viz3D')
  const pr = TABLE_PRESETS.find((t) => t.id === spec.kind) ?? TABLE_PRESETS[0]
  p.tables = [{ ...newTable(pr, 0, 0, '1'), ...(pr.kind === 'row' ? { w: Math.min(pr.w, 4) } : {}) }]
  return { node: <Furniture project={p} look="day" onInfo={noop} />, frames: 6 }
}

// Frames the camera on whatever was built, then captures the picture.
function Shot({ children, frames, fit, done }: { children: ReactNode; frames: number; fit?: THREE.Box3; done: (url: string) => void }) {
  const group = useRef<THREE.Group>(null)
  const n = useRef(0)
  const { camera, gl } = useThree()
  useFrame(() => {
    n.current++
    if (n.current === 2 || n.current === frames - 2) {
      // Particles move: measure where they are now, not where they started.
      group.current!.traverse((o) => void ((o as THREE.Points).isPoints && ((o as THREE.Points).geometry.boundingBox = null)))
      const box = fit?.clone() ?? new THREE.Box3().setFromObject(group.current!)
      if (box.isEmpty()) box.set(new THREE.Vector3(-1, 0, -1), new THREE.Vector3(1, 2, 1))
      const c = box.getCenter(new THREE.Vector3())
      const sz = box.getSize(new THREE.Vector3())
      const cam = camera as THREE.PerspectiveCamera
      // A three-quarter view from the front, a little above: how you'd photograph it in a catalogue.
      const az = THREE.MathUtils.degToRad(30)
      const el = THREE.MathUtils.degToRad(18)
      // Fit the box as seen from that angle, with a small margin, so every item fills its tile.
      const across = sz.x * Math.cos(az) + sz.z * Math.sin(az)
      const deep = sz.x * Math.sin(az) + sz.z * Math.cos(az)
      const tall = sz.y * Math.cos(el) + deep * Math.sin(el)
      const t = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2))
      const dist = Math.max(0.5, Math.max(tall / 2 / t, across / 2 / (t * cam.aspect)) * 1.18 + deep / 2)
      cam.position.set(c.x + Math.sin(az) * Math.cos(el) * dist, c.y + Math.sin(el) * dist, c.z + Math.cos(az) * Math.cos(el) * dist)
      cam.near = dist / 50
      cam.far = dist * 10
      cam.lookAt(c)
      cam.updateProjectionMatrix()
    }
    if (n.current === frames) done(gl.domElement.toDataURL('image/webp', 0.85))
  })
  return <group ref={group}>{children}</group>
}

let root: ReconcilerRoot<HTMLCanvasElement> | null = null
let canvas: HTMLCanvasElement | null = null
let idle: ReturnType<typeof setTimeout> | undefined
let chain: Promise<unknown> = Promise.resolve()

async function ensureRoot() {
  clearTimeout(idle)
  if (root) return root
  canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  root = createRoot(canvas)
  await root.configure({
    gl: { preserveDrawingBuffer: true, alpha: true, antialias: true, powerPreference: 'low-power' },
    size: { width: W, height: H, top: 0, left: 0 },
    dpr: 1,
    camera: { fov: 28, position: [4, 3, 6] },
    events: undefined,
    frameloop: 'always',
    flat: false,
  })
  return root
}

// Close the hidden renderer once nothing has been asked for a while, so it never holds a WebGL context.
function scheduleClose() {
  clearTimeout(idle)
  idle = setTimeout(() => {
    root?.unmount()
    root = null
    canvas = null
  }, 4000)
}

async function shoot(spec: ThumbSpec): Promise<string> {
  const { node, frames, fit } = await sceneFor(spec)
  const r = await ensureRoot()
  return new Promise<string>((resolve) => {
    let settled = false
    const finish = (url: string) => {
      if (settled) return
      settled = true
      clearTimeout(guard)
      resolve(url)
    }
    // A slow texture never blocks the queue: take whatever is drawn after a few seconds.
    const guard = setTimeout(() => finish(canvas?.toDataURL('image/webp', 0.85) ?? ''), 5000)
    r.render(
      <>
        <ambientLight intensity={1.1} />
        <hemisphereLight args={['#ffffff', '#5a5a66', 1.3]} />
        <directionalLight position={[4, 8, 6]} intensity={2.2} />
        <directionalLight position={[-6, 4, -4]} intensity={1.6} color="#cfe0ff" />
        <Suspense fallback={null}>
          <Shot key={`${spec.type}:${spec.kind}:${Math.random()}`} frames={frames} fit={fit} done={finish}>
            {node}
          </Shot>
        </Suspense>
      </>,
    )
  })
}

/** A picture of one library item (data URL). Requests run one after another on a single hidden renderer. */
export function thumb(spec: ThumbSpec): Promise<string> {
  const job = chain.then(() => shoot(spec)).finally(scheduleClose)
  chain = job.catch(() => undefined)
  return job
}
