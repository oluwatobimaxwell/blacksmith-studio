import type { AppBuild } from '@blacksmith/api'
import { useFailureToast } from '@blacksmith/common/hooks'
import { useAppBuilds, useOpenAppBuild } from '@/api/hooks/apps'
import { useGoToBuildChat } from '@/features/app-builder'

/** The workspace's apps being built, for those who build them, and opening a new code chat on one in the project it
 *  was started in. */
export function useAppsBeingBuilt(workspaceId: string, canBuild: boolean) {
  const builds = useAppBuilds(workspaceId, canBuild).data ?? []
  const opening = useOpenAppBuild()
  const goTo = useGoToBuildChat()
  const failed = useFailureToast()
  const open = (build: AppBuild) =>
    opening.mutate(
      { path: { org_id: workspaceId, app_id: build.id }, body: { project: build.made_in.id } },
      { onSuccess: goTo, onError: failed("Couldn't open the builder") },
    )
  return { builds, open, isOpening: opening.isPending }
}

export type AppsBeingBuilt = ReturnType<typeof useAppsBeingBuilt>
