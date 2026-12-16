import { useCallback, useEffect, useRef, useState } from 'react'
import { toApiMutationError, type PurposeEnum } from '@blacksmith/api'
import { useUploadGrant } from '../queries/uploads'
import { fail, putFile, succeed, UPLOAD_CANCELLED, type Callbacks } from '../utils'
import type { UploadItem } from '../upload-picker'

/** What a file taken out while it went up is told. */
const STOPPED = 'The upload was stopped.'

interface Args {
  purpose: PurposeEnum
  /** The record the files are for. */
  ownerId: string
}

/**
 * Files straight to the bucket, each as it is picked: a grant from the
 * server, then a PUT with its own progress. A failed file can be tried
 * again or taken out without the others; taking one out stops it.
 * `uploadIds` are the finished ones, for the request that attaches them.
 */
export function useDirectUpload({ purpose, ownerId }: Args) {
  const grant = useUploadGrant()
  const [items, setItems] = useState<UploadItem[]>([])
  const running = useRef(new Map<string, AbortController>())

  const patch = useCallback((key: string, next: Partial<UploadItem>) => {
    setItems((list) => list.map((item) => (item.key === key ? { ...item, ...next } : item)))
  }, [])

  const start = useCallback(
    (key: string, file: File, callbacks: Callbacks<string> = {}) => {
      const controller = new AbortController()
      running.current.set(key, controller)
      const done = () => running.current.delete(key)
      const failed = (error: unknown) => {
        done()
        if (controller.signal.aborted || (error as Error).name === UPLOAD_CANCELLED)
          return fail(callbacks, new Error(STOPPED))
        const reason = toApiMutationError(error)
        patch(key, { status: 'failed', error: reason.message })
        fail(callbacks, reason)
      }
      grant.request(
        { purpose, ownerId, file },
        {
          onSuccess: (granted) => {
            if (controller.signal.aborted) return failed(new Error(STOPPED))
            putFile(granted.put_url, file, {
              headers: granted.headers,
              signal: controller.signal,
              onProgress: (progress) => patch(key, { progress }),
            }).then(() => {
              patch(key, { status: 'done', progress: 1, uploadId: granted.upload_id })
              done()
              succeed(callbacks, granted.upload_id)
            }, failed)
          },
          onError: failed,
        },
      )
    },
    [grant, purpose, ownerId, patch],
  )

  const stopAll = useCallback(() => {
    running.current.forEach((controller) => controller.abort())
    running.current.clear()
  }, [])

  useEffect(() => stopAll, [stopAll])

  /** One file, sent now: its upload's id once it is in the bucket, or why it failed or that it was stopped. */
  const send = (file: File, callbacks?: Callbacks<string>) => {
    const key = crypto.randomUUID()
    setItems((list) => [...list, { key, file, status: 'uploading' as const, progress: 0, uploadId: null, error: '' }])
    start(key, file, callbacks)
  }

  return {
    items,
    /** The finished files' uploads, in the order they were picked. */
    uploadIds: items.flatMap((item) => (item.uploadId ? [item.uploadId] : [])),
    isUploading: items.some((item) => item.status === 'uploading'),
    hasFailed: items.some((item) => item.status === 'failed'),
    add: (files: Iterable<File>) => {
      Array.from(files).forEach((file) => send(file))
    },
    send,
    retry: (key: string) => {
      const item = items.find((each) => each.key === key)
      if (!item || item.status !== 'failed') return
      patch(key, { status: 'uploading', progress: 0, error: '' })
      start(key, item.file)
    },
    remove: (key: string) => {
      running.current.get(key)?.abort()
      setItems((list) => list.filter((item) => item.key !== key))
    },
    /** Every file gone, and any still going stopped: after the owning request succeeds, or on cancel. */
    reset: () => {
      stopAll()
      setItems([])
    },
  }
}

export type DirectUpload = ReturnType<typeof useDirectUpload>
