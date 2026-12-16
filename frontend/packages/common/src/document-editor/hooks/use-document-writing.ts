import { useCallback, useMemo, useRef, useState } from 'react'
import { isEqual } from 'lodash-es'
import type { ChatView } from '../../chat-view'
import type { DocumentWritingTarget } from '../context/document-writing-target'
import type { DocumentValues, DocumentWrite } from '../types'
import { isNewerThanSave } from '../utils/is-newer-than-save'
import type { DocumentSections } from './use-document-sections'

/** How long the page shows where a write is going before it lands, and how long it stays on it after. */
const REVEAL_MS = 350
const HOLD_MS = 1100

interface UseDocumentWritingArgs<V, W extends DocumentWrite> {
  /** Where the document's values are read from and written back to: a form (`formValues`), or a draft. */
  values: DocumentValues<V>
  sections: DocumentSections
  /** When the document was last saved, on the server's clock; null when it never was, and every write is in. */
  savedAt: string | null
  /** The document's values with one write in them. Only the part written changes. */
  apply: (values: V, write: W) => V
  /** The editor this is, as its route names it: only writes for it land. */
  view: ChatView | undefined
}

/**
 * A document as where an assistant writes. Their writes are played one at a time, however many land together: the
 * page goes to the part, marks it as theirs, writes it in, and holds there a moment before the next, so the reader can
 * follow them down the page. Each write changes only its own part, so what the reader is writing elsewhere stays.
 */
export function useDocumentWriting<V, W extends DocumentWrite>({
  values,
  sections,
  savedAt,
  apply,
  view,
}: UseDocumentWritingArgs<V, W>) {
  const applied = useRef(new Set<string>())
  // Read when a write lands rather than held: a caller may hand over a fresh adapter every render.
  const current = useRef(values)
  current.current = values
  const currentView = useRef(view)
  currentView.current = view
  const queue = useRef<W[]>([])
  const isPlaying = useRef(false)
  const [playing, setPlaying] = useState<string | null>(null)
  const [inFlight, setInFlight] = useState<Record<string, string>>({})
  const [hasWritten, setHasWritten] = useState(false)

  const reveal = useCallback(
    (section: string) => {
      if (section === 'heading') sections.scrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' })
      else sections.scrollTo(section)
    },
    [sections.scrollTo, sections.scrollRef],
  )

  const playNext = useCallback(() => {
    const write = queue.current.shift()
    if (!write) {
      isPlaying.current = false
      setPlaying(null)
      return
    }
    isPlaying.current = true
    setPlaying(write.section)
    reveal(write.section)
    window.setTimeout(() => {
      current.current.put(apply(current.current.get(), write))
      setHasWritten(true)
    }, REVEAL_MS)
    window.setTimeout(playNext, HOLD_MS)
  }, [reveal, apply])

  const target = useMemo<DocumentWritingTarget>(
    () => ({
      shouldApply: (callId, write) =>
        !applied.current.has(callId) &&
        !!currentView.current &&
        isEqual(write.view, currentView.current) &&
        (savedAt === null || isNewerThanSave(write.written_at, savedAt)),
      apply: (callId, write) => {
        applied.current.add(callId)
        queue.current.push(write as W)
        if (!isPlaying.current) playNext()
      },
      startWriting: (callId, section) => setInFlight((current) => ({ ...current, [callId]: section })),
      stopWriting: (callId) => setInFlight(({ [callId]: _, ...rest }) => rest),
    }),
    [savedAt, playNext],
  )

  const writingNow = Object.values(inFlight)
  return {
    target,
    /** Where they are writing: the write being played, or the last one still under way. */
    section: playing ?? writingNow[writingNow.length - 1] ?? null,
    hasWritten,
  }
}

export type DocumentWriting = ReturnType<typeof useDocumentWriting>
