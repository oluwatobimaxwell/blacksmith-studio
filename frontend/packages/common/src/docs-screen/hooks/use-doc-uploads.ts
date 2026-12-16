import { useState } from 'react'
import { useToast } from '@blacksmith/ui-kit'
import { useUploadProjectDocs } from '../../queries/project-docs'
import { uploadedDocsTitle } from '../utils'
import { useFailureToast } from '../../hooks/use-failure-toast'
import { useDocWords } from '../words'

/** Files picked or dropped on the docs page, kept as the project's docs, with a toast either way. */
export function useDocUploads(projectId: string | undefined) {
  const toast = useToast()
  const words = useDocWords()
  const failed = useFailureToast()
  const { upload } = useUploadProjectDocs(projectId)
  const [isUploading, setUploading] = useState(false)

  /** `onDone` hears true once the files are docs. */
  const add = (files: File[], onDone?: (isIn: boolean) => void) => {
    setUploading(true)
    upload(files, {
      onSuccess: (docs) => {
        toast({ intent: 'success', title: uploadedDocsTitle(docs.length, words.doc) })
        onDone?.(true)
      },
      onError: (error) => {
        failed("Couldn't add the files")(error)
        onDone?.(false)
      },
      onSettled: () => setUploading(false),
    })
  }

  return { add, isUploading }
}
