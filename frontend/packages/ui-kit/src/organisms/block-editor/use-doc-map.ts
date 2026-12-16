import { useEffect, useRef, useState } from 'react'
import { useLocalStorage } from '../../hooks/use-local-storage'
import { docHeadings, sameHeadings, type DocHeading } from './utils/doc-headings'
import { blockElement, headingBeingRead, offsetInView } from './utils/doc-map-scroll'
import type { AnyBlockEditor } from './types'

/** Space left above a heading jumped to. */
const JUMP_MARGIN_PX = 24

/** A doc's map: its headings as they are written, the one being read as the view scrolls, jumping to one, and whether
 *  the map is pinned open beside the doc (remembered on this device). Give `scrollRef` to the view the doc scrolls in. */
export function useDocMap(editor: AnyBlockEditor) {
  const scrollRef = useRef<HTMLDivElement>(null)
  const [headings, setHeadings] = useState<DocHeading[]>(() => docHeadings(editor.document))
  const [activeId, setActiveId] = useState<string | null>(null)
  const [isPinned, setPinned] = useLocalStorage('block-editor:doc-map-pinned', false)

  useEffect(() => {
    const read = () => {
      const next = docHeadings(editor.document)
      setHeadings((current) => (sameHeadings(current, next) ? current : next))
    }
    read()
    return editor.onChange(read)
  }, [editor])

  useEffect(() => {
    const view = scrollRef.current
    if (!view) return
    const ids = headings.map((heading) => heading.id)
    let frame = 0
    const track = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => setActiveId(headingBeingRead(view, ids)))
    }
    track()
    view.addEventListener('scroll', track, { passive: true })
    return () => {
      cancelAnimationFrame(frame)
      view.removeEventListener('scroll', track)
    }
  }, [headings])

  const jump = (id: string) => {
    const view = scrollRef.current
    const element = view && blockElement(view, id)
    if (!view || !element) return
    view.scrollTo({ top: offsetInView(view, element) - JUMP_MARGIN_PX, behavior: 'smooth' })
  }

  return { scrollRef, headings, activeId, jump, isPinned, setPinned, isSidebarShown: isPinned && headings.length > 0 }
}

export type DocMapState = ReturnType<typeof useDocMap>
