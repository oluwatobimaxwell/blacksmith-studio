import { attachmentsOf } from './attachments-of'
import { useAttachmentsStore } from './attachments-store'

/** A list of a chat's attachments, redrawing only whoever reads it, and only as that list changes. */
export function useAttachments<T>(id: string): readonly T[] {
  return useAttachmentsStore((state) => attachmentsOf<T>(state, id))
}
