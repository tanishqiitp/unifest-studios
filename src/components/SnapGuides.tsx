// The pink smart-snap guide lines drawn on the 2D canvas while dragging. Kept apart from Align.tsx so the
// toolbar's align buttons don't pull the canvas library into the first page load.
import { Group, Line } from 'react-konva'
import { useView } from './PlanCanvas'
import { useGuides } from './Align'
import { real } from '../lib/theme'

export function SnapGuides({ pane }: { pane: string }) {
  const v = useView()
  const g = useGuides()
  if (g.pane !== pane || !g.lines.length) return null
  return (
    <Group listening={false}>
      {g.lines.map((l, i) => (
        <Line
          key={i}
          points={l.vertical ? [l.at, l.from, l.at, l.to] : [l.from, l.at, l.to, l.at]}
          stroke={real('#ff4fa3')}
          strokeWidth={1.25}
          dash={[6 / v.scale, 4 / v.scale]}
          strokeScaleEnabled={false}
        />
      ))}
    </Group>
  )
}
