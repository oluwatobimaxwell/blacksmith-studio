import { useEffect, useRef, useState } from 'react'
import type { PptxViewer } from '@aiden0z/pptx-renderer'
import { useFetchedFile } from './use-fetched-file'

type SlidesState = { status: 'loading' } | { status: 'ready' } | { status: 'error' }

/**
 * A PowerPoint deck rebuilt into the element the ref lands on, one slide at a time. The renderer sets text as text,
 * caps how much a file may unpack, and blocks media a deck links to outside itself, so an uploaded deck cannot pull
 * anything in. It is loaded only when a deck is opened.
 */
export function usePptxRender(src: string) {
  const file = useFetchedFile<ArrayBuffer>(src, 'bytes')
  const containerRef = useRef<HTMLDivElement>(null)
  const viewerRef = useRef<PptxViewer | null>(null)
  const [state, setState] = useState<SlidesState>({ status: 'loading' })
  const [index, setIndex] = useState(0)
  const [count, setCount] = useState(0)

  useEffect(() => {
    if (file.status === 'error') setState({ status: 'error' })
    if (file.status !== 'ready' || !containerRef.current) return
    let cancelled = false
    const container = containerRef.current
    import('@aiden0z/pptx-renderer')
      .then(({ PptxViewer: Viewer, RECOMMENDED_ZIP_LIMITS }) =>
        Viewer.open(file.data, container, {
          renderMode: 'slide',
          fitMode: 'contain',
          zipLimits: RECOMMENDED_ZIP_LIMITS,
          externalMedia: 'block',
          lazyMedia: true,
          lazySlides: true,
          pdfjs: false,
          onSlideChange: (next) => {
            if (!cancelled) setIndex(next)
          },
        }),
      )
      .then((viewer) => {
        if (cancelled || viewer.slideCount === 0) {
          viewer.destroy()
          if (!cancelled) setState({ status: 'error' })
          return
        }
        viewerRef.current = viewer
        setIndex(viewer.currentSlideIndex)
        setCount(viewer.slideCount)
        setState({ status: 'ready' })
      })
      .catch(() => {
        if (!cancelled) setState({ status: 'error' })
      })
    return () => {
      cancelled = true
      viewerRef.current?.destroy()
      viewerRef.current = null
    }
  }, [file])

  return {
    containerRef,
    state,
    index,
    count,
    go: (next: number) => void viewerRef.current?.goToSlide(Math.min(Math.max(next, 0), Math.max(count - 1, 0))),
  }
}
