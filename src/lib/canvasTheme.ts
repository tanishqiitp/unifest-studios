// Light / dark mode for the 2D canvases: every colour a canvas draws passes through themeColor(), so greys flip
// in light mode while real colours stay. Loaded by PlanCanvas, i.e. only once a 2D view is opened.
import Konva from 'konva'
import { SceneContext } from 'konva/lib/Context'
import { onThemeRedraw, themeColor } from './theme'

const COLOR_ATTRS = new Set(['fillStyle', 'strokeStyle', 'shadowColor'])
const proto = SceneContext.prototype as unknown as { setAttr: (a: string, v: unknown) => void }
const orig = proto.setAttr
proto.setAttr = function (a: string, v: unknown) {
  orig.call(this, a, COLOR_ATTRS.has(a) && typeof v === 'string' ? themeColor(v) : v)
}
onThemeRedraw(() => Konva.stages.forEach((s) => s.batchDraw()))
