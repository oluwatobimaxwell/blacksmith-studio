import { useRef, type ReactNode } from 'react'
import { Box, type BoxProps } from '@chakra-ui/react'
import { Flex } from '../../atoms'
import { SplitScreen } from '../../layouts/split-screen'
import { ModalShell, ModalShellControls } from '../modal-shell'

export type SplitModalSize = 'md' | 'lg' | 'xl'

export interface SplitModalPanel {
  content: ReactNode
  isOpen: boolean
  /** Beside the close button, over the panel. */
  header?: ReactNode
  onClose: () => void
  /** In the panel's place while it is closed, such as a bar that opens it. */
  closed?: ReactNode
  /** Its width when first opened. */
  width?: string
  /** Keeps the width it was dragged to under this key. */
  persistWidthKey?: string
}

const SIZE_TO_MAX_W: Record<SplitModalSize, string> = {
  md: '900px',
  lg: '1180px',
  xl: '1360px',
}

export interface SplitModalProps {
  isOpen: boolean
  onClose: () => void
  /** Left rail — navigation or a context list. Rendered full-height,
   *  flush against the modal's left edge. Typically a `SettingsRail`
   *  or another `NavRail`-style column. */
  sidebar: ReactNode
  /** Main content region. Scrolls independently of the sidebar. */
  children: ReactNode
  /** A panel on the right, beside the content rather than in its scroll, that the reader drags wider or narrower: a
   *  chat or a detail. */
  split?: SplitModalPanel
  /** Width tier. Defaults to `lg` (1180px). */
  size?: SplitModalSize
  /** Explicit max width (at `md`+); overrides `size`. */
  maxW?: string | number
  /** Modal height at `md`+. Defaults to `80vh`. */
  height?: string | number
  /** Background of the content region. Defaults to `surface.canvas`. */
  contentBg?: BoxProps['bg']
  /** Hide the auto-rendered close button. Rare. */
  hideCloseButton?: boolean
  /** Fill the whole viewport; see `ModalShell`. */
  isFullScreen?: boolean
  /** See `ModalShell`: a button beside the close one that fills the screen. */
  onToggleFullScreen?: () => void
}

/**
 * The composed two-pane modal every "sidebar + detail" surface should
 * reach for — a wide, centered dialog split into a full-height left rail
 * and an independently scrolling content region. Builds on `ModalShell`
 * (the shared big-modal chrome) and adds the kit's width scale and the
 * two-pane split. The full-screen and close buttons sit in a bar across the
 * top of the content, so what scrolls never passes under them.
 *
 *   ┌──────────┬──────────────────────┐ [×]
 *   │          │                      │
 *   │ sidebar  │  content             │
 *   │ (rail)   │  (scrollable)        │
 *   │          │                      │
 *   └──────────┴──────────────────────┘
 *
 * Drop in a rail and a content region (an `Outlet`, a form, etc.):
 *
 * ```tsx
 * <SplitModal isOpen onClose={handleClose} sidebar={<SettingsRail … />}>
 *   <Outlet />
 * </SplitModal>
 * ```
 */
export function SplitModal({
  isOpen,
  onClose,
  sidebar,
  children,
  split,
  size = 'lg',
  maxW,
  height = '80vh',
  contentBg = 'surface.canvas',
  hideCloseButton = false,
  isFullScreen = false,
  onToggleFullScreen,
}: SplitModalProps) {
  // Opening focus goes to the page, not the first row of the menu, whose ring would read as a selection.
  const contentRef = useRef<HTMLDivElement>(null)
  const content = { ref: contentRef, tabIndex: -1, _focus: { outline: 'none' } }
  return (
    <ModalShell
      initialFocusRef={contentRef}
      isOpen={isOpen}
      onClose={onClose}
      maxW={maxW ?? SIZE_TO_MAX_W[size]}
      height={height}
      isFullScreen={isFullScreen}
      hideControls
    >
      <Flex h="full">
        {sidebar}
        <Flex direction="column" flex={1} minW={0} h="full" bg={contentBg}>
          <Flex justify="flex-end" align="center" flexShrink={0} h="52px" px="md">
            <ModalShellControls
              onClose={onClose}
              hideCloseButton={hideCloseButton}
              isFullScreen={isFullScreen}
              onToggleFullScreen={onToggleFullScreen}
            />
          </Flex>
          <Flex flex={1} minH={0}>
            {split ? (
              <>
                <SplitScreen
                  flex={1}
                  minW={0}
                  h="full"
                  isOpen={split.isOpen}
                  onClose={split.onClose}
                  right={split.content}
                  rightHeader={split.header}
                  rightWidth={split.width ?? '440px'}
                  minRightWidth={320}
                  rightBg="surface.canvas"
                  persistWidthKey={split.persistWidthKey}
                >
                  <Box flex={1} h="full" position="relative" overflowY="auto" bg={contentBg} {...content}>
                    {children}
                  </Box>
                </SplitScreen>
                {!split.isOpen && split.closed}
              </>
            ) : (
              <Box flex={1} position="relative" overflowY="auto" bg={contentBg} {...content}>
                {children}
              </Box>
            )}
          </Flex>
        </Flex>
      </Flex>
    </ModalShell>
  )
}
