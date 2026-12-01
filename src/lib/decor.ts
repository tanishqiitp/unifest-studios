import { nanoid } from 'nanoid'
import type { Decor, DecorKind, Project } from '../types'

export type DecorGroup = 'Wedding & decor' | 'Rituals & catering' | 'Special effects' | 'Sponsors & branding' | 'Imported'

// Default size (w × d × h, metres), colour and a short note for every placeable decor item.
export const DECOR: Record<DecorKind, { name: string; group: DecorGroup; size: [number, number, number]; color: string; tip: string; effect?: boolean; artwork?: boolean }> = {
  mandap: { name: 'Mandap', group: 'Wedding & decor', size: [5, 5, 4], color: '#f4e4c1', tip: 'Four-pillar wedding canopy.' },
  'floral-arch': { name: 'Floral arch', group: 'Wedding & decor', size: [3, 0.6, 3], color: '#f2c6d0', tip: 'Flower arch for entries, aisles or the stage.' },
  'flower-wall': { name: 'Flower wall', group: 'Wedding & decor', size: [4, 0.3, 3], color: '#e8a9b8', tip: 'Backdrop wall of flowers; good for photos.' },
  drape: { name: 'Drapes', group: 'Wedding & decor', size: [6, 0.2, 5], color: '#f5f0e6', tip: 'Fabric draping: stage wings, ceilings or walls.' },
  pillar: { name: 'Decor pillar', group: 'Wedding & decor', size: [0.6, 0.6, 3], color: '#e9dcc0', tip: 'Decorative column with florals.' },
  chandelier: { name: 'Chandelier', group: 'Wedding & decor', size: [1.4, 1.4, 1.2], color: '#ffe9b0', tip: 'Hanging chandelier. Set its height (base) to where it hangs.' },
  centrepiece: { name: 'Centrepiece', group: 'Wedding & decor', size: [0.6, 0.6, 0.9], color: '#f2c6d0', tip: 'Tall table centrepiece.' },
  'photo-booth': { name: 'Photo booth', group: 'Wedding & decor', size: [3, 2, 2.6], color: '#d9d9d9', tip: 'Selfie or photo-booth set.' },
  'entrance-gate': { name: 'Entrance gate', group: 'Wedding & decor', size: [6, 1, 5], color: '#f0d9a8', tip: 'Themed welcome gate.' },
  havan: { name: 'Havan kund', group: 'Rituals & catering', size: [0.6, 0.6, 0.35], color: '#b87333', tip: 'Square fire pit for the wedding havan. Keep clear of drapes and flowers.' },
  jhoola: { name: 'Jhoola (swing)', group: 'Rituals & catering', size: [2.2, 1.2, 2.4], color: '#e8a317', tip: 'Decorated swing for mehendi or haldi photos.' },
  'couple-sofa': { name: 'Couple sofa', group: 'Rituals & catering', size: [2.2, 0.9, 1.4], color: '#7a1f2b', tip: 'Bride and groom throne for the reception stage.' },
  buffet: { name: 'Buffet counter', group: 'Rituals & catering', size: [3, 0.8, 0.9], color: '#f5f0e6', tip: 'Skirted buffet table with chafing dishes. Leave 1.5 m of queue space in front.' },
  'live-counter': { name: 'Live food counter', group: 'Rituals & catering', size: [2.4, 1, 2.4], color: '#c0392b', tip: 'Chaat, dosa or pasta counter with a sign board. Needs power and a gas or induction point.' },
  'floor-seating': { name: 'Floor seating (gaddi)', group: 'Rituals & catering', size: [3, 2, 0.5], color: '#f4c430', tip: 'Low mattress seating with bolsters for haldi and mehendi.' },
  'mehendi-station': { name: 'Mehendi station', group: 'Rituals & catering', size: [1.5, 1.2, 0.9], color: '#6b8e23', tip: 'Artist stool, guest chair and a side table.' },
  kalash: { name: 'Kalash', group: 'Rituals & catering', size: [0.35, 0.35, 0.6], color: '#d4a017', tip: 'Brass pot with mango leaves and a coconut, for rituals and beside the mandap.' },
  'banana-tree': { name: 'Banana tree', group: 'Rituals & catering', size: [1, 1, 3], color: '#4f8a2b', tip: 'Potted banana plant for South Indian mandap entrances.' },
  'cold-pyro': { name: 'Cold pyro (sparkular)', group: 'Special effects', size: [0.4, 0.4, 3.5], color: '#ffd27a', tip: 'Cold-spark fountain. Height = spark height. Keep 1.5 m clear around it.', effect: true },
  smoke: { name: 'Smoke / fog gun', group: 'Special effects', size: [0.6, 0.6, 2.5], color: '#e6e6e6', tip: 'Low smoke or fog. Check venue smoke detectors.', effect: true },
  'co2-jet': { name: 'CO₂ jet', group: 'Special effects', size: [0.4, 0.4, 6], color: '#ffffff', tip: 'Vertical CO₂ cryo blast. Height = plume height.', effect: true },
  confetti: { name: 'Confetti cannon', group: 'Special effects', size: [0.5, 0.5, 10], color: '#ffffff', tip: 'Confetti or streamer blast. Single use.', effect: true },
  flame: { name: 'Flame projector', group: 'Special effects', size: [0.5, 0.5, 4], color: '#ff7a1a', tip: 'Live flame. Outdoor only, licensed operator, 5 m+ from the audience.', effect: true },
  firework: { name: 'Fireworks / gerb', group: 'Special effects', size: [0.4, 0.4, 8], color: '#ffcf5a', tip: 'Stage gerb or aerial firework. Needs a PESO-licensed operator.', effect: true },
  bubble: { name: 'Bubble machine', group: 'Special effects', size: [0.5, 0.5, 2], color: '#cfe8ff', tip: 'Bubbles over the stage or dance floor.', effect: true },
  banner: { name: 'Sponsor banner', group: 'Sponsors & branding', size: [4, 0.05, 2], color: '#ffffff', tip: 'Flex banner on a frame. Upload the sponsor artwork.', artwork: true },
  standee: { name: 'Standee', group: 'Sponsors & branding', size: [0.9, 0.4, 2], color: '#ffffff', tip: 'Roll-up standee (3 × 6 ft).', artwork: true },
  flag: { name: 'Flag / teardrop', group: 'Sponsors & branding', size: [0.8, 0.05, 3.5], color: '#ffffff', tip: 'Teardrop or feather flag.', artwork: true },
  backdrop: { name: 'Printed backdrop', group: 'Sponsors & branding', size: [8, 0.1, 4], color: '#ffffff', tip: 'Printed stage or media-wall backdrop.', artwork: true },
  model: { name: 'Imported 3D model', group: 'Imported', size: [4, 4, 3], color: '#ffffff', tip: 'Your own Blender or glTF model.' },
}

export const DECOR_GROUPS: DecorGroup[] = ['Wedding & decor', 'Rituals & catering', 'Special effects', 'Sponsors & branding']

export function newDecor(kind: DecorKind, x: number, y: number, extra: Partial<Decor> = {}): Decor {
  const d = DECOR[kind]
  const [w, dd, h] = d.size
  return { id: nanoid(8), kind, x, y, z: kind === 'chandelier' ? 5 : 0, w, d: dd, h, rotation: 0, color: d.color, label: d.name, ...(d.effect ? { intensity: 0.8, fire: true } : {}), ...extra }
}

// Nearest spot to (x, y) where an item of this footprint does not sit on top of other decor,
// trying left and right of the start point, then a row further out. Stays inside the venue.
export function freeSpot(p: Project, w: number, d: number, x: number, y: number, skip?: string): { x: number; y: number } {
  const items = (p.decor ?? []).filter((o) => o.id !== skip)
  const clampX = (v: number) => Math.min(Math.max(v, w / 2), Math.max(w / 2, p.venue.w - w / 2))
  const clampY = (v: number) => Math.min(Math.max(v, d / 2), Math.max(d / 2, p.venue.l - d / 2))
  const free = (cx: number, cy: number) => items.every((o) => Math.abs(o.x - cx) >= (o.w + w) / 2 + 0.2 || Math.abs(o.y - cy) >= (o.d + d) / 2 + 0.2)
  const stepX = w + 0.5
  const stepY = d + 0.5
  for (let row = 0; row < 6; row++) {
    for (let i = 0; i < 12; i++) {
      const k = i === 0 ? 0 : (i % 2 ? 1 : -1) * Math.ceil(i / 2)
      const cx = clampX(x + k * stepX)
      const cy = clampY(y + row * stepY)
      if (free(cx, cy)) return { x: +cx.toFixed(2), y: +cy.toFixed(2) }
    }
  }
  return { x: clampX(x), y: clampY(y) }
}

// Ready-made arrangements around the stage.
export function decorPreset(p: Project, kind: 'pyro-front' | 'smoke-wings' | 'co2-row' | 'wedding-stage' | 'sponsor-wall' | 'fireworks-finale'): Decor[] {
  const xs = p.decks.flatMap((d) => [d.x, d.x + d.w])
  const ys = p.decks.flatMap((d) => [d.y, d.y + d.l])
  const sb = xs.length ? { x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs), l: Math.max(...ys) - Math.min(...ys), h: Math.max(...p.decks.map((d) => d.h)) } : { x: p.venue.w / 2 - 6, y: 2, w: 12, l: 8, h: 1.2 }
  const front = sb.y + sb.l
  const out: Decor[] = []
  if (kind === 'pyro-front') for (let i = 0; i < 4; i++) out.push(newDecor('cold-pyro', sb.x + 1 + ((sb.w - 2) * i) / 3, front - 0.4, { z: sb.h }))
  if (kind === 'smoke-wings') out.push(newDecor('smoke', sb.x - 0.8, sb.y + sb.l / 2), newDecor('smoke', sb.x + sb.w + 0.8, sb.y + sb.l / 2))
  if (kind === 'co2-row') for (let i = 0; i < 6; i++) out.push(newDecor('co2-jet', sb.x + 0.5 + ((sb.w - 1) * i) / 5, sb.y + 0.8, { z: sb.h }))
  if (kind === 'fireworks-finale') for (let i = 0; i < 5; i++) out.push(newDecor('firework', sb.x - 4 + ((sb.w + 8) * i) / 4, Math.max(0.5, sb.y - 3)))
  if (kind === 'wedding-stage') {
    out.push(newDecor('flower-wall', sb.x + sb.w / 2, sb.y + 0.4, { z: sb.h, w: Math.min(10, sb.w * 0.7) }))
    out.push(newDecor('drape', sb.x + 0.6, sb.y + sb.l / 2, { z: 0, rotation: 90, w: sb.l, h: 5 }), newDecor('drape', sb.x + sb.w - 0.6, sb.y + sb.l / 2, { z: 0, rotation: 90, w: sb.l, h: 5 }))
    out.push(newDecor('pillar', sb.x - 0.5, front + 0.5), newDecor('pillar', sb.x + sb.w + 0.5, front + 0.5))
    out.push(newDecor('floral-arch', p.venue.w / 2, Math.min(p.venue.l - 1, front + 12)))
  }
  if (kind === 'sponsor-wall') {
    const n = 4
    for (let i = 0; i < n; i++) out.push(newDecor('standee', sb.x - 3 + ((sb.w + 6) * i) / (n - 1), front + 3, { rotation: 0 }))
    out.push(newDecor('banner', sb.x - 2.5, front - 1, { z: 0, rotation: 90 }), newDecor('banner', sb.x + sb.w + 2.5, front - 1, { z: 0, rotation: 90 }))
  }
  return out
}
