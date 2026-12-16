import type { ReactNode } from 'react'
import { Flex } from '../../atoms/flex'
import { SplitModal, type SplitModalProps } from '../../molecules/split-modal'
import { SettingsRail, type SettingsRailProps } from './settings-rail'
import { SETTINGS_CONTENT_MAX_W } from './utils/settings-content-max-w'

export interface SettingsModalProps extends Pick<
  SplitModalProps,
  'size' | 'maxW' | 'height' | 'contentBg' | 'hideCloseButton' | 'isFullScreen' | 'onToggleFullScreen' | 'split'
> {
  isOpen: boolean
  onClose: () => void
  /** Rail configuration — forwarded verbatim to the kit's `SettingsRail`
   *  (entries, header, footer, width, search placeholder, …). The
   *  consumer computes the entries; the modal renders the rail. */
  rail: SettingsRailProps
  /** How wide a section may grow, centred, so full screen doesn't stretch it edge to edge. Defaults to the content
   *  width of the modal's own size, so the modal at that size looks the same. */
  contentMaxW?: string
  /** The active section — typically a router `Outlet`. Scrolls
   *  independently of the rail. */
  children: ReactNode
}

/**
 * The composed settings modal every "sidebar + section" surface should
 * reach for. Wraps `SplitModal` chrome around the kit's `SettingsRail`,
 * so consumers only supply the rail config and the section content — the
 * wide centered dialog, the pinned close button, and the rail itself are
 * all handled internally. Collapses the near-identical project-, user-,
 * and org-settings shells into one call site.
 *
 *   ┌──────────┬──────────────────────┐ [×]
 *   │ Settings │                      │
 *   │  · rail  │  section (children)  │
 *   │  · rail  │  (scrollable)        │
 *   └──────────┴──────────────────────┘
 *
 * Compute the entries in a hook, then hand the config in:
 *
 * ```tsx
 * const rail = useProjectSettingsRail(projectId)
 * <SettingsModal isOpen onClose={handleClose} rail={rail}>
 *   <Outlet />
 * </SettingsModal>
 * ```
 */
export function SettingsModal({ isOpen, onClose, rail, contentMaxW, children, ...split }: SettingsModalProps) {
  return (
    <SplitModal isOpen={isOpen} onClose={onClose} sidebar={<SettingsRail {...rail} />} {...split}>
      {/* Grows with the section, not fixed to the screen, so a sticky save bar still pins to the bottom; the section
          fills it, so its footer sits at the bottom of a short page. */}
      <Flex
        direction="column"
        minH="full"
        w="full"
        maxW={contentMaxW ?? SETTINGS_CONTENT_MAX_W[split.size ?? 'lg']}
        mx="auto"
        sx={{ '& > *': { flexGrow: 1 } }}
      >
        {children}
      </Flex>
    </SplitModal>
  )
}
