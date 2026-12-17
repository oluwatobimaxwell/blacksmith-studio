import { useCallback, useEffect, useRef, useState, type ChangeEvent, type ClipboardEvent } from 'react'
import type { InternalAttachment } from '../types'
import { sizeRefusal } from '../utils/size-refusal'

interface UseComposerAttachmentsOptions {
  allowAttachments: boolean | string
  maxAttachments: number
  maxFileSize?: number
  maxImageSize?: number
}

/**
 * Owns the attachment list + its side effects: object-URL lifecycle for
 * image previews, accept/reject filtering against size + slot caps,
 * paste handling, and the hidden file-input ref the `+` button drives.
 *
 * `errorNote` surfaces rejection reasons (over-cap, too-large) so the
 * parent can render them in the status line.
 */
export function useComposerAttachments({
  allowAttachments,
  maxAttachments,
  maxFileSize,
  maxImageSize,
}: UseComposerAttachmentsOptions) {
  const [attachments, setAttachments] = useState<InternalAttachment[]>([])
  const [errorNote, setErrorNote] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const objectUrlsRef = useRef<Set<string>>(new Set())

  // Revoke any lingering object URLs on unmount.
  useEffect(() => {
    const urls = objectUrlsRef.current
    return () => {
      urls.forEach((u) => URL.revokeObjectURL(u))
      urls.clear()
    }
  }, [])

  const acceptFiles = useCallback(
    (incoming: File[]) => {
      if (!allowAttachments || incoming.length === 0) return

      const slots = maxAttachments - attachments.length
      const accepted: InternalAttachment[] = []
      const rejected: string[] = []

      for (const file of incoming.slice(0, slots)) {
        const refusal = sizeRefusal(file, { maxFileSize, maxImageSize })
        if (refusal) {
          rejected.push(refusal)
          continue
        }
        const isImage = file.type.startsWith('image/')
        let previewUrl: string | undefined
        if (isImage) {
          previewUrl = URL.createObjectURL(file)
          objectUrlsRef.current.add(previewUrl)
        }
        accepted.push({
          id: `${file.name}-${file.size}-${Date.now()}-${Math.random()}`,
          file,
          previewUrl,
        })
      }

      if (incoming.length > slots) {
        rejected.push(
          slots > 0
            ? `Only ${slots} more fit, so ${incoming.length - slots} were left out.`
            : 'No more files fit in this message.',
        )
      }

      if (accepted.length > 0) {
        setAttachments((prev) => [...prev, ...accepted])
      }
      setErrorNote(rejected.length > 0 ? rejected.join(' ') : null)
    },
    [allowAttachments, attachments.length, maxAttachments, maxFileSize, maxImageSize],
  )

  const removeAttachment = useCallback((id: string) => {
    setAttachments((prev) =>
      prev.filter((a) => {
        if (a.id !== id) return true
        if (a.previewUrl) {
          URL.revokeObjectURL(a.previewUrl)
          objectUrlsRef.current.delete(a.previewUrl)
        }
        return false
      }),
    )
    setErrorNote(null)
  }, [])

  const clearAttachments = useCallback(() => {
    setAttachments((prev) => {
      prev.forEach((a) => {
        if (a.previewUrl) {
          URL.revokeObjectURL(a.previewUrl)
          objectUrlsRef.current.delete(a.previewUrl)
        }
      })
      return []
    })
  }, [])

  const handleFilePick = useCallback(
    (e: ChangeEvent<HTMLInputElement>) => {
      const files = e.target.files ? Array.from(e.target.files) : []
      acceptFiles(files)
      if (fileInputRef.current) fileInputRef.current.value = ''
    },
    [acceptFiles],
  )

  const openPicker = useCallback(
    (accept?: string) => {
      const el = fileInputRef.current
      if (!el) return
      el.accept = accept ?? (typeof allowAttachments === 'string' ? allowAttachments : '')
      el.click()
    },
    [allowAttachments],
  )

  const handlePaste = useCallback(
    (e: ClipboardEvent<HTMLTextAreaElement>) => {
      if (!allowAttachments) return
      const items = e.clipboardData?.items
      if (!items) return
      const files: File[] = []
      for (let i = 0; i < items.length; i++) {
        const item = items[i]
        if (item && item.kind === 'file') {
          const f = item.getAsFile()
          if (f) files.push(f)
        }
      }
      if (files.length > 0) {
        e.preventDefault()
        acceptFiles(files)
      }
    },
    [allowAttachments, acceptFiles],
  )

  return {
    attachments,
    errorNote,
    setErrorNote,
    fileInputRef,
    acceptFiles,
    handleFilePick,
    openPicker,
    handlePaste,
    removeAttachment,
    clearAttachments,
    attachLimitReached: attachments.length >= maxAttachments,
  }
}
