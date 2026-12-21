import {
  organizationsAppsBuildsPublishRetrieveOptions,
  organizationsAppsBuildsPublishRetrieveQueryKey,
  useApiQuery,
} from '@blacksmith/api'
import { useReadAgainOn } from '@blacksmith/common/queries'
import { ChannelKind, EventType } from '@blacksmith/common/realtime'

/** What Publish would publish of an app built in Studio, and how its last publish went: read again as that moves on. */
export function useAppPublishPlan(workspaceId: string, appId: string) {
  const options = { path: { org_id: workspaceId, app_id: appId } }
  useReadAgainOn(
    ChannelKind.Workspace,
    workspaceId,
    EventType.AppPublish,
    organizationsAppsBuildsPublishRetrieveQueryKey(options),
    {
      app: appId,
    },
  )
  return useApiQuery({
    ...organizationsAppsBuildsPublishRetrieveOptions(options),
    enabled: Boolean(workspaceId && appId),
  })
}
