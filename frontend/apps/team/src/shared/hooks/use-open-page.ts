import { useCallback } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { isSettingsModal } from '@/shared/utils/is-settings-modal'

/** Opens an address: a settings modal over the page the reader is on, so closing it comes back here; anything else
 *  as a page of its own. */
export function useOpenPage() {
  const navigate = useNavigate()
  const location = useLocation()
  return useCallback(
    (to: string) => navigate(to, isSettingsModal(to) ? { state: { backgroundLocation: location } } : undefined),
    [navigate, location],
  )
}
