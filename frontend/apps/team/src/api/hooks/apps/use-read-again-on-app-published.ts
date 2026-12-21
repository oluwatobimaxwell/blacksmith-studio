import { AppPublishStateEnum } from '@blacksmith/api'
import { useReadAgainOn } from '@blacksmith/common/queries'
import { ChannelKind, EventType } from '@blacksmith/common/realtime'

/** A list of the workspace's apps read again as one built in Studio is published: only then is there a new version to
 *  list. Not with no workspace. */
export function useReadAgainOnAppPublished(workspaceId: string, queryKey: readonly unknown[]) {
  useReadAgainOn(
    ChannelKind.Workspace,
    workspaceId,
    EventType.AppPublish,
    queryKey,
    undefined,
    (message: { state?: string }) => message.state === AppPublishStateEnum.PUBLISHED,
  )
}
