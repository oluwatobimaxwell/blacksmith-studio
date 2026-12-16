import { useEffect, useRef, useState } from 'react'
import { useFetchedFile } from './use-fetched-file'

type DocxState = { status: 'loading' } | { status: 'ready' } | { status: 'error'; message: string }

/** A Word document laid out into the element the ref lands on, its pages as Word draws them. The renderer is loaded
 *  only when a document is opened. */
export function useDocxRender(src: string) {
  const file = useFetchedFile<ArrayBuffer>(src, 'bytes')
  const containerRef = useRef<HTMLDivElement>(null)
  const [state, setState] = useState<DocxState>({ status: 'loading' })

  useEffect(() => {
    if (file.status === 'error') setState({ status: 'error', message: file.message })
    if (file.status !== 'ready' || !containerRef.current) return
    let cancelled = false
    const container = containerRef.current
    import('docx-preview')
      .then(({ renderAsync }) =>
        renderAsync(file.data, container, undefined, {
          className: 'docx',
          inWrapper: true,
          breakPages: true,
          ignoreLastRenderedPageBreak: true,
        }),
      )
      .then(() => {
        if (!cancelled) setState({ status: 'ready' })
      })
      .catch((error: unknown) => {
        if (!cancelled) setState({ status: 'error', message: error instanceof Error ? error.message : 'render_failed' })
      })
    return () => {
      cancelled = true
      container.replaceChildren()
    }
  }, [file])

  return { containerRef, state }
}
