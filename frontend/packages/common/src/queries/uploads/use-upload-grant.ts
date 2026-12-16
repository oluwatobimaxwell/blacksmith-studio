import { uploadsCreateMutation, useApiMutation, type PurposeEnum, type UploadGrant } from '@blacksmith/api'
import type { Callbacks } from '../../utils/callbacks'

interface Request {
  purpose: PurposeEnum
  ownerId: string
  file: File
}

/** A grant to put one file straight into the bucket: where, with which headers, until when. */
export function useUploadGrant() {
  const mutation = useApiMutation({ ...uploadsCreateMutation() })
  return {
    request: ({ purpose, ownerId, file }: Request, callbacks: Callbacks<UploadGrant>) =>
      mutation.mutate(
        {
          body: {
            purpose,
            owner_id: ownerId,
            name: file.name,
            content_type: file.type || 'application/octet-stream',
            size: file.size,
          },
        },
        callbacks,
      ),
  }
}
