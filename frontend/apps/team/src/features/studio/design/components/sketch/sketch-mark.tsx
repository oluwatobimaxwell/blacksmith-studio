import { arrowHead, sketchFontSize, svgPoints, type SketchShape } from '../../utils/sketch'

/** One mark on the screenshot, drawn as SVG the way `paintSketch` draws it on the flattened picture. */
export function SketchMark({ shape, stroke }: { shape: SketchShape; stroke: number }) {
  const line = {
    stroke: shape.color,
    strokeWidth: stroke,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    fill: 'none',
  }
  if (shape.kind === 'box') return <rect x={shape.x} y={shape.y} width={shape.w} height={shape.h} {...line} />
  if (shape.kind === 'pen') return <polyline points={svgPoints(shape.points)} {...line} />
  if (shape.kind === 'arrow') {
    return (
      <g>
        <line x1={shape.from.x} y1={shape.from.y} x2={shape.to.x} y2={shape.to.y} {...line} />
        <polygon points={svgPoints([shape.to, ...arrowHead(shape.from, shape.to, stroke)])} fill={shape.color} />
      </g>
    )
  }
  return (
    <text
      x={shape.at.x}
      y={shape.at.y}
      dominantBaseline="hanging"
      fontFamily="Inter, system-ui, sans-serif"
      fontWeight={600}
      fontSize={sketchFontSize(stroke)}
      fill={shape.color}
      stroke="rgba(0, 0, 0, 0.75)"
      strokeWidth={stroke * 0.8}
      paintOrder="stroke"
    >
      {shape.text}
    </text>
  )
}
