import { useState, type RefObject } from 'react'
import { NO_OVERLAY, type AppOverlay } from '@blacksmith/apps-sdk/protocol'
import { useShortcut } from '@blacksmith/common/shortcuts'
import { useAnchorRect } from '@blacksmith/ui-kit'
import { overlayDismissed } from '../utils/app-bridge'
import { overlayHole } from '../utils/overlay-hole'
import { postToFrame } from '../utils/post-to-frame'

/** An app screen's overlay as Studio draws it: the shade the screen told of, laid over Studio's window with a hole
 *  for the frame, and closing it, by a click on that shade or Escape anywhere in Studio, as the screen's own would. */
export function useAppOverlay(frame: RefObject<HTMLIFrameElement | null>, origin: string) {
  const [shown, setShown] = useState<{ overlay: AppOverlay; frame: HTMLIFrameElement | null }>({
    overlay: NO_OVERLAY,
    frame: null,
  })
  const rect = useAnchorRect(shown.frame, shown.overlay.open)
  const dismiss = () => postToFrame(frame, origin, overlayDismissed())
  useShortcut('Escape', dismiss, shown.overlay.open)
  return {
    isOpen: shown.overlay.open,
    /** The shade to draw, or null while the screen has none open. */
    shade: shown.overlay.open && rect ? { ...shown.overlay, clipPath: overlayHole(rect) } : null,
    onOverlay: (overlay: AppOverlay) => setShown({ overlay, frame: frame.current }),
    dismiss,
  }
}
