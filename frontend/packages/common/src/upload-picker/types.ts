export type UploadStatus = 'uploading' | 'done' | 'failed'

export interface UploadItem {
  /** This file's, in this list. */
  key: string
  file: File
  status: UploadStatus
  /** From 0 to 1. */
  progress: number
  /** What the owning request sends, once the file is in the bucket. */
  uploadId: string | null
  error: string
}

/** What the picker drives: the files so far, and what can be done to them.
 *  An app's upload hook provides it. */
export interface UploadList {
  items: UploadItem[]
  add: (files: Iterable<File>) => void
  retry: (key: string) => void
  remove: (key: string) => void
}
