import { Box } from '@chakra-ui/react'
import { Scissors } from 'lucide-react'
import { Button } from '@blacksmith/ui-kit'
import type { SnipState } from '../../hooks/use-snip'
import { OverlayHint } from './overlay-hint'

/** Laid over the frame while a snip is chosen: clear, so the live page shows through, with the part dragged out
 *  outlined and the rest dimmed. Esc puts it away. It is taken off before the picture is taken. */
export function SnipOverlay({ snip }: { snip: SnipState }) {
  if (!snip.isChoosing) return null
  const { rect } = snip
  return (
    <Box
      ref={snip.overlay}
      aria-label="Drag over the part of the page to snip"
      position="absolute"
      inset={0}
      zIndex={3}
      cursor="crosshair"
      bg={rect ? 'transparent' : 'blackAlpha.200'}
      sx={{ touchAction: 'none' }}
      onPointerDown={snip.onPointerDown}
      onPointerMove={snip.onPointerMove}
      onPointerUp={snip.onPointerUp}
    >
      <OverlayHint
        icon={<Scissors size={13} aria-hidden />}
        text={
          snip.phase === 'confirm'
            ? 'Ready to snip this part'
            : 'Drag over the part to snip, or click for the whole page'
        }
      >
        {snip.phase === 'confirm' && (
          <Button size="xs" variant="primary" onClick={snip.confirm}>
            Snip it
          </Button>
        )}
        <Button size="xs" variant="subtle" onClick={snip.cancel}>
          Cancel
        </Button>
      </OverlayHint>
      {rect && (
        <Box
          aria-hidden
          position="absolute"
          left={`${rect.x}px`}
          top={`${rect.y}px`}
          w={`${rect.w}px`}
          h={`${rect.h}px`}
          border="2px solid"
          borderColor="brand"
          boxShadow="0 0 0 9999px rgba(0, 0, 0, 0.35)"
          pointerEvents="none"
        />
      )}
    </Box>
  )
}
