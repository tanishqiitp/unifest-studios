import { useEffect, useMemo, useRef, useState } from 'react'
import { fxActive, type FxKind } from '../lib/show'
import { showNow } from '../lib/showPlayer'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js'
import { OBJLoader } from 'three/examples/jsm/loaders/OBJLoader.js'
import { FBXLoader } from 'three/examples/jsm/loaders/FBXLoader.js'
import { STLLoader } from 'three/examples/jsm/loaders/STLLoader.js'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import type { Brand, Decor, Project } from '../types'
import { DECOR } from '../lib/decor'
import { getModel } from '../lib/models'

type Info = { title: string; lines: string[] }
const rad = THREE.MathUtils.degToRad

// Everything placed in the Decor workspace: decor, special effects, sponsor branding and imported models.
export function DecorItems({ project, show, motion, dropAt = 0, onInfo }: { project: Project; show: boolean; motion: boolean; dropAt?: number; onInfo: (i: Info) => void }) {
  return (
    <>
      {(project.decor ?? []).map((d) => (
        <group
          key={d.id}
          position={[d.x, d.z, d.y]}
          rotation-y={-rad(d.rotation)}
          onClick={(e: ThreeEvent<MouseEvent>) => {
            e.stopPropagation()
            onInfo({ title: d.label || DECOR[d.kind].name, lines: [DECOR[d.kind].name, `${d.w} × ${d.d} m, ${d.h} m high`, ...(d.sponsor ? [`Sponsor: ${d.sponsor}`] : []), ...(DECOR[d.kind].effect ? [DECOR[d.kind].tip] : [])] })
          }}
        >
          <DecorMesh d={d} brand={project.brand} show={show} motion={motion} dropAt={dropAt} />
        </group>
      ))}
    </>
  )
}

function DecorMesh({ d, brand, show, motion, dropAt }: { d: Decor; brand?: Brand; show: boolean; motion: boolean; dropAt: number }) {
  const fx = DECOR[d.kind].effect
  if (fx) return <Effect d={d} show={show} motion={motion} dropAt={dropAt} />
  switch (d.kind) {
    case 'mandap':
      return <Mandap d={d} />
    case 'floral-arch':
      return <Arch d={d} />
    case 'flower-wall':
      return <FlowerWall d={d} />
    case 'drape':
      return <Drape d={d} />
    case 'pillar':
      return <Pillar d={d} />
    case 'chandelier':
      return <Chandelier d={d} show={show} />
    case 'centrepiece':
      return <Centrepiece d={d} />
    case 'photo-booth':
      return <Booth d={d} brand={brand} />
    case 'entrance-gate':
      return <Gate d={d} />
    case 'havan':
      return <Havan d={d} show={show} motion={motion} />
    case 'jhoola':
      return <Jhoola d={d} />
    case 'couple-sofa':
      return <CoupleSofa d={d} />
    case 'buffet':
      return <Buffet d={d} />
    case 'live-counter':
      return <LiveCounter d={d} />
    case 'floor-seating':
      return <FloorSeating d={d} />
    case 'mehendi-station':
      return <MehendiStation d={d} />
    case 'kalash':
      return <Kalash d={d} />
    case 'banana-tree':
      return <BananaTree d={d} />
    case 'banner':
    case 'standee':
    case 'flag':
    case 'backdrop':
      return <Artwork d={d} brand={brand} />
    case 'model':
      return <ImportedModel d={d} />
  }
}

// ---------------------------------------------------------------- decor

function MandapTraditional({ d }: { d: Decor }) {
  const r = Math.min(d.w, d.d) * 0.04 + 0.08
  const corners: [number, number][] = [
    [-d.w / 2 + r, -d.d / 2 + r],
    [d.w / 2 - r, -d.d / 2 + r],
    [-d.w / 2 + r, d.d / 2 - r],
    [d.w / 2 - r, d.d / 2 - r],
  ]
  return (
    <group>
      <mesh position={[0, 0.15, 0]} receiveShadow castShadow>
        <boxGeometry args={[d.w + 0.6, 0.3, d.d + 0.6]} />
        <meshStandardMaterial color="#efe6d6" roughness={0.6} />
      </mesh>
      {corners.map(([x, z], i) => (
        <group key={i} position={[x, 0.3, z]}>
          <mesh position={[0, (d.h - 0.9) / 2, 0]} castShadow>
            <cylinderGeometry args={[r, r * 1.2, d.h - 0.9, 16]} />
            <meshStandardMaterial color={d.color} roughness={0.4} metalness={0.2} />
          </mesh>
          <Blooms y={d.h - 0.9} r={r * 2.2} />
        </group>
      ))}
      <mesh position={[0, d.h - 0.35, 0]} castShadow>
        <coneGeometry args={[Math.hypot(d.w, d.d) / 2, 0.9, 4, 1]} />
        <meshStandardMaterial color={d.color} roughness={0.5} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, d.h - 0.85, 0]}>
        <boxGeometry args={[d.w, 0.12, d.d]} />
        <meshStandardMaterial color="#c9a14a" metalness={0.7} roughness={0.3} />
      </mesh>
    </group>
  )
}

// Mandap looks: traditional (default), floral, glass and South Indian.
function Mandap({ d }: { d: Decor }) {
  if (d.style === 'floral') return <MandapFloral d={d} />
  if (d.style === 'glass') return <MandapGlass d={d} />
  if (d.style === 'south') return <MandapSouth d={d} />
  return <MandapTraditional d={d} />
}

function mandapCorners(d: Decor, r: number): [number, number][] {
  return [
    [-d.w / 2 + r, -d.d / 2 + r],
    [d.w / 2 - r, -d.d / 2 + r],
    [-d.w / 2 + r, d.d / 2 - r],
    [d.w / 2 - r, d.d / 2 - r],
  ]
}

function MandapFloral({ d }: { d: Decor }) {
  const r = Math.min(d.w, d.d) * 0.04 + 0.08
  const ph = d.h - 0.9
  const n = Math.max(6, Math.round(ph / 0.22))
  const rr = Math.hypot(d.w, d.d) / 2
  const fringe = Math.ceil(d.w / 0.35)
  return (
    <group>
      <mesh position={[0, 0.15, 0]} receiveShadow castShadow>
        <boxGeometry args={[d.w + 0.6, 0.3, d.d + 0.6]} />
        <meshStandardMaterial color="#efe6d6" roughness={0.6} />
      </mesh>
      {mandapCorners(d, r).map(([x, z], i) => (
        <group key={i} position={[x, 0.3, z]}>
          <mesh position={[0, ph / 2, 0]} castShadow>
            <cylinderGeometry args={[r, r * 1.2, ph, 12]} />
            <meshStandardMaterial color="#3d5a2a" roughness={0.8} />
          </mesh>
          {Array.from({ length: n }, (_, k) => {
            const a = k * 2.4 + i
            return (
              <mesh key={k} position={[Math.cos(a) * r * 1.1, 0.1 + (k / n) * (ph - 0.1), Math.sin(a) * r * 1.1]}>
                <sphereGeometry args={[r * 1.1, 8, 6]} />
                <meshStandardMaterial color={k % 3 === 0 ? d.color : bloomColors[(k + i) % bloomColors.length]} roughness={0.8} />
              </mesh>
            )
          })}
        </group>
      ))}
      <mesh position={[0, d.h - 0.35, 0]} castShadow>
        <coneGeometry args={[rr, 0.9, 4, 1]} />
        <meshStandardMaterial color={d.color} roughness={0.8} side={THREE.DoubleSide} />
      </mesh>
      {[1, 0.7, 0.4].map((f, k) => (
        <Blooms key={k} y={d.h - 0.75 + k * 0.25} r={rr * f * 1.5} n={18 - k * 4} />
      ))}
      {[-1, 1].map((s) =>
        Array.from({ length: fringe }, (_, k) => (
          <mesh key={`${s}${k}`} position={[-d.w / 2 + ((k + 0.5) * d.w) / fringe, d.h - 1.05 - (k % 2) * 0.1, (s * d.d) / 2]}>
            <sphereGeometry args={[0.14, 8, 6]} />
            <meshStandardMaterial color={bloomColors[k % bloomColors.length]} roughness={0.8} />
          </mesh>
        )),
      )}
    </group>
  )
}

function MandapGlass({ d }: { d: Decor }) {
  const r = Math.min(d.w, d.d) * 0.03 + 0.07
  const ph = d.h - 0.5
  const lights: [number, number, number][] = []
  const nx = Math.ceil(d.w / 0.3)
  const nz = Math.ceil(d.d / 0.3)
  for (let i = 0; i <= nx; i++) for (const s of [-1, 1]) lights.push([-d.w / 2 + (i * d.w) / nx, d.h - 0.5, (s * d.d) / 2])
  for (let i = 1; i < nz; i++) for (const s of [-1, 1]) lights.push([(s * d.w) / 2, d.h - 0.5, -d.d / 2 + (i * d.d) / nz])
  const glass = <meshStandardMaterial color="#cfe6f2" transparent opacity={0.35} roughness={0.05} metalness={0.1} />
  return (
    <group>
      <mesh position={[0, 0.15, 0]} receiveShadow castShadow>
        <boxGeometry args={[d.w + 0.6, 0.3, d.d + 0.6]} />
        <meshStandardMaterial color="#f5f5f5" roughness={0.3} />
      </mesh>
      {mandapCorners(d, r).map(([x, z], i) => (
        <group key={i} position={[x, 0.3, z]}>
          <mesh position={[0, ph / 2, 0]}>
            <cylinderGeometry args={[r, r, ph, 16]} />
            {glass}
          </mesh>
          {Array.from({ length: Math.round(ph / 0.35) }, (_, k) => (
            <mesh key={k} position={[r * 1.1 * (k % 2 ? 1 : -1), 0.2 + k * 0.35, 0]}>
              <sphereGeometry args={[0.03, 6, 4]} />
              <meshBasicMaterial color="#ffd98a" />
            </mesh>
          ))}
        </group>
      ))}
      <mesh position={[0, d.h - 0.2, 0]}>
        <boxGeometry args={[d.w, 0.08, d.d]} />
        {glass}
      </mesh>
      <mesh position={[0, d.h - 0.5, 0]}>
        <boxGeometry args={[d.w, 0.06, d.d]} />
        <meshStandardMaterial color="#e9e9e9" metalness={0.6} roughness={0.2} transparent opacity={0.6} />
      </mesh>
      {lights.map((p, i) => (
        <mesh key={i} position={p}>
          <sphereGeometry args={[0.035, 6, 4]} />
          <meshBasicMaterial color="#ffd98a" />
        </mesh>
      ))}
    </group>
  )
}

function MandapSouth({ d }: { d: Decor }) {
  const r = Math.min(d.w, d.d) * 0.04 + 0.1
  const ph = d.h - 1.1
  const rr = Math.hypot(d.w, d.d) / 2
  return (
    <group>
      <mesh position={[0, 0.15, 0]} receiveShadow castShadow>
        <boxGeometry args={[d.w + 0.6, 0.3, d.d + 0.6]} />
        <meshStandardMaterial color="#d9c9a8" roughness={0.7} />
      </mesh>
      {mandapCorners(d, r).map(([x, z], i) => (
        <group key={i} position={[x, 0.3, z]}>
          <mesh position={[0, ph / 2, 0]} castShadow>
            <cylinderGeometry args={[r, r * 1.15, ph, 10]} />
            <meshStandardMaterial color="#6b4423" roughness={0.7} />
          </mesh>
          <mesh position={[0, ph, 0]}>
            <boxGeometry args={[r * 2.6, 0.12, r * 2.6]} />
            <meshStandardMaterial color="#4a2e17" roughness={0.7} />
          </mesh>
          {z > 0 && (
            <mesh position={[0, ph / 2, r * 1.9]} castShadow>
              <cylinderGeometry args={[r * 0.9, r, ph, 10]} />
              <meshStandardMaterial color="#9fbf6a" roughness={0.8} />
            </mesh>
          )}
          {z > 0 &&
            [-1, 1].map((s) => (
              <mesh key={s} position={[s * 0.25, ph + 0.05, r * 1.9]} rotation={[0.5, 0, s * 0.9]}>
                <boxGeometry args={[0.1, 0.012, 0.7]} />
                <meshStandardMaterial color="#3f7d2a" roughness={0.8} side={THREE.DoubleSide} />
              </mesh>
            ))}
        </group>
      ))}
      <mesh position={[0, d.h - 0.9, 0]}>
        <boxGeometry args={[d.w, 0.14, d.d]} />
        <meshStandardMaterial color="#4a2e17" roughness={0.7} />
      </mesh>
      <mesh position={[0, d.h - 0.45, 0]} rotation-y={Math.PI / 4} castShadow>
        <coneGeometry args={[rr, 0.9, 4, 1]} />
        <meshStandardMaterial color="#b5532f" roughness={0.9} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, d.h + 0.05, 0]}>
        <sphereGeometry args={[0.08, 8, 6]} />
        <meshStandardMaterial color="#c9a14a" metalness={0.7} roughness={0.3} />
      </mesh>
    </group>
  )
}

const bloomColors = ['#f7c6d2', '#ffffff', '#f4a6b8', '#ffd9a0', '#e86f8f']

function Blooms({ y, r, n = 9 }: { y: number; r: number; n?: number }) {
  return (
    <group position={[0, y, 0]}>
      {Array.from({ length: n }, (_, i) => {
        const a = (i / n) * Math.PI * 2
        return (
          <mesh key={i} position={[Math.cos(a) * r * 0.6, Math.sin(i * 2.1) * 0.1, Math.sin(a) * r * 0.6]}>
            <sphereGeometry args={[r * 0.35, 10, 8]} />
            <meshStandardMaterial color={bloomColors[i % bloomColors.length]} roughness={0.8} />
          </mesh>
        )
      })}
    </group>
  )
}

function Arch({ d }: { d: Decor }) {
  const R = d.w / 2
  const legs = Math.max(0, d.h - R)
  return (
    <group>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * R, legs / 2, 0]} castShadow>
          <cylinderGeometry args={[0.12, 0.12, legs, 10]} />
          <meshStandardMaterial color={d.color} roughness={0.8} />
        </mesh>
      ))}
      <mesh position={[0, legs, 0]} castShadow>
        <torusGeometry args={[R, 0.22, 10, 40, Math.PI]} />
        <meshStandardMaterial color={d.color} roughness={0.85} />
      </mesh>
      {Array.from({ length: 14 }, (_, i) => {
        const a = (i / 13) * Math.PI
        return (
          <mesh key={i} position={[Math.cos(a) * R, legs + Math.sin(a) * R, 0.15]}>
            <sphereGeometry args={[0.2, 10, 8]} />
            <meshStandardMaterial color={bloomColors[i % bloomColors.length]} roughness={0.8} />
          </mesh>
        )
      })}
    </group>
  )
}

function flowerTexture(color: string) {
  const c = document.createElement('canvas')
  c.width = c.height = 256
  const g = c.getContext('2d')!
  g.fillStyle = '#2f3b2a'
  g.fillRect(0, 0, 256, 256)
  const cols = [color, '#ffffff', '#f7c6d2', '#ffd9a0', '#e86f8f']
  for (let i = 0; i < 420; i++) {
    g.fillStyle = cols[i % cols.length]
    g.beginPath()
    g.arc((i * 97) % 256, (i * 57 + (i % 7) * 13) % 256, 7 + (i % 5), 0, Math.PI * 2)
    g.fill()
  }
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  return t
}

function FlowerWall({ d }: { d: Decor }) {
  const tex = useMemo(() => {
    const t = flowerTexture(d.color)
    t.repeat.set(Math.max(1, d.w / 1.5), Math.max(1, d.h / 1.5))
    return t
  }, [d.color, d.w, d.h])
  useEffect(() => () => tex.dispose(), [tex])
  return (
    <mesh position={[0, d.h / 2, 0]} castShadow>
      <boxGeometry args={[d.w, d.h, Math.max(0.1, d.d)]} />
      <meshStandardMaterial map={tex} roughness={0.9} />
    </mesh>
  )
}

function Drape({ d }: { d: Decor }) {
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(d.w, d.h, Math.max(8, Math.round(d.w * 6)), 1)
    const pos = g.attributes.position
    for (let i = 0; i < pos.count; i++) pos.setZ(i, Math.sin((pos.getX(i) / d.w) * Math.PI * Math.max(4, d.w * 2)) * 0.12)
    g.computeVertexNormals()
    return g
  }, [d.w, d.h])
  return (
    <mesh geometry={geo} position={[0, d.h / 2, 0]} castShadow>
      <meshStandardMaterial color={d.color} roughness={0.9} side={THREE.DoubleSide} transparent opacity={0.92} />
    </mesh>
  )
}

function Pillar({ d }: { d: Decor }) {
  const r = Math.min(d.w, d.d) / 2
  return (
    <group>
      <mesh position={[0, d.h / 2, 0]} castShadow>
        <cylinderGeometry args={[r * 0.6, r * 0.8, d.h, 16]} />
        <meshStandardMaterial color={d.color} roughness={0.5} />
      </mesh>
      <Blooms y={d.h} r={r * 1.3} n={7} />
    </group>
  )
}

function Chandelier({ d, show }: { d: Decor; show: boolean }) {
  const r = d.w / 2
  return (
    <group>
      <mesh position={[0, d.h + 3, 0]}>
        <cylinderGeometry args={[0.01, 0.01, 6, 4]} />
        <meshBasicMaterial color="#555" />
      </mesh>
      <mesh position={[0, d.h * 0.6, 0]}>
        <coneGeometry args={[r, d.h * 0.8, 20, 1, true]} />
        <meshStandardMaterial color={d.color} metalness={0.9} roughness={0.15} transparent opacity={0.5} side={THREE.DoubleSide} />
      </mesh>
      {Array.from({ length: 12 }, (_, i) => {
        const a = (i / 12) * Math.PI * 2
        return (
          <mesh key={i} position={[Math.cos(a) * r * 0.9, 0.15, Math.sin(a) * r * 0.9]}>
            <sphereGeometry args={[0.05, 8, 6]} />
            <meshBasicMaterial color={show ? [4, 3.4, 2.2] : '#ffe9b0'} toneMapped={!show} />
          </mesh>
        )
      })}
    </group>
  )
}

function Centrepiece({ d }: { d: Decor }) {
  return (
    <group>
      <mesh position={[0, d.h * 0.4, 0]}>
        <cylinderGeometry args={[0.03, 0.08, d.h * 0.8, 8]} />
        <meshStandardMaterial color="#c9a14a" metalness={0.8} roughness={0.3} />
      </mesh>
      <Blooms y={d.h * 0.85} r={d.w * 0.5} n={6} />
    </group>
  )
}

function Booth({ d, brand }: { d: Decor; brand?: Brand }) {
  return (
    <group>
      <Artwork d={{ ...d, d: 0.1, z: 0 }} brand={brand} />
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * (d.w / 2), d.h / 2, d.d / 2]} castShadow>
          <boxGeometry args={[0.1, d.h, d.d]} />
          <meshStandardMaterial color={d.color} />
        </mesh>
      ))}
    </group>
  )
}

function Gate({ d }: { d: Decor }) {
  const tw = Math.min(1.2, d.w * 0.18)
  return (
    <group>
      {[-1, 1].map((s) => (
        <group key={s} position={[s * (d.w / 2 - tw / 2), 0, 0]}>
          <mesh position={[0, d.h * 0.42, 0]} castShadow>
            <boxGeometry args={[tw, d.h * 0.84, d.d]} />
            <meshStandardMaterial color={d.color} roughness={0.6} />
          </mesh>
          <mesh position={[0, d.h * 0.9, 0]}>
            <sphereGeometry args={[tw * 0.45, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <meshStandardMaterial color="#c9a14a" metalness={0.7} roughness={0.3} />
          </mesh>
        </group>
      ))}
      <mesh position={[0, d.h * 0.62, 0]} castShadow>
        <torusGeometry args={[d.w / 2 - tw, 0.25, 8, 30, Math.PI]} />
        <meshStandardMaterial color={d.color} roughness={0.6} />
      </mesh>
      <mesh position={[0, d.h * 0.62 + 0.1, 0.05]}>
        <torusGeometry args={[d.w / 2 - tw, 0.18, 6, 30, Math.PI]} />
        <meshStandardMaterial color="#f7c6d2" roughness={0.9} />
      </mesh>
    </group>
  )
}

// ---------------------------------------------------------------- rituals and catering

function Havan({ d, show, motion }: { d: Decor; show: boolean; motion: boolean }) {
  const f1 = useRef<THREE.Mesh>(null)
  const f2 = useRef<THREE.Mesh>(null)
  const live = show || motion
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    if (f1.current) f1.current.scale.set(1 + (live ? Math.sin(t * 9) * 0.1 : 0), 1 + (live ? Math.sin(t * 13) * 0.18 : 0), 1)
    if (f2.current) f2.current.scale.set(1 + (live ? Math.sin(t * 11 + 1) * 0.12 : 0), 1 + (live ? Math.sin(t * 17 + 2) * 0.2 : 0), 1)
  })
  const bh = d.h * 0.85
  return (
    <group>
      <mesh position={[0, bh / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[d.w, bh, d.d]} />
        <meshStandardMaterial color="#9c4a32" roughness={0.85} />
      </mesh>
      <mesh position={[0, bh, 0]}>
        <boxGeometry args={[d.w * 1.06, d.h * 0.08, d.d * 1.06]} />
        <meshStandardMaterial color={d.color} metalness={0.8} roughness={0.35} />
      </mesh>
      <mesh position={[0, bh + 0.01, 0]}>
        <boxGeometry args={[d.w * 0.78, d.h * 0.1, d.d * 0.78]} />
        <meshStandardMaterial color="#2a1d16" roughness={1} />
      </mesh>
      {[0.3, -0.3].map((s) => (
        <mesh key={s} position={[0, bh + 0.05, s * d.d * 0.2]} rotation={[0, 0, Math.PI / 2 + s]}>
          <cylinderGeometry args={[0.03, 0.035, d.w * 0.6, 6]} />
          <meshStandardMaterial color="#5a3a22" roughness={0.9} />
        </mesh>
      ))}
      <mesh ref={f1} position={[0, bh + d.h * 0.4, 0]}>
        <coneGeometry args={[d.w * 0.2, d.h * 0.8, 8]} />
        <meshStandardMaterial color="#ff7a1a" emissive="#ff5a00" emissiveIntensity={show ? 3 : 1.5} transparent opacity={0.9} />
      </mesh>
      <mesh ref={f2} position={[0, bh + d.h * 0.28, 0]}>
        <coneGeometry args={[d.w * 0.12, d.h * 0.55, 8]} />
        <meshStandardMaterial color="#ffd54a" emissive="#ffb300" emissiveIntensity={show ? 3 : 1.5} />
      </mesh>
    </group>
  )
}

function Jhoola({ d }: { d: Decor }) {
  const L = Math.hypot(d.d / 2, d.h)
  const ang = Math.atan2(d.d / 2, d.h)
  const sy = Math.min(0.6, d.h * 0.25)
  const sw = d.w * 0.7
  const sd = Math.min(0.5, d.d * 0.45)
  const garland = Math.ceil(d.w / 0.18)
  return (
    <group>
      {[-1, 1].map((sx) =>
        [-1, 1].map((sz) => (
          <mesh key={`${sx}${sz}`} position={[sx * (d.w / 2 - 0.05), d.h / 2, (sz * d.d) / 4]} rotation={[sz * ang, 0, 0]} castShadow>
            <cylinderGeometry args={[0.05, 0.06, L, 8]} />
            <meshStandardMaterial color={d.color} metalness={0.4} roughness={0.5} />
          </mesh>
        )),
      )}
      <mesh position={[0, d.h, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.06, 0.06, d.w, 8]} />
        <meshStandardMaterial color={d.color} metalness={0.4} roughness={0.5} />
      </mesh>
      {Array.from({ length: garland }, (_, i) => (
        <mesh key={i} position={[-d.w / 2 + ((i + 0.5) * d.w) / garland, d.h - 0.12 - (i % 2) * 0.08, 0]}>
          <sphereGeometry args={[0.09, 8, 6]} />
          <meshStandardMaterial color={i % 3 === 0 ? '#ffffff' : '#f59e0b'} roughness={0.8} />
        </mesh>
      ))}
      {[-1, 1].map((sx) =>
        [-1, 1].map((sz) => (
          <mesh key={`${sx}${sz}`} position={[sx * (sw / 2 - 0.03), (sy + d.h) / 2, sz * (sd / 2 - 0.03)]}>
            <cylinderGeometry args={[0.012, 0.012, d.h - sy, 4]} />
            <meshStandardMaterial color="#c9a14a" roughness={0.6} />
          </mesh>
        )),
      )}
      <mesh position={[0, sy, 0]} castShadow>
        <boxGeometry args={[sw, 0.08, sd]} />
        <meshStandardMaterial color="#7a1f2b" roughness={0.7} />
      </mesh>
      <mesh position={[0, sy + 0.3, -sd / 2 + 0.04]} castShadow>
        <boxGeometry args={[sw, 0.55, 0.08]} />
        <meshStandardMaterial color="#7a1f2b" roughness={0.7} />
      </mesh>
      {Array.from({ length: 5 }, (_, i) => (
        <mesh key={i} position={[-sw / 2 + 0.1 + (i * (sw - 0.2)) / 4, sy + 0.08, 0.05]}>
          <sphereGeometry args={[0.09, 8, 6]} />
          <meshStandardMaterial color={['#f59e0b', '#ffffff', '#e86f8f'][i % 3]} roughness={0.8} />
        </mesh>
      ))}
    </group>
  )
}

function CoupleSofa({ d }: { d: Decor }) {
  const sh = 0.42
  const gold = <meshStandardMaterial color="#c9a14a" metalness={0.7} roughness={0.3} />
  return (
    <group>
      <mesh position={[0, sh / 2 + 0.06, 0]} castShadow receiveShadow>
        <boxGeometry args={[d.w, sh, d.d]} />
        <meshStandardMaterial color={d.color} roughness={0.7} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * d.w * 0.25, sh + 0.14, d.d * 0.08]}>
          <boxGeometry args={[d.w * 0.44, 0.16, d.d * 0.7]} />
          <meshStandardMaterial color="#9b2c3a" roughness={0.8} />
        </mesh>
      ))}
      <mesh position={[0, d.h * 0.5 + 0.1, -d.d / 2 + 0.1]} castShadow>
        <boxGeometry args={[d.w, d.h - 0.2, 0.18]} />
        <meshStandardMaterial color={d.color} roughness={0.7} />
      </mesh>
      <mesh position={[0, d.h * 0.5 + 0.1, -d.d / 2 + 0.2]}>
        <boxGeometry args={[d.w * 0.82, d.h * 0.6, 0.04]} />
        <meshStandardMaterial color="#5a1420" roughness={0.9} />
      </mesh>
      <mesh position={[0, d.h - 0.1, -d.d / 2 + 0.1]} scale={[1, 0.6, 0.35]}>
        <sphereGeometry args={[d.w * 0.2, 14, 10]} />
        {gold}
      </mesh>
      {[-1, 1].map((s) => (
        <group key={s}>
          <mesh position={[s * (d.w / 2 - 0.09), 0.6, 0]} castShadow>
            <boxGeometry args={[0.18, 0.32, d.d]} />
            <meshStandardMaterial color={d.color} roughness={0.7} />
          </mesh>
          <mesh position={[s * (d.w / 2 - 0.09), d.h - 0.25, -d.d / 2 + 0.1]}>
            <sphereGeometry args={[0.09, 8, 6]} />
            {gold}
          </mesh>
          {[-1, 1].map((f) => (
            <mesh key={f} position={[s * (d.w / 2 - 0.09), 0.25, f * (d.d / 2 - 0.1)]}>
              <boxGeometry args={[0.1, 0.1, 0.1]} />
              {gold}
            </mesh>
          ))}
        </group>
      ))}
      <mesh position={[0, sh + 0.06, d.d / 2 - 0.01]}>
        <boxGeometry args={[d.w, 0.05, 0.03]} />
        {gold}
      </mesh>
    </group>
  )
}

function Buffet({ d }: { d: Decor }) {
  const th = d.h * 0.8
  const n = d.w >= 2.6 ? 5 : Math.max(2, Math.floor(d.w / 0.6))
  return (
    <group>
      <mesh position={[0, th / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[d.w, th, d.d]} />
        <meshStandardMaterial color={d.color} roughness={0.9} />
      </mesh>
      <mesh position={[0, th + 0.02, 0]}>
        <boxGeometry args={[d.w + 0.05, 0.04, d.d + 0.05]} />
        <meshStandardMaterial color="#c9a14a" metalness={0.6} roughness={0.4} />
      </mesh>
      {Array.from({ length: n }, (_, i) => {
        const x = -d.w / 2 + ((i + 0.5) * d.w) / n
        const w = Math.min(0.5, (d.w / n) * 0.8)
        return (
          <group key={i} position={[x, th + 0.04, -d.d * 0.12]}>
            <mesh position={[0, 0.04, 0]}>
              <boxGeometry args={[w, 0.08, d.d * 0.4]} />
              <meshStandardMaterial color="#444" metalness={0.5} roughness={0.5} />
            </mesh>
            <mesh position={[0, 0.15, 0]} castShadow>
              <boxGeometry args={[w, 0.14, d.d * 0.42]} />
              <meshStandardMaterial color="#d8d8d8" metalness={0.9} roughness={0.25} />
            </mesh>
            <mesh position={[0, 0.22, 0]} scale={[1, 0.55, 1]}>
              <sphereGeometry args={[Math.min(w, d.d * 0.42) / 2, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
              <meshStandardMaterial color="#e6e6e6" metalness={0.9} roughness={0.2} />
            </mesh>
          </group>
        )
      })}
      <mesh position={[0, th + 0.4, d.d * 0.32]}>
        <boxGeometry args={[d.w * 0.96, 0.34, 0.015]} />
        <meshStandardMaterial color="#cfe6f2" transparent opacity={0.3} roughness={0.05} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * d.w * 0.48, th + 0.25, d.d * 0.32]}>
          <cylinderGeometry args={[0.012, 0.012, 0.5, 6]} />
          <meshStandardMaterial color="#aaa" metalness={0.8} />
        </mesh>
      ))}
    </group>
  )
}

function LiveCounter({ d }: { d: Decor }) {
  const ch = Math.min(0.9, d.h * 0.4)
  const rh = d.h - 0.5
  const stripes = Math.max(4, Math.round(d.w / 0.3))
  return (
    <group>
      <mesh position={[0, ch / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[d.w, ch, d.d]} />
        <meshStandardMaterial color="#3a2a22" roughness={0.8} />
      </mesh>
      <mesh position={[0, ch + 0.025, 0]}>
        <boxGeometry args={[d.w + 0.06, 0.05, d.d + 0.06]} />
        <meshStandardMaterial color="#d8d8d8" metalness={0.8} roughness={0.3} />
      </mesh>
      <mesh position={[-d.w * 0.22, ch + 0.08, 0]}>
        <cylinderGeometry args={[Math.min(0.3, d.d * 0.3), Math.min(0.3, d.d * 0.3), 0.04, 20]} />
        <meshStandardMaterial color="#1a1a1a" metalness={0.7} roughness={0.4} />
      </mesh>
      {[-1, 1].flatMap((sx) =>
        [-1, 1].map((sz) => (
          <mesh key={`${sx}${sz}`} position={[sx * (d.w / 2 - 0.04), (ch + rh) / 2, sz * (d.d / 2 - 0.04)]}>
            <cylinderGeometry args={[0.035, 0.035, rh - ch, 8]} />
            <meshStandardMaterial color="#555" metalness={0.8} roughness={0.3} />
          </mesh>
        )),
      )}
      {Array.from({ length: stripes }, (_, i) => (
        <mesh key={i} position={[-d.w / 2 + ((i + 0.5) * d.w) / stripes, rh + 0.02, 0]} castShadow>
          <boxGeometry args={[d.w / stripes, 0.06, d.d + 0.3]} />
          <meshStandardMaterial color={i % 2 ? '#ffffff' : d.color} roughness={0.8} />
        </mesh>
      ))}
      <mesh position={[0, d.h - 0.23, d.d / 2]} castShadow>
        <boxGeometry args={[d.w, 0.44, 0.06]} />
        <meshStandardMaterial color="#1f1f1f" roughness={0.6} />
      </mesh>
      <mesh position={[0, d.h - 0.2, d.d / 2 + 0.035]}>
        <boxGeometry args={[d.w * 0.7, 0.12, 0.01]} />
        <meshStandardMaterial color="#ffd98a" emissive="#ffb300" emissiveIntensity={0.4} />
      </mesh>
      <mesh position={[0, d.h - 0.35, d.d / 2 + 0.035]}>
        <boxGeometry args={[d.w * 0.45, 0.05, 0.01]} />
        <meshStandardMaterial color="#ffffff" />
      </mesh>
    </group>
  )
}

function FloorSeating({ d }: { d: Decor }) {
  const n = Math.max(2, Math.floor(d.w / 0.75))
  const cols = [d.color, '#c0392b', '#e8a317', '#7a1f2b']
  return (
    <group>
      <mesh position={[0, 0.05, 0]} castShadow receiveShadow>
        <boxGeometry args={[d.w, 0.1, d.d]} />
        <meshStandardMaterial color="#6b4423" roughness={0.8} />
      </mesh>
      <mesh position={[0, 0.15, 0]} receiveShadow>
        <boxGeometry args={[d.w - 0.1, 0.1, d.d - 0.1]} />
        <meshStandardMaterial color="#f5f0e6" roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.205, 0]}>
        <boxGeometry args={[d.w - 0.5, 0.01, d.d - 0.5]} />
        <meshStandardMaterial color={d.color} roughness={0.9} />
      </mesh>
      {Array.from({ length: n }, (_, i) => (
        <mesh key={i} position={[-d.w / 2 + ((i + 0.5) * d.w) / n, 0.34, -d.d / 2 + 0.25]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.13, 0.13, (d.w / n) * 0.9, 12]} />
          <meshStandardMaterial color={cols[i % cols.length]} roughness={0.85} />
        </mesh>
      ))}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * d.w * 0.3, 0.3, d.d * 0.28]} rotation={[0, s * 0.3, 0]}>
          <boxGeometry args={[0.4, 0.12, 0.4]} />
          <meshStandardMaterial color={s > 0 ? '#e8a317' : '#c0392b'} roughness={0.85} />
        </mesh>
      ))}
    </group>
  )
}

function MehendiStation({ d }: { d: Decor }) {
  const wood = <meshStandardMaterial color="#6b4423" roughness={0.7} />
  return (
    <group>
      <group position={[-d.w * 0.3, 0, d.d * 0.2]}>
        <mesh position={[0, 0.3, 0]} castShadow>
          <cylinderGeometry args={[0.2, 0.2, 0.06, 16]} />
          <meshStandardMaterial color={d.color} roughness={0.8} />
        </mesh>
        {[0, 1, 2].map((i) => (
          <mesh key={i} position={[Math.cos((i * Math.PI * 2) / 3) * 0.13, 0.14, Math.sin((i * Math.PI * 2) / 3) * 0.13]}>
            <cylinderGeometry args={[0.02, 0.02, 0.28, 6]} />
            {wood}
          </mesh>
        ))}
      </group>
      <group position={[d.w * 0.05, 0, -d.d * 0.15]} rotation-y={-Math.PI / 2}>
        <mesh position={[0, 0.45, 0]} castShadow>
          <boxGeometry args={[0.5, 0.06, 0.5]} />
          <meshStandardMaterial color="#7a1f2b" roughness={0.8} />
        </mesh>
        <mesh position={[0, 0.68, -0.22]} castShadow>
          <boxGeometry args={[0.5, 0.45, 0.06]} />
          <meshStandardMaterial color="#7a1f2b" roughness={0.8} />
        </mesh>
        {[-1, 1].flatMap((sx) =>
          [-1, 1].map((sz) => (
            <mesh key={`${sx}${sz}`} position={[sx * 0.21, 0.21, sz * 0.21]}>
              <cylinderGeometry args={[0.025, 0.025, 0.42, 6]} />
              {wood}
            </mesh>
          )),
        )}
      </group>
      <group position={[d.w * 0.35, 0, d.d * 0.2]}>
        <mesh position={[0, 0.5, 0]} castShadow>
          <cylinderGeometry args={[0.22, 0.22, 0.04, 16]} />
          <meshStandardMaterial color="#c9a14a" metalness={0.6} roughness={0.4} />
        </mesh>
        <mesh position={[0, 0.25, 0]}>
          <cylinderGeometry args={[0.03, 0.12, 0.5, 8]} />
          {wood}
        </mesh>
        {[-1, 0, 1].map((i) => (
          <mesh key={i} position={[i * 0.08, 0.56, 0]} rotation={[0, 0, i * 0.4]}>
            <coneGeometry args={[0.025, 0.12, 6]} />
            <meshStandardMaterial color="#5a3a1a" />
          </mesh>
        ))}
      </group>
    </group>
  )
}

function Kalash({ d }: { d: Decor }) {
  const r = d.w / 2
  const brass = <meshStandardMaterial color={d.color} metalness={0.85} roughness={0.3} />
  return (
    <group>
      <mesh position={[0, d.h * 0.28, 0]} scale={[1, 0.85, 1]} castShadow>
        <sphereGeometry args={[r * 0.95, 16, 12]} />
        {brass}
      </mesh>
      <mesh position={[0, d.h * 0.5, 0]}>
        <cylinderGeometry args={[r * 0.5, r * 0.45, d.h * 0.12, 14]} />
        {brass}
      </mesh>
      <mesh position={[0, d.h * 0.57, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[r * 0.55, r * 0.07, 6, 16]} />
        {brass}
      </mesh>
      <mesh position={[0, d.h * 0.42, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[r * 0.6, r * 0.06, 6, 16]} />
        <meshStandardMaterial color="#c0392b" roughness={0.8} />
      </mesh>
      {Array.from({ length: 7 }, (_, i) => {
        const a = (i / 7) * Math.PI * 2
        return (
          <group key={i} position={[Math.cos(a) * r * 0.35, d.h * 0.58, Math.sin(a) * r * 0.35]} rotation={[0, -a, 0]}>
            <mesh position={[r * 0.3, d.h * 0.1, 0]} rotation={[0, 0, -0.5]} scale={[1, 1, 0.35]}>
              <coneGeometry args={[r * 0.28, d.h * 0.3, 6]} />
              <meshStandardMaterial color="#3f7d2a" roughness={0.8} />
            </mesh>
          </group>
        )
      })}
      <mesh position={[0, d.h * 0.72, 0]} scale={[1, 1.15, 1]}>
        <sphereGeometry args={[r * 0.48, 12, 10]} />
        <meshStandardMaterial color="#7a4a22" roughness={1} />
      </mesh>
    </group>
  )
}

function BananaTree({ d }: { d: Decor }) {
  const ph = Math.min(0.4, d.h * 0.12)
  const top = d.h * 0.7
  const lw = d.w * 0.28
  return (
    <group>
      <mesh position={[0, ph / 2, 0]} castShadow>
        <cylinderGeometry args={[d.w * 0.3, d.w * 0.22, ph, 14]} />
        <meshStandardMaterial color="#b5532f" roughness={0.9} />
      </mesh>
      <mesh position={[0, ph + (top - ph) / 2, 0]} castShadow>
        <cylinderGeometry args={[d.w * 0.07, d.w * 0.11, top - ph, 10]} />
        <meshStandardMaterial color="#9fbf6a" roughness={0.85} />
      </mesh>
      {Array.from({ length: 8 }, (_, i) => {
        const L = d.h * (0.32 + (i % 3) * 0.04)
        return (
          <group key={i} position={[0, top, 0]} rotation-y={(i / 8) * Math.PI * 2}>
            <group rotation-x={-0.55 + (i % 3) * 0.4}>
              <mesh position={[0, 0, L / 2]} castShadow>
                <boxGeometry args={[lw, 0.015, L]} />
                <meshStandardMaterial color={i % 2 ? '#3f8a2b' : '#4f9a35'} roughness={0.8} side={THREE.DoubleSide} />
              </mesh>
            </group>
          </group>
        )
      })}
    </group>
  )
}

// Banners, standees, flags and backdrops: the uploaded artwork, else the brand logo, else the sponsor name.
function useArtwork(d: Decor, brand?: Brand) {
  const [tex, setTex] = useState<THREE.Texture | null>(null)
  useEffect(() => {
    const src = d.image ?? (d.sponsor ? undefined : brand?.logo)
    let t: THREE.Texture
    if (src) {
      t = new THREE.TextureLoader().load(src)
    } else {
      const c = document.createElement('canvas')
      const ratio = d.w / Math.max(0.1, d.h)
      c.width = 512
      c.height = Math.max(64, Math.round(512 / ratio))
      const g = c.getContext('2d')!
      g.fillStyle = brand?.color && !d.sponsor ? brand.color : d.color
      g.fillRect(0, 0, c.width, c.height)
      const text = (d.sponsor || brand?.name || d.label || 'Your logo').toUpperCase()
      g.fillStyle = isLight(g.fillStyle as string) ? '#000' : '#fff'
      g.textAlign = 'center'
      g.textBaseline = 'middle'
      let fs = Math.min(c.height * 0.3, 90)
      g.font = `700 ${fs}px Inter, sans-serif`
      while (g.measureText(text).width > c.width * 0.85 && fs > 10) g.font = `700 ${(fs -= 4)}px Inter, sans-serif`
      g.fillText(text, c.width / 2, c.height / 2)
      t = new THREE.CanvasTexture(c)
    }
    t.colorSpace = THREE.SRGBColorSpace
    t.anisotropy = 8
    setTex(t)
    return () => t.dispose()
  }, [d.image, d.sponsor, d.label, d.color, d.w, d.h, brand?.logo, brand?.name, brand?.color])
  return tex
}

function isLight(hex: string) {
  const c = new THREE.Color(hex)
  return c.r * 0.3 + c.g * 0.59 + c.b * 0.11 > 0.6
}

function Artwork({ d, brand }: { d: Decor; brand?: Brand }) {
  const tex = useArtwork(d, brand)
  const stand = d.kind === 'standee' || d.kind === 'flag'
  const faceH = d.kind === 'flag' ? d.h * 0.75 : d.h
  const y0 = d.kind === 'flag' ? d.h - faceH : 0
  return (
    <group>
      {/* Keyed on the texture: three.js only picks up a map that arrives after the material was built if it rebuilds. */}
      <mesh key={tex?.uuid ?? 'blank'} position={[0, y0 + faceH / 2, 0]} castShadow>
        <boxGeometry args={[d.w, faceH, Math.max(0.02, Math.min(0.1, d.d))]} />
        <meshStandardMaterial attach="material-0" color="#222" />
        <meshStandardMaterial attach="material-1" color="#222" />
        <meshStandardMaterial attach="material-2" color="#222" />
        <meshStandardMaterial attach="material-3" color="#222" />
        <meshStandardMaterial attach="material-4" map={tex} roughness={0.6} />
        <meshStandardMaterial attach="material-5" map={d.kind === 'flag' ? tex : null} color={d.kind === 'flag' ? '#fff' : '#333'} roughness={0.6} />
      </mesh>
      {stand && (
        <mesh position={[d.kind === 'flag' ? -d.w / 2 : 0, d.h / 2, d.kind === 'flag' ? 0 : -0.05]}>
          <cylinderGeometry args={[0.02, 0.02, d.h, 6]} />
          <meshStandardMaterial color="#888" metalness={0.8} />
        </mesh>
      )}
      {d.kind === 'standee' && (
        <mesh position={[0, 0.04, 0]}>
          <boxGeometry args={[d.w, 0.08, 0.25]} />
          <meshStandardMaterial color="#999" metalness={0.8} roughness={0.3} />
        </mesh>
      )}
      {d.kind === 'banner' &&
        [-1, 1].map((s) => (
          <mesh key={s} position={[(s * d.w) / 2, d.h / 2, -0.03]}>
            <boxGeometry args={[0.05, d.h, 0.05]} />
            <meshStandardMaterial color="#555" metalness={0.8} />
          </mesh>
        ))}
    </group>
  )
}

// ---------------------------------------------------------------- special effects

// Each effect is a small particle system that loops while the effect is set to fire.
function Effect({ d, show, motion, dropAt }: { d: Decor; show: boolean; motion: boolean; dropAt: number }) {
  const kind = d.kind
  const N = kind === 'smoke' ? 40 : kind === 'firework' ? 260 : kind === 'confetti' ? 220 : kind === 'bubble' ? 60 : 180
  const pts = useRef<THREE.Points>(null)
  const state = useMemo(() => {
    const pos = new Float32Array(N * 3)
    const col = new Float32Array(N * 3)
    const vel = new Float32Array(N * 3)
    const age = new Float32Array(N).map(() => Math.random())
    return { pos, col, vel, age }
  }, [N])
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(state.pos, 3))
    g.setAttribute('color', new THREE.BufferAttribute(state.col, 3))
    return g
  }, [state])
  const mat = useMemo(
    () =>
      new THREE.PointsMaterial({
        size: kind === 'smoke' ? 1.6 : kind === 'bubble' ? 0.18 : kind === 'confetti' ? 0.09 : 0.07,
        map: kind === 'smoke' ? softDot : dot,
        vertexColors: true,
        transparent: true,
        depthWrite: false,
        blending: kind === 'smoke' || kind === 'confetti' || kind === 'bubble' ? THREE.NormalBlending : THREE.AdditiveBlending,
        opacity: kind === 'smoke' ? 0.35 : 1,
        toneMapped: false,
      }),
    [kind],
  )
  useEffect(() => () => (geo.dispose(), mat.dispose()), [geo, mat])
  const k = d.intensity ?? 0.8
  const base = useMemo(() => new THREE.Color(d.color), [d.color])
  const tmp = useMemo(() => new THREE.Color(), [])
  const steady = (d.fire ?? true) && motion
  const cycle = kind === 'firework' ? 3 : kind === 'confetti' ? 4 : 1.4

  useFrame(({ clock }, dt) => {
    // During a drop every effect fires for 4 seconds, even ones switched off.
    const sinceDrop = (performance.now() - dropAt) / 1000
    // While a show is open its effects cues decide when each effect fires.
    const sn = showNow()
    const cued = sn ? fxActive(sn.show, sn.t, kind as FxKind) : steady
    const firing = cued || (dropAt > 0 && sinceDrop >= 0 && sinceDrop < 4)
    const { pos, col, vel, age } = state
    const t = clock.elapsedTime
    const H = d.h * k
    for (let i = 0; i < N; i++) {
      age[i] += dt / cycle
      const j = i * 3
      if (age[i] >= 1) {
        age[i] -= 1
        if (!firing) {
          pos[j + 1] = -100 // hide
          continue
        }
        spawn(kind, i, N, H, d, pos, vel, t)
      }
      if (pos[j + 1] < -50) continue
      // Move
      const a = age[i]
      if (kind === 'firework') {
        if (a < 0.3) {
          pos[j] = 0
          pos[j + 2] = 0
          pos[j + 1] = (a / 0.3) * H
        } else {
          pos[j] += vel[j] * dt
          pos[j + 1] += vel[j + 1] * dt
          pos[j + 2] += vel[j + 2] * dt
          vel[j + 1] -= 3 * dt
        }
      } else {
        pos[j] += vel[j] * dt
        pos[j + 1] += vel[j + 1] * dt
        pos[j + 2] += vel[j + 2] * dt
        const g = kind === 'cold-pyro' ? 9 : kind === 'confetti' ? 0.6 : kind === 'smoke' || kind === 'bubble' ? -0.05 : kind === 'co2-jet' ? 4 : 0
        vel[j + 1] -= g * dt
        if (kind === 'confetti') {
          vel[j] *= 0.98
          vel[j + 2] *= 0.98
          if (vel[j + 1] < -0.8) vel[j + 1] = -0.8
          pos[j] += Math.sin(t * 3 + i) * 0.01
        }
        if (pos[j + 1] < 0) pos[j + 1] = kind === 'confetti' ? 0.01 : -100
      }
      // Colour fades with age
      const fade = kind === 'smoke' ? Math.sin(a * Math.PI) : kind === 'confetti' || kind === 'bubble' ? 1 : 1 - a
      if (kind === 'confetti') tmp.setHSL((i * 0.137) % 1, 0.8, 0.6)
      else if (kind === 'firework') tmp.setHSL(((Math.floor(t / cycle) * 0.23 + (i % 3) * 0.05) % 1 + 1) % 1, 0.9, 0.65)
      else if (kind === 'flame') tmp.setRGB(1, 0.35 + (1 - a) * 0.5, 0.05)
      else tmp.copy(base)
      const glow = show && kind !== 'smoke' && kind !== 'confetti' && kind !== 'bubble' ? 2.5 : 1
      col[j] = tmp.r * fade * glow
      col[j + 1] = tmp.g * fade * glow
      col[j + 2] = tmp.b * fade * glow
    }
    geo.attributes.position.needsUpdate = true
    geo.attributes.color.needsUpdate = true
  })

  return (
    <group>
      {/* The machine itself */}
      <mesh position={[0, 0.12, 0]} castShadow>
        <boxGeometry args={[Math.min(0.5, d.w), 0.24, Math.min(0.5, d.d)]} />
        <meshStandardMaterial color="#111" metalness={0.6} roughness={0.4} />
      </mesh>
      <points ref={pts} geometry={geo} material={mat} frustumCulled={false} position={[0, 0.25, 0]} />
    </group>
  )
}

function spawn(kind: Decor['kind'], i: number, N: number, H: number, d: Decor, pos: Float32Array, vel: Float32Array, t: number) {
  const j = i * 3
  const r = () => Math.random() - 0.5
  pos[j] = r() * 0.1
  pos[j + 1] = 0
  pos[j + 2] = r() * 0.1
  if (kind === 'cold-pyro') {
    const v = Math.sqrt(2 * 9 * Math.max(0.5, H))
    vel[j] = r() * 0.8
    vel[j + 1] = v * (0.85 + Math.random() * 0.2)
    vel[j + 2] = r() * 0.8
  } else if (kind === 'co2-jet') {
    const v = Math.sqrt(2 * 4 * Math.max(0.5, H))
    vel[j] = r() * 1.2
    vel[j + 1] = v * (0.8 + Math.random() * 0.3)
    vel[j + 2] = r() * 1.2
  } else if (kind === 'flame') {
    vel[j] = r() * 0.5
    vel[j + 1] = H * (1.2 + Math.random() * 0.4)
    vel[j + 2] = r() * 0.5
  } else if (kind === 'smoke') {
    vel[j] = r() * 0.8 + 0.4
    vel[j + 1] = 0.15 + Math.random() * 0.3
    vel[j + 2] = r() * 0.8 + 0.3
  } else if (kind === 'bubble') {
    pos[j + 1] = H * 0.5
    vel[j] = r() * 1.5
    vel[j + 1] = 0.2 + Math.random() * 0.4
    vel[j + 2] = r() * 1.5 + 0.5
  } else if (kind === 'confetti') {
    vel[j] = r() * 4
    vel[j + 1] = Math.sqrt(2 * 9 * Math.max(1, H)) * (0.6 + Math.random() * 0.4)
    vel[j + 2] = r() * 4 + 1.5
  } else if (kind === 'firework') {
    // Burst: random direction on a sphere, launched from the top of the climb.
    const u = Math.random() * 2 - 1
    const th = Math.random() * Math.PI * 2
    const s = Math.sqrt(1 - u * u)
    const sp = (2.5 + Math.random()) * Math.max(0.6, H / 8) * (1 + Math.sin(t + d.x) * 0.1)
    vel[j] = s * Math.cos(th) * sp
    vel[j + 1] = u * sp
    vel[j + 2] = s * Math.sin(th) * sp
  }
  void N
}

function dotTexture(soft: boolean) {
  const c = document.createElement('canvas')
  c.width = c.height = 64
  const g = c.getContext('2d')!
  const grd = g.createRadialGradient(32, 32, 0, 32, 32, 32)
  grd.addColorStop(0, 'rgba(255,255,255,1)')
  grd.addColorStop(soft ? 0.5 : 0.25, `rgba(255,255,255,${soft ? 0.5 : 0.8})`)
  grd.addColorStop(1, 'rgba(255,255,255,0)')
  g.fillStyle = grd
  g.fillRect(0, 0, 64, 64)
  return new THREE.CanvasTexture(c)
}
const dot = dotTexture(false)
const softDot = dotTexture(true)

// ---------------------------------------------------------------- imported models

let draco: DRACOLoader | null = null
function gltfLoader() {
  const l = new GLTFLoader()
  draco ??= new DRACOLoader().setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.7/')
  l.setDRACOLoader(draco)
  l.setMeshoptDecoder(MeshoptDecoder)
  return l
}

// Parsed models are cached by file id so moving or editing an item does not re-parse the file.
const cache = new Map<string, Promise<THREE.Object3D>>()

export function loadModel(id: string): Promise<THREE.Object3D> {
  if (!cache.has(id))
    cache.set(
      id,
      (async () => {
        const m = await getModel(id)
        if (!m) throw new Error('This model is not stored in this browser. Import the file again.')
        if (m.type === 'glb' || m.type === 'gltf') {
          const g = await gltfLoader().parseAsync(m.type === 'gltf' ? new TextDecoder().decode(m.data) : m.data, '')
          return g.scene
        }
        if (m.type === 'obj') return new OBJLoader().parse(new TextDecoder().decode(m.data))
        if (m.type === 'fbx') return new FBXLoader().parse(m.data, '')
        const geo = new STLLoader().parse(m.data)
        geo.computeVertexNormals()
        return new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: '#cccccc', roughness: 0.6 }))
      })(),
    )
  return cache.get(id)!
}

export interface ModelStats {
  size: THREE.Vector3
  meshes: string[]
  triangles: number
}

// Natural size (Blender metres, Y up), part names and triangle count of a model.
export function modelStats(obj: THREE.Object3D): ModelStats {
  const box = new THREE.Box3().setFromObject(obj)
  const meshes: string[] = []
  let triangles = 0
  obj.traverse((o) => {
    const m = o as THREE.Mesh
    if (!m.isMesh) return
    meshes.push(m.name || `Part ${meshes.length + 1}`)
    const g = m.geometry
    triangles += (g.index ? g.index.count : g.attributes.position.count) / 3
  })
  return { size: box.getSize(new THREE.Vector3()), meshes, triangles: Math.round(triangles) }
}

function ImportedModel({ d }: { d: Decor }) {
  const [src, setSrc] = useState<THREE.Object3D | null>(null)
  const [err, setErr] = useState(false)
  useEffect(() => {
    if (!d.modelId) return
    let live = true
    loadModel(d.modelId).then(
      (o) => live && setSrc(o),
      () => live && setErr(true),
    )
    return () => void (live = false)
  }, [d.modelId])

  // A copy per item, recentred on the floor and scaled to the item's box.
  const obj = useMemo(() => {
    if (!src || d.proxy) return null
    const o = src.clone(true)
    const box = new THREE.Box3().setFromObject(o)
    const size = box.getSize(new THREE.Vector3())
    const c = box.getCenter(new THREE.Vector3())
    o.position.set(-c.x, -box.min.y, -c.z)
    const wrap = new THREE.Group()
    wrap.add(o)
    wrap.scale.set(d.w / Math.max(1e-3, size.x), d.h / Math.max(1e-3, size.y), d.d / Math.max(1e-3, size.z))
    const hidden = new Set(d.hidden ?? [])
    let n = 0
    o.traverse((x) => {
      const m = x as THREE.Mesh
      if (!m.isMesh) return
      const name = m.name || `Part ${++n}`
      if (!m.name) n = n // keep numbering in step with modelStats
      m.visible = !hidden.has(name)
      m.castShadow = true
      m.receiveShadow = true
      if (d.tint || d.wire) {
        m.material = new THREE.MeshStandardMaterial({ color: d.tint ? d.color : '#dddddd', wireframe: !!d.wire, roughness: 0.6, metalness: 0.1 })
      }
    })
    return wrap
  }, [src, d.w, d.h, d.d, d.tint, d.wire, d.color, d.proxy, d.hidden])

  if (!obj)
    return (
      <mesh position={[0, d.h / 2, 0]}>
        <boxGeometry args={[d.w, d.h, d.d]} />
        <meshStandardMaterial color={err ? '#7a2a2a' : '#666'} wireframe={!d.proxy} transparent opacity={d.proxy ? 0.5 : 1} />
      </mesh>
    )
  return <primitive object={obj} />
}
