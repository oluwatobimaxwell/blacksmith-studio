import { Box } from '@chakra-ui/react'
import { useFractionDrag } from '../../hooks/use-fraction-drag'
import { HOLDS_THUMB, SpectrumThumb } from './spectrum-thumb'

interface Props {
  label: string
  /** The strip's own colours, from one end to the other. */
  background: string
  /** Where the knob sits, from 0 to 1. */
  at: number
  /** The colour the knob shows. */
  knob: string
  pick: (x: number) => void
  release: () => void
  /** A value for assistive tech, from 0 to 100. */
  valueNow?: number
}

/** A strip to drag along, as for hue or alpha, with a ringed knob where it is. */
export function SpectrumStrip({ label, background, at, knob, pick, release, valueNow }: Props) {
  const drag = useFractionDrag((x) => pick(x), release)
  return (
    <Box
      role="slider"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={valueNow ?? Math.round(at * 100)}
      position="relative"
      h="8px"
      my="4px"
      borderRadius="full"
      bgImage={background}
      cursor="pointer"
      sx={HOLDS_THUMB}
      {...drag}
    >
      <SpectrumThumb left={`${at * 100}%`} top="50%" colour={knob} />
    </Box>
  )
}
