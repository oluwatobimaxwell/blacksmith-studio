import { AppPublishStateEnum } from '@blacksmith/api'
import { useMe } from '@blacksmith/common/hooks'
import { ChannelKind, EventType, useChannelEvent } from '@blacksmith/common/realtime'
import { useToast } from '@blacksmith/ui-kit'
import type { AppPublishNews } from '../types/app-publish-news'
import { publishStatus } from '../utils/publish-status'

/** Whoever pressed Publish told how it went once it ends, wherever they are in the workspace's apps: its dialog may
 *  have closed with the row it was opened from. */
export function usePublishToasts(workspaceId: string) {
  const { data: me } = useMe()
  const toast = useToast()
  useChannelEvent<AppPublishNews>(ChannelKind.Workspace, me ? workspaceId : '', EventType.AppPublish, {
    onMessage: (news) => {
      if (news.by !== me?.id || news.state === AppPublishStateEnum.BUILDING) return
      const status = publishStatus(news)
      if (status) toast({ intent: status.intent, title: news.name, description: status.text })
    },
  })
}
