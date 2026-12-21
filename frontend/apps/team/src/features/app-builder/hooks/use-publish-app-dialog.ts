import { useState } from 'react'
import { AppPublishStateEnum } from '@blacksmith/api'
import { useFailureToast } from '@blacksmith/common/hooks'
import { useAppPublishPlan, usePublishApp } from '@/api/hooks/apps'
import { publishStatus } from '../utils/publish-status'

/** Publishing an app built in Studio: the version, the suggested one until changed, what was published last, how the
 *  last publish went as it moves on, and pressing Publish. */
export function usePublishAppDialog(workspaceId: string, appId: string) {
  const plan = useAppPublishPlan(workspaceId, appId).data
  const publishing = usePublishApp()
  const failed = useFailureToast()
  const [typed, setVersion] = useState<string | null>(null)
  const version = typed ?? plan?.suggested ?? ''
  const isBuilding = plan?.latest?.state === AppPublishStateEnum.BUILDING
  const submit = () =>
    publishing.mutate(
      { path: { org_id: workspaceId, app_id: appId }, body: { version: version.trim() } },
      { onError: failed('Not published') },
    )
  return {
    version,
    setVersion,
    published: plan?.published ?? '',
    status: publishStatus(plan?.latest),
    canSubmit: Boolean(plan?.can_publish && version.trim() && !isBuilding),
    isSubmitting: publishing.isPending || isBuilding,
    submit,
  }
}
