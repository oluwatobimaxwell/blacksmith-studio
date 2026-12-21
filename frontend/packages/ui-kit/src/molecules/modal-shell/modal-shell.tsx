import type { ReactNode, RefObject } from 'react'
import { Box } from '@chakra-ui/react'
import { Modal, ModalContent, ModalOverlay } from '../../atoms'
import { ModalShellControls } from './modal-shell-controls'

export interface ModalShellProps {
  isOpen: boolean
  onClose: () => void
  /** Everything inside the dialog frame. Fills the fixed height —
   *  give it a scroll region (`overflowY="auto"`) or a `Flex h="full"`
   *  column so long content stays inside the shell. */
  children: ReactNode
  /** Max width of the dialog at `md`+ (mobile is always fullscreen).
   *  Defaults to 1180px. */
  maxW?: string | number
  /** Fixed dialog height at `md`+ (mobile is always full viewport
   *  height). Defaults to `80vh`. */
  height?: string | number
  /** Hide the auto-rendered close button. Rare. */
  hideCloseButton?: boolean
  /** Fill the whole viewport at every breakpoint, edge to edge with
   *  square corners; `maxW` and `height` are set aside while it is on. */
  isFullScreen?: boolean
  /** Offers a button beside the close one that fills the screen and
   *  puts it back. The caller keeps `isFullScreen`, so it can remember
   *  the choice. */
  onToggleFullScreen?: () => void
  /** Leave the full-screen and close buttons to the content, which sets `ModalShellControls` in a bar of its own,
   *  so nothing scrolls under them. */
  hideControls?: boolean
  /** What takes the focus as it opens. Unset, the first thing in it that can. */
  initialFocusRef?: RefObject<HTMLElement | null>
}

/**
 * The shared chrome behind every "big modal" in the app — a wide,
 * centered dialog with a fixed height, clipped corners, and a pinned
 * close button. `SplitModal` and `SettingsModal` build on it; reach for
 * it directly when a large modal is single-pane (a full-height editor,
 * a tall form) and doesn't want a sidebar. Focus-trap, outside-click
 * dismiss, `Esc` dismiss, and return-focus all come from Chakra for
 * free.
 *
 * Responsive: below the `md` breakpoint it goes fullscreen (edge-to-edge,
 * full viewport height, square corners); from `md` up it's the centered
 * `maxW`×`height` card. `maxW`/`height` only apply at `md` and above.
 *
 * The close button sits at the frame level (`zIndex` above the body) so
 * it stays put while the content scrolls underneath.
 *
 * ```tsx
 * <ModalShell isOpen={isOpen} onClose={onClose} maxW="960px" height="82vh">
 *   <Flex direction="column" h="full">…</Flex>
 * </ModalShell>
 * ```
 */
export function ModalShell({
  isOpen,
  onClose,
  children,
  maxW = '1180px',
  height = '80vh',
  hideCloseButton = false,
  isFullScreen = false,
  onToggleFullScreen,
  hideControls = false,
  initialFocusRef,
}: ModalShellProps) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      size={isFullScreen ? 'full' : { base: 'full', md: '6xl' }}
      isCentered
      scrollBehavior="inside"
      initialFocusRef={initialFocusRef}
    >
      <ModalOverlay />
      <ModalContent
        // Below `md` the dialog fills the viewport edge-to-edge; from
        // `md` up it's the centered, fixed-height card.
        maxW={{ base: '100%', md: isFullScreen ? '100%' : maxW }}
        h={{ base: 'screen', md: isFullScreen ? 'screen' : height }}
        maxH={{ base: 'screen', md: isFullScreen ? 'screen' : height }}
        borderRadius={{ base: 0, md: isFullScreen ? 0 : 'lg' }}
        overflow="hidden"
      >
        {!hideControls && (
          <Box position="absolute" top="md" right="md" zIndex={2}>
            <ModalShellControls
              onClose={onClose}
              hideCloseButton={hideCloseButton}
              isFullScreen={isFullScreen}
              onToggleFullScreen={onToggleFullScreen}
            />
          </Box>
        )}
        {children}
      </ModalContent>
    </Modal>
  )
}
