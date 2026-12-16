import { Outlet } from 'react-router-dom'
import { SettingsModal } from '@blacksmith/ui-kit'
import { useFullScreen } from '@blacksmith/common/hooks'
import { useCloseOverlayRoute } from '@/shared/hooks'
import { useUserSettingsRail } from './hooks/use-user-settings-rail'

/**
 * Personal settings as a modal over the app. Opened with
 * `state.backgroundLocation` so closing returns to wherever it was
 * launched from; falls back to the dashboard when reached directly.
 *
 * A modal is right here and was wrong for the organisation, which
 * moved to an area of its own: these are errands — change a name,
 * switch a theme, rotate a password — and each ends by going back to
 * what you were doing. Running an organisation does not.
 */
export default function SettingsPage() {
  const rail = useUserSettingsRail()
  const handleClose = useCloseOverlayRoute()
  const { isFullScreen, onToggleFullScreen } = useFullScreen('account-settings:full-screen')

  return (
    <SettingsModal
      isOpen
      onClose={handleClose}
      rail={rail}
      isFullScreen={isFullScreen}
      onToggleFullScreen={onToggleFullScreen}
    >
      <Outlet />
    </SettingsModal>
  )
}
