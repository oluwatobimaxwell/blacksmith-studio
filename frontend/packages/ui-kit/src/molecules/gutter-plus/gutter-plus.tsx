import type { MouseEvent } from 'react'
import { Box } from '@chakra-ui/react'
import { Plus } from 'lucide-react'

/** The room a gutter keeps at its left for the plus, in pixels. */
export const GUTTER_PLUS_ROOM_PX = 24

interface Props {
  /** Said to a screen reader: what pressing it starts. */
  label: string
  onMouseDown: (event: MouseEvent) => void
  /** Its ground and mark; the brand's by default. Set for a gutter that is dark whatever the theme. */
  bg?: string
  color?: string
}

/** The plus at the left of a pickable line's gutter, as on GitHub: shown as the pointer passes over the line (its row
 *  is a `group`), and pressed to start picking lines from there. */
export function GutterPlus({ label, onMouseDown, bg = 'brand', color = 'brand.contrast' }: Props) {
  return (
    <Box
      as="button"
      type="button"
      tabIndex={-1}
      aria-label={label}
      position="absolute"
      left={0}
      top="50%"
      transform="translateY(-50%) scale(0.85)"
      w="18px"
      h="18px"
      display="flex"
      alignItems="center"
      justifyContent="center"
      borderRadius="sm"
      bg={bg}
      color={color}
      boxShadow="sm"
      opacity={0}
      transition="opacity 0.12s ease, transform 0.12s ease"
      _groupHover={{ opacity: 1, transform: 'translateY(-50%) scale(1)' }}
      onMouseDown={onMouseDown}
    >
      <Plus size={12} strokeWidth={2.5} aria-hidden />
    </Box>
  )
}
