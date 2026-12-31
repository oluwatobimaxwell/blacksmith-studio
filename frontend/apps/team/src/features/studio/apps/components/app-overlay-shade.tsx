import { Box } from '@chakra-ui/react'
import { Portal } from '@blacksmith/ui-kit'
import type { AppOverlay } from '@blacksmith/apps-sdk/protocol'
import { artifactMotion } from '@/features/docs/utils/artifact-motion'

interface Props {
  /** Its colour and filter, and the clip path that leaves the frame out. */
  shade: (Omit<AppOverlay, 'open'> & { clipPath: string }) | null
  onDismiss: () => void
}

/** The shade an app's overlay lays over its own screen, laid over the rest of Studio's window too, leaving the frame
 *  out: a drawer the app opens dims the whole window as Studio's own do. Clicking it closes the app's overlay. */
export function AppOverlayShade({ shade, onDismiss }: Props) {
  if (!shade) return null
  const filter = shade.backdropFilter === 'none' ? undefined : shade.backdropFilter
  return (
    <Portal>
      <Box
        position="fixed"
        inset={0}
        zIndex="overlay"
        bg={shade.background}
        animation={artifactMotion.appear}
        sx={{
          backdropFilter: filter,
          WebkitBackdropFilter: filter,
          clipPath: shade.clipPath,
          '@media (prefers-reduced-motion: reduce)': { animation: 'none' },
        }}
        onClick={onDismiss}
        aria-hidden
      />
    </Portal>
  )
}
