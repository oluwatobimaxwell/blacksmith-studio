import { useState } from 'react'

/** The files picked in an upload dialog so far, and sending them: one file at a time where only one is taken, the new
 *  pick replacing the last. Cleared once they are sent. */
export function usePickedFiles({
  multiple,
  onUpload,
  onDone,
}: {
  multiple: boolean
  /** Sends them; `onDone` hears true once they are in. */
  onUpload: (files: File[], onDone: (isIn: boolean) => void) => void
  onDone: () => void
}) {
  const [files, setFiles] = useState<File[]>([])
  const [isSending, setSending] = useState(false)

  const send = () => {
    setSending(true)
    onUpload(files, (isIn) => {
      setSending(false)
      if (!isIn) return
      setFiles([])
      onDone()
    })
  }

  return {
    files,
    add: (picked: File[]) => setFiles((current) => (multiple ? [...current, ...picked] : picked.slice(0, 1))),
    remove: (index: number) => setFiles((current) => current.filter((_, at) => at !== index)),
    clear: () => setFiles([]),
    send,
    isSending,
  }
}
