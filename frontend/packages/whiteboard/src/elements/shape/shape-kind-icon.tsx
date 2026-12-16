import { fittedOutline, shapeKindOf } from './shape-outlines'

/** The square a kind's icon is drawn in, and the most of it the outline takes. */
const SIDE = 16
const MOST = 13

/** A kind of shape drawn small, as its outline in its usual proportions, for menus. */
export function ShapeKindIcon({ variant }: { variant: string }) {
  const kind = shapeKindOf(variant)
  const { outline, w, h } = fittedOutline(kind, MOST)
  return (
    <svg width={SIDE} height={SIDE} fill="none" stroke="currentColor" strokeWidth={1.4} aria-hidden>
      <g transform={`translate(${(SIDE - w) / 2} ${(SIDE - h) / 2})`}>
        <path d={outline.d} strokeLinejoin="round" />
        {outline.over && <path d={outline.over} />}
      </g>
    </svg>
  )
}
