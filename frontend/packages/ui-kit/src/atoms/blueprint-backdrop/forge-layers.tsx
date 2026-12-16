import { Box } from '@chakra-ui/react'
import { GRID_FADE_MASK, svgGridTile } from './blueprint-gradients'

const LINE_PERCENT = { light: 8, dark: 9 }

interface ForgeLayersProps {
  /** Line opacity in percent for both modes; the site's values when unset. */
  gridStrength?: number
  cellSize: string
  fadeMask?: string
}

/** The site's grid: SVG cells under a radial fade. */
export function ForgeLayers({ gridStrength, cellSize, fadeMask = GRID_FADE_MASK }: ForgeLayersProps) {
  const cellPx = parseFloat(cellSize)
  const light = (gridStrength ?? LINE_PERCENT.light) / 100
  const dark = (gridStrength ?? LINE_PERCENT.dark) / 100

  return (
    <Box
      position="absolute"
      inset={0}
      bgImage="var(--blueprint-tile)"
      bgSize={`${cellSize} ${cellSize}`}
      bgPosition="center top"
      // Through a variable: Chakra's `bgImage` reads a `url()` as a
      // gradient and drops the rule.
      sx={{
        '--blueprint-tile': svgGridTile(cellPx, `rgba(0,0,0,${light})`),
        _dark: { '--blueprint-tile': svgGridTile(cellPx, `rgba(255,255,255,${dark})`) },
        maskImage: fadeMask,
        WebkitMaskImage: fadeMask,
      }}
    />
  )
}
