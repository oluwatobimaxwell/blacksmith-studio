import { SettingsModal } from '@blacksmith/ui-kit'
import { useFullScreen } from '@blacksmith/common/hooks'
import { RouteOutlet } from '@blacksmith/common/route-outlet'
import { Path } from '@/router/paths'
import { useBuildPath } from '@/shared/hooks/use-build-path'
import { useCloseOverlayRoute } from '@/shared/hooks'
import { useWorkspaceSettingsRail } from './hooks/use-workspace-settings-rail'

/**
 * The workspace's settings as a modal of their own over the page they were opened from, its sections in the rail and
 * the danger zone at its foot. Closing goes back there, or to the workspace's overview when it was reached directly.
 */
export function WorkspaceSettingsModal() {
  const p = useBuildPath()
  const rail = useWorkspaceSettingsRail()
  const handleClose = useCloseOverlayRoute(p.build(Path.Overview))
  const { isFullScreen, onToggleFullScreen } = useFullScreen('workspace-settings:full-screen')

  return (
    <SettingsModal
      isOpen
      onClose={handleClose}
      rail={rail}
      isFullScreen={isFullScreen}
      onToggleFullScreen={onToggleFullScreen}
    >
      <RouteOutlet fallback={null} />
    </SettingsModal>
  )
}
