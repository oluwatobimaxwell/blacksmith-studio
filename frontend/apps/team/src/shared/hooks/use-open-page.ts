import { useCallback } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { opensOverPage } from '@/shared/utils/opens-over-page'

/** Opens an address: a settings modal or a full-screen page over the page the reader is on, so closing it comes back here; anything else
 *  as a page of its own. */
export function useOpenPage() {
  const navigate = useNavigate()
  const location = useLocation()
  return useCallback(
    (to: string) => navigate(to, opensOverPage(to) ? { state: { backgroundLocation: location } } : undefined),
    [navigate, location],
  )
}
