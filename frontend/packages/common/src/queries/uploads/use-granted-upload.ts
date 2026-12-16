import type { PurposeEnum } from '@blacksmith/api'
import type { Callbacks } from '../../utils/callbacks'
import { putFile } from '../../utils/put-file'
import { fail, succeed } from '../../utils/settle'
import { useUploadGrant } from './use-upload-grant'

/** A file put straight into the bucket under a grant, ready to attach to its record: the upload's id once it is in. */
export function useGrantedUpload(purpose: PurposeEnum) {
  const grant = useUploadGrant()
  return (file: File, ownerId: string, callbacks: Callbacks<string>) =>
    grant.request(
      { purpose, ownerId, file },
      {
        onSuccess: (granted) =>
          putFile(granted.put_url, file, { headers: granted.headers }).then(
            () => succeed(callbacks, granted.upload_id),
            (error: Error) => fail(callbacks, error),
          ),
        onError: (error) => fail(callbacks, error),
      },
    )
}
