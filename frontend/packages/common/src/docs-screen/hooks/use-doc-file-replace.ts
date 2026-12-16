import type { ProjectDocument } from '@blacksmith/api'
import { useToast } from '@blacksmith/ui-kit'
import { useReplaceProjectDocFile } from '../../queries/project-docs'
import { useFailureToast } from '../../hooks/use-failure-toast'

/** Swapping an uploaded doc's file for a new one, with a toast either way. */
export function useDocFileReplace(doc: ProjectDocument) {
  const toast = useToast()
  const failed = useFailureToast()
  const { replace } = useReplaceProjectDocFile(doc)

  /** `onDone` hears true once the new file is in place. */
  return ([file]: File[], onDone: (isIn: boolean) => void) => {
    if (!file) return onDone(false)
    replace(file, {
      onSuccess: () => {
        toast({ intent: 'success', title: 'File replaced' })
        onDone(true)
      },
      onError: (error) => {
        failed("Couldn't replace the file")(error)
        onDone(false)
      },
    })
  }
}
