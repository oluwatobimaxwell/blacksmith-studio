import { useEffect, useMemo, useState } from 'react'
import type { InternalAttachment } from '../types'
import { localAttachment } from '../utils/local-attachment'

/** A file not sent yet, opened in the attachment viewer: a local address made for it as it opens, let go as it shuts.
 *  A picture keeps the preview it already has. */
export function useLocalAttachmentView(attachment: InternalAttachment) {
  const [url, setUrl] = useState<string | null>(null)

  useEffect(() => {
    if (!url || url === attachment.previewUrl) return
    return () => URL.revokeObjectURL(url)
  }, [url, attachment.previewUrl])

  const viewing = useMemo(() => (url ? localAttachment(attachment, url) : null), [attachment, url])

  return {
    viewing,
    open: () => setUrl(attachment.previewUrl ?? URL.createObjectURL(attachment.file)),
    close: () => setUrl(null),
  }
}
