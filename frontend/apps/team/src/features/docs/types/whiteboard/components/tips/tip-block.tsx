import { Box, type BoxProps } from '@chakra-ui/react'
import { artifactMotion } from '../../../../utils/artifact-motion'

interface Props extends BoxProps {
  /** When it pops in, in the example's play, in milliseconds. */
  at?: number
}

/** One part of a tip's small example, popping in at its moment; still where motion is reduced. */
export function TipBlock({ at = 0, ...rest }: Props) {
  return (
    <Box
      animation={artifactMotion.popAt(at)}
      sx={{ '@media (prefers-reduced-motion: reduce)': { animation: 'none' } }}
      {...rest}
    />
  )
}
