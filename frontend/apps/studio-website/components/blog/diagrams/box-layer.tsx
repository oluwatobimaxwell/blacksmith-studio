import type { BOX_LAYERS } from '@/data/diagrams/box-volume'
import { DIAGRAM_BOX, DIAGRAM_HUB_BOX } from '@/lib/diagram-style'
import { BOX_VOLUME_LAYOUT as L } from '@/lib/box-volume-layout'

interface Props {
  layer: (typeof BOX_LAYERS)[keyof typeof BOX_LAYERS]
  frame: { x: number; y: number; width: number; height: number }
  bullet: string
  /** The volume, drawn brighter than the container that comes and goes on it. */
  isLasting?: boolean
}

/** One layer of a box: its frame, its name and what it does, and what lives in it in two columns. */
export function BoxLayer({ layer, frame, bullet, isLasting = false }: Props) {
  return (
    <g>
      <rect
        {...frame}
        rx={14}
        {...(isLasting ? DIAGRAM_HUB_BOX : DIAGRAM_BOX)}
        strokeDasharray={isLasting ? undefined : '5 5'}
      />
      <text x={frame.x + 24} y={frame.y + 30} fill="white" fontSize={15} fontWeight={500}>
        {layer.title}
      </text>
      <text
        x={frame.x + frame.width - 24}
        y={frame.y + 30}
        textAnchor="end"
        fill="rgba(255,255,255,0.62)"
        fontSize={11.5}
      >
        {layer.detail}
      </text>
      {layer.items.map((item, index) => {
        const x = L.itemColumns[index % 2]!
        const y = frame.y + L.itemTop + Math.floor(index / 2) * L.itemStep
        return (
          <g key={item}>
            <circle cx={x + 3} cy={y - 4} r={3} fill={bullet} />
            <text x={x + 14} y={y} fill="rgba(255,255,255,0.85)" fontSize={12.5}>
              {item}
            </text>
          </g>
        )
      })}
    </g>
  )
}
