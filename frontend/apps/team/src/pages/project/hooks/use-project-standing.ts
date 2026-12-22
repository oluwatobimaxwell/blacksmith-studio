import { useMemo } from 'react'
import type { RailAlert } from '@/shared/components/studio-frame'
import { projectAlert } from '../utils'
import { useOverview } from './use-overview'

/** How the project stands as the sidebar's Overview row shows it: nothing while healthy or loading, otherwise its
 *  verdict and the one thing that matters most, as the overview's head says them. */
export function useProjectStanding(): RailAlert | undefined {
  const { isLoading, health, headline } = useOverview()
  return useMemo(() => (isLoading ? undefined : projectAlert(health, headline)), [isLoading, health, headline])
}
