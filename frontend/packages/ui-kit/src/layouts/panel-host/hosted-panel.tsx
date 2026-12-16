import { useId, useLayoutEffect, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { PanelChrome } from './panel-chrome'
import { usePanelHost, type HostedPanelSpec } from './panel-host-context'

interface Props extends HostedPanelSpec {
  isOpen: boolean
  header?: ReactNode
  headerOverlay?: boolean
  onClose?: () => void
  children: ReactNode
}

/** A side panel drawn in the frame's `PanelHost`, the whole height of the frame, rather than inside the page that
 *  opens it. Draws nothing outside a host. */
export function HostedPanel({ isOpen, header, headerOverlay, onClose, width, persistWidthKey, bg, children }: Props) {
  const host = usePanelHost()
  const id = useId()
  const claim = host?.claim
  const release = host?.release
  // The width's shape, not its identity: a fresh object each render would claim the panel again and again.
  const widthShape = JSON.stringify(width ?? null)

  useLayoutEffect(() => {
    if (!claim || !release || !isOpen) return undefined
    claim(id, { width: JSON.parse(widthShape) ?? undefined, persistWidthKey, bg })
    return () => release(id)
  }, [claim, release, id, isOpen, widthShape, persistWidthKey, bg])

  if (!host?.target || !isOpen || host.activeId !== id) return null
  return createPortal(
    <PanelChrome header={header} headerOverlay={headerOverlay} headerHeight={host.headerHeight} onClose={onClose}>
      {children}
    </PanelChrome>,
    host.target,
  )
}
