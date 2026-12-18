import { organizationsAppsBundlesCreateMutation } from '@blacksmith/api'
import { useFailureToast } from '@blacksmith/common/hooks'
import { useGrantedUpload } from '@blacksmith/common/queries/uploads'
import { useToast } from '@blacksmith/ui-kit'
import { useState } from 'react'
import { useWorkspaceAppMutation } from '@/api/hooks/apps'

/** Uploading an app's bundle: the .zip goes straight to the bucket, then the server reads it and installs the app in
 *  the workspace. Says in a toast how it went. */
export function useAppUpload(workspaceId: string) {
  const toast = useToast()
  const put = useGrantedUpload('app_bundle')
  const publish = useWorkspaceAppMutation(workspaceId, organizationsAppsBundlesCreateMutation())
  const [isPutting, setPutting] = useState(false)
  const said = useFailureToast()('Could not add the app')
  const failed = (error: Error) => {
    setPutting(false)
    said(error)
  }
  const upload = (file: File) => {
    setPutting(true)
    put(file, workspaceId, {
      onSuccess: (uploadId) => {
        setPutting(false)
        publish.mutate(
          { path: { org_id: workspaceId }, body: { upload: uploadId } },
          {
            onSuccess: (installed) =>
              toast({ intent: 'success', title: `${installed.outside?.name ?? installed.app} is added` }),
            onError: failed,
          },
        )
      },
      onError: failed,
    })
  }
  return { upload, isUploading: isPutting || publish.isPending }
}
