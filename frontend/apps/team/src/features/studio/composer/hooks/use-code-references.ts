import { useMemo } from 'react'
import { attachmentActions, useAttachments } from '@/stores'
import { referenceKey, type CodeReference } from '../utils/code-references'
import { composerListId } from '../utils/composer-list-id'

/** The code the next message points at, kept with the draft so a reload keeps both. Pointing at the same thing again
 *  replaces it, so lines commented on twice keep the latest words. */
export function useCodeReferences(taskId: string) {
  const id = composerListId(taskId, 'references')
  const references = useAttachments<CodeReference>(id)
  const changes = useMemo(
    () => ({
      addReference: (reference: CodeReference) =>
        attachmentActions.update<CodeReference>(id, (was) => [
          ...was.filter((each) => referenceKey(each) !== referenceKey(reference)),
          reference,
        ]),
      removeReference: (key: string) =>
        attachmentActions.update<CodeReference>(id, (was) =>
          was.some((each) => referenceKey(each) === key) ? was.filter((each) => referenceKey(each) !== key) : was,
        ),
    }),
    [id],
  )
  return { references, ...changes }
}
