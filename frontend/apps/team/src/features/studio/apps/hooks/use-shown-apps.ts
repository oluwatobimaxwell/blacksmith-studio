import { useMemo } from 'react'
import { useProjectApps } from '@/api/hooks/apps'
import { useCurrentProject } from '@/shared/hooks'
import type { StudioKind } from '../types'

/** The project's outside apps that show in this kind of chat; loading until the project's apps have loaded. */
export function useShownApps(kind: StudioKind) {
  const { projectId } = useCurrentProject()
  const listed = useProjectApps(projectId).data
  const apps = useMemo(() => (listed ?? []).filter((each) => each.outside.shows_in.includes(kind)), [listed, kind])
  return { apps, isLoading: listed === undefined }
}
