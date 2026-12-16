import { Box, VStack } from '@chakra-ui/react'
import { useFractionDrag } from '../../hooks/use-fraction-drag'
import type { Hsv } from '../utils/hsv'
import { SpectrumStrip } from './spectrum-strip'
import { HOLDS_THUMB, SpectrumThumb } from './spectrum-thumb'

interface Props {
  hsv: Hsv
  hex: string
  pickShade: (x: number, y: number) => void
  pickHue: (x: number) => void
  release: () => void
}

const HUES = 'linear-gradient(to right, #f00, #ff0, #0f0, #0ff, #00f, #f0f, #f00)'
const SHADES = 'linear-gradient(to top, #000, transparent), linear-gradient(to right, #fff, transparent)'

/** A colour picked by hand: a square of its hue's shades, saturation across and brightness up, over a strip of
 *  hues, each with a ring where the colour sits. */
export function ColourSpectrum({ hsv, hex, pickShade, pickHue, release }: Props) {
  const shade = useFractionDrag(pickShade, release)
  const pure = `hsl(${hsv.h}, 100%, 50%)`
  return (
    <VStack spacing="sm" align="stretch">
      <Box
        position="relative"
        h="136px"
        borderRadius="md"
        cursor="crosshair"
        bg={pure}
        bgImage={SHADES}
        sx={HOLDS_THUMB}
        {...shade}
      >
        <SpectrumThumb left={`${hsv.s * 100}%`} top={`${(1 - hsv.v) * 100}%`} colour={hex} />
      </Box>
      <SpectrumStrip label="Hue" background={HUES} at={hsv.h / 360} knob={pure} pick={pickHue} release={release} />
    </VStack>
  )
}
