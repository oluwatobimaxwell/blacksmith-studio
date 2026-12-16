import { Box } from '@chakra-ui/react'

/** Styles for a strip or square a knob is dragged on: a faint inner edge, and the knob growing a little while
 *  pressed. */
export const HOLDS_THUMB = {
  touchAction: 'none',
  boxShadow: 'inset 0 0 0 1px rgba(0,0,0,0.08)',
  '&:active .spectrum-thumb': { transform: 'translate(-50%, -50%) scale(1.15)' },
}

interface Props {
  left: string
  top: string
  colour: string
}

/** The knob on a colour picker that marks where the colour sits: filled with it, in a thin white ring, growing a
 *  little while held. */
export function SpectrumThumb({ left, top, colour }: Props) {
  return (
    <Box
      className="spectrum-thumb"
      position="absolute"
      left={left}
      top={top}
      w="16px"
      h="16px"
      transform="translate(-50%, -50%)"
      transition="transform 120ms ease-out"
      borderRadius="full"
      borderWidth="2.5px"
      borderColor="white"
      boxShadow="0 0 0 0.5px rgba(0,0,0,0.18), 0 2px 6px rgba(0,0,0,0.28)"
      bg={colour}
      pointerEvents="none"
    />
  )
}
