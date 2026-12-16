'use client'

import { Box } from '@chakra-ui/react'
import type { ReactNode } from 'react'
import { DIAGRAM_REDUCED_MOTION } from '@/lib/diagram-style'
import { DiagramArrow } from './diagram-arrow'

interface Props {
  /** The whole diagram in words, for those who cannot see it. */
  label: string
  width: number
  height: number
  /** The id its lines' arrowheads point at. */
  arrowId: string
  children: ReactNode
}

/** A diagram's drawing: scaled to its width, its arrowhead defined, its motion still for anyone who asks for less. */
export function DiagramCanvas({ label, width, height, arrowId, children }: Props) {
  return (
    <Box role="img" aria-label={label} sx={DIAGRAM_REDUCED_MOTION}>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        width="100%"
        fill="none"
        style={{ display: 'block', fontFamily: 'inherit' }}
        aria-hidden
      >
        <defs>
          <DiagramArrow id={arrowId} />
        </defs>
        {children}
      </svg>
    </Box>
  )
}
