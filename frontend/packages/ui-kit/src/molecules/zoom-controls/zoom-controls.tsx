import { Box, Flex } from '@chakra-ui/react'
import { Minus, Plus } from 'lucide-react'
import type { MouseEvent } from 'react'
import { IconButton, Text } from '../../atoms'

/** How far either side of the fitted size the reader may go. Out to a
 *  quarter for a wide diagram someone wants the shape of; in to four
 *  times for the small print on a mock-up. */
export const MIN_ZOOM = 0.25
export const MAX_ZOOM = 4
/** One press. Multiplicative, so each step feels the same size at
 *  every magnification — a fixed increment crawls when zoomed in and
 *  lurches when zoomed out. */
export const ZOOM_STEP = 1.25

export const clampZoom = (zoom: number) => Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, zoom))

export interface ZoomControlsProps {
  zoom: number
  onOut: () => void
  onIn: () => void
  /** Back to the size the canvas opened at. */
  onFit: () => void
}

/**
 * Zoom, over the canvas rather than up in the chrome.
 *
 * It belongs with the thing it acts on: a header is about what the
 * document *is*, and a reader reaching to magnify a diagram is looking
 * at the diagram. Floating keeps it available at any scroll position
 * once the canvas is bigger than the space it sits in.
 *
 * The readout is the way back — one press returns to the size the
 * canvas opened at, which is what anyone lost inside a 4x diagram is
 * actually looking for. It is the only reset, because a second control
 * doing the same thing is just a wider target for the same press.
 *
 * Every press stops here. On a surface where the canvas itself is a
 * button — the inline preview, where clicking the picture expands it —
 * a zoom that bubbled would magnify and then immediately throw the
 * reader into the expanded view.
 */
export function ZoomControls({ zoom, onOut, onIn, onFit }: ZoomControlsProps) {
  const contain = (handler: () => void) => (event: MouseEvent) => {
    event.stopPropagation()
    handler()
  }

  return (
    <Flex
      align="center"
      gap="xs"
      px="xs"
      py="xs"
      borderWidth="1px"
      borderColor="border.subtle"
      borderRadius="md"
      bg="surface.raised"
      boxShadow="sm"
      onClick={(event) => event.stopPropagation()}
    >
      <IconButton
        aria-label="Zoom out"
        variant="ghost"
        size="sm"
        icon={<Minus size={15} />}
        onClick={contain(onOut)}
        isDisabled={zoom <= MIN_ZOOM}
      />
      <Box
        as="button"
        type="button"
        onClick={contain(onFit)}
        aria-label="Fit to screen"
        px="xs"
        borderRadius="sm"
        _hover={{ bg: 'surface.subtle' }}
        _focusVisible={{ boxShadow: 'outline', outline: 'none' }}
      >
        <Text fontSize="xs" color="ink.muted" minW="38px" sx={{ fontVariantNumeric: 'tabular-nums' }}>
          {`${Math.round(zoom * 100)}%`}
        </Text>
      </Box>
      <IconButton
        aria-label="Zoom in"
        variant="ghost"
        size="sm"
        icon={<Plus size={15} />}
        onClick={contain(onIn)}
        isDisabled={zoom >= MAX_ZOOM}
      />
    </Flex>
  )
}
