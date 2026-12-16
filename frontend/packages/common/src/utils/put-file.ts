interface PutOptions {
  /** Sent exactly as the grant gave them: the signature covers them. */
  headers: Record<string, string>
  /** From 0 to 1, as the bytes go. */
  onProgress?: (fraction: number) => void
  signal?: AbortSignal
}

/** The error a cancelled upload rejects with, so a caller can tell it from a failure. */
export const UPLOAD_CANCELLED = 'AbortError'

/**
 * PUT a file to a signed URL. Over `XMLHttpRequest` rather than `fetch`,
 * which cannot report how much of an upload has gone.
 */
export function putFile(url: string, file: Blob, { headers, onProgress, signal }: PutOptions): Promise<void> {
  return new Promise((resolve, reject) => {
    const request = new XMLHttpRequest()
    request.open('PUT', url)
    for (const [name, value] of Object.entries(headers)) request.setRequestHeader(name, value)
    request.upload.onprogress = (event) => {
      if (event.lengthComputable) onProgress?.(event.loaded / event.total)
    }
    request.onload = () =>
      request.status >= 200 && request.status < 300
        ? resolve()
        : reject(new Error('The file could not be uploaded. Try it again.'))
    request.onerror = () => reject(new Error('The file could not be uploaded. Check the connection and try again.'))
    request.onabort = () => reject(new DOMException('The upload was cancelled.', UPLOAD_CANCELLED))
    signal?.addEventListener('abort', () => request.abort(), { once: true })
    request.send(file)
  })
}
