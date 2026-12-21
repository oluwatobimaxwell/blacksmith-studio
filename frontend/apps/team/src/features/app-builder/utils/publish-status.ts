import { AppPublishStateEnum, type AppPublish } from '@blacksmith/api'

export interface PublishStatus {
  intent: 'info' | 'success' | 'danger'
  text: string
}

/** How the app's last publish went, said for the person: none before its first. */
export function publishStatus(
  latest: Pick<AppPublish, 'state' | 'version' | 'message'> | null | undefined,
): PublishStatus | null {
  if (!latest) return null
  switch (latest.state) {
    case AppPublishStateEnum.BUILDING:
      return { intent: 'info', text: `Publishing ${latest.version}. It takes about a minute.` }
    case AppPublishStateEnum.PUBLISHED:
      return { intent: 'success', text: `${latest.version} is published for the workspace.` }
    default:
      return { intent: 'danger', text: latest.message || `${latest.version} wasn't published.` }
  }
}
