import { useCallback, useRef } from 'react'
import type { ProjectDocument } from '@blacksmith/api'
import { useDirectUpload } from '@/shared/hooks'

/** Putting a board's new picture straight into the bucket: answers with its upload's id, which saving the board
 *  attaches. Stays one function while uploads go on. */
export function useBoardUpload(doc: ProjectDocument) {
  const upload = useDirectUpload({ purpose: 'whiteboard_image', ownerId: doc.project })
  const send = useRef(upload.send)
  send.current = upload.send
  return useCallback(
    (file: File) =>
      new Promise<string>((resolve, reject) => send.current(file, { onSuccess: resolve, onError: reject })),
    [],
  )
}
