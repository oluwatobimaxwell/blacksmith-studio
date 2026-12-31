import { Outlet, useParams } from 'react-router-dom'
import { SettingsModal } from '@blacksmith/ui-kit'
import { useFullScreen } from '@blacksmith/common/hooks'
import { Path } from '@/router/paths'
import { useBuildPath } from '@/shared/hooks/use-build-path'
import { useCloseOverlayRoute } from '@/shared/hooks'
import { SectionGuard } from './components/section-guard'
import { useProjectSettingsRail } from './hooks/use-project-settings-rail'
import { useSectionAccess } from './hooks/use-section-access'

/** The project's settings as a modal of their own over the page they were opened from, like the workspace's: its
 *  sections in the rail, the danger zone at its foot. Closing goes back there, or to the project's home when the
 *  settings were reached directly. */
export default function ProjectSettingsPage() {
  const { projectId } = useParams<{ projectId: string }>()
  const p = useBuildPath()
  const access = useSectionAccess(projectId)
  const rail = useProjectSettingsRail(access)
  const handleClose = useCloseOverlayRoute(p.build(Path.Project))
  const { isFullScreen, onToggleFullScreen } = useFullScreen('project-settings:full-screen')

  if (!projectId) return null

  return (
    <SettingsModal
      isOpen
      onClose={handleClose}
      rail={rail}
      isFullScreen={isFullScreen}
      onToggleFullScreen={onToggleFullScreen}
    >
      <SectionGuard access={access}>
        <Outlet />
      </SectionGuard>
    </SettingsModal>
  )
}
