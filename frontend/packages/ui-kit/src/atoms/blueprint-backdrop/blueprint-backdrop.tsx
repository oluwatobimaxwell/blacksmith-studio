import type { Ref } from 'react'
import { Box, type BoxProps } from '@chakra-ui/react'
import { isForgeBased } from '../../theme/theme-name'
import { ClassicLayers } from './classic-layers'
import { ForgeLayers } from './forge-layers'

const CLASSIC_GRID_STRENGTH = 7
const CELL_SIZE = isForgeBased ? '40px' : '32px'

export interface BlueprintBackdropProps extends Omit<BoxProps, 'children'> {
  /** Grid line strength, in percent. Forge uses the site's per-mode
   *  values when unset. */
  gridStrength?: number
  /** Grid cell size. */
  cellSize?: string
  /** Forge only: the mask the grid fades out under. */
  fadeMask?: string
  ref?: Ref<HTMLDivElement>
}

/**
 * A faint blueprint grid, flat, with no glow or light across it,
 * filling its positioned parent. Decoration only: no images beyond
 * inline SVG, and it follows the colour mode.
 */
export function BlueprintBackdrop({
  gridStrength,
  cellSize = CELL_SIZE,
  fadeMask,
  ref,
  ...rest
}: BlueprintBackdropProps) {
  return (
    <Box ref={ref} position="absolute" inset={0} pointerEvents="none" aria-hidden {...rest}>
      {isForgeBased ? (
        <ForgeLayers gridStrength={gridStrength} cellSize={cellSize} fadeMask={fadeMask} />
      ) : (
        <ClassicLayers gridStrength={gridStrength ?? CLASSIC_GRID_STRENGTH} cellSize={cellSize} />
      )}
    </Box>
  )
}
