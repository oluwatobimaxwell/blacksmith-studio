import { CircularProgress, CircularProgressLabel, type CircularProgressProps } from '@chakra-ui/react'
import type { ReactNode } from 'react'

export interface ProgressRingProps extends Omit<CircularProgressProps, 'children' | 'color' | 'trackColor'> {
  /** What sits in the middle, such as "2/3". */
  label?: ReactNode
}

/** Progress as a ring, filled in the brand green over a quiet track.
 *  Pass `aria-label` when the label alone does not say what it counts. */
export function ProgressRing({ label, size = '84px', thickness = '10px', ...rest }: ProgressRingProps) {
  return (
    <CircularProgress size={size} thickness={thickness} color="brand" trackColor="border.subtle" capIsRound {...rest}>
      {label != null && (
        <CircularProgressLabel fontSize="18px" fontWeight={500} color="ink">
          {label}
        </CircularProgressLabel>
      )}
    </CircularProgress>
  )
}
