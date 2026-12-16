import { useBoardFiles } from '../../files/board-files-context'
import type { ElementViewProps } from '../../registry/element-definition'
import type { ImageElement } from './image-element'

/** A picture, filling its box; a quiet tile where its file cannot be shown, as for one copied from another board. */
export function ImageView({ element }: ElementViewProps<ImageElement>) {
  const { x, y, w, h, upload } = element
  const link = useBoardFiles().links[upload]
  if (!link)
    return (
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        rx={6}
        fill="var(--chakra-colors-bg-subtle)"
        stroke="var(--chakra-colors-border)"
      />
    )
  return <image href={link} x={x} y={y} width={w} height={h} preserveAspectRatio="xMidYMid slice" />
}
