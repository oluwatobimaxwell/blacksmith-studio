import { useEffect, useState } from 'react'

export type FetchedFile<T> = { status: 'loading' } | { status: 'ready'; data: T } | { status: 'error'; message: string }

/** A file's contents, fetched from where it is stored, as text or as bytes. Skipped while `enabled` is off, such as
 *  for a file too large to preview. */
export function useFetchedFile<T extends string | ArrayBuffer>(
  src: string,
  as: T extends string ? 'text' : 'bytes',
  enabled = true,
): FetchedFile<T> {
  const [state, setState] = useState<FetchedFile<T>>({ status: 'loading' })

  useEffect(() => {
    if (!enabled) return
    let cancelled = false
    setState({ status: 'loading' })
    fetch(src)
      .then((response) => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`)
        return (as === 'text' ? response.text() : response.arrayBuffer()) as Promise<T>
      })
      .then((data) => {
        if (!cancelled) setState({ status: 'ready', data })
      })
      .catch((error: unknown) => {
        if (!cancelled) setState({ status: 'error', message: error instanceof Error ? error.message : 'fetch_failed' })
      })
    return () => {
      cancelled = true
    }
  }, [src, as, enabled])

  return state
}
