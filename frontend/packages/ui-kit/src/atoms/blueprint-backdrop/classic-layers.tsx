import { Box } from '@chakra-ui/react'
import { gridGradient } from './blueprint-gradients'

interface ClassicLayersProps {
  gridStrength: number
  cellSize: string
}

/** The pre-forge grid: ink lines faded toward the bottom. */
export function ClassicLayers({ gridStrength, cellSize }: ClassicLayersProps) {
  return (
    <Box
      position="absolute"
      inset={0}
      bgImage={gridGradient(gridStrength)}
      bgSize={`${cellSize} ${cellSize}`}
      bgPosition="center top"
      sx={{
        maskImage: 'linear-gradient(to bottom, black 10%, transparent 90%)',
        WebkitMaskImage: 'linear-gradient(to bottom, black 10%, transparent 90%)',
      }}
    />
  )
}
