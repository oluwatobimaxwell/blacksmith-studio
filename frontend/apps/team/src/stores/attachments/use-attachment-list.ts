import { useMemo } from 'react'
import { attachmentActions } from './attachment-actions'
import { useAttachments } from './use-attachments'

/** A list of attachments kept by `id`, one added twice, by its key, kept once; its changes keep their identity while
 *  the id does. */
export function useAttachmentList<T extends { key: string }>(id: string) {
  const items = useAttachments<T>(id)
  const changes = useMemo(
    () => ({
      add: (added: readonly T[]) =>
        attachmentActions.update<T>(id, (was) => {
          const fresh = added.filter((item) => !was.some((each) => each.key === item.key))
          return fresh.length ? [...was, ...fresh] : was
        }),
      remove: (key: string) =>
        attachmentActions.update<T>(id, (was) =>
          was.some((item) => item.key === key) ? was.filter((item) => item.key !== key) : was,
        ),
      clear: () => attachmentActions.clear([id]),
    }),
    [id],
  )
  return { items, ...changes }
}
