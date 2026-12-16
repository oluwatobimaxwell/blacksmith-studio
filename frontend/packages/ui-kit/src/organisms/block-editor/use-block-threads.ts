import { useEffect, useRef, useState, type RefObject } from 'react'
import { CommentHighlight, clearHighlight, paintHighlight } from './utils/comment-highlight'
import { blockElement, offsetInView } from './utils/doc-map-scroll'
import { rangeAtPoint } from './utils/range-at-point'
import { sameTops } from './utils/same-tops'
import { showSuggestionMarks, suggestionMarksPlugin, type SuggestionMark } from './utils/suggestion-marks'
import { textRangeIn } from './utils/text-range'
import type { AnyBlockEditor } from './types'

/** Text a thread is about, in one block; `suggestion` is a pending change in it: the words it takes out, and those it
 *  puts in. */
export interface BlockAnchor {
  key: string
  blockId: string
  quote: string
  suggestion?: { removal: string; insertion: string }
}

/** Where each thread's text sits down the scrolling view (`scrollRef`), painted as commented on: the chosen thread's
 *  more strongly, and a pending suggestion shown in it: the words it removes struck through, those it puts in after. Followed, once a frame, as the doc
 *  changes and the view resizes; choosing a thread only repaints. A thread whose text is gone gets no place, and shows only in the Comments panel. Clicking a thread's text
 *  picks it (`onPick`), and clicking other text lets it go. */
export function useBlockThreads(
  editor: AnyBlockEditor,
  scrollRef: RefObject<HTMLElement | null>,
  anchors: BlockAnchor[],
  activeKey: string | null,
  onPick: (key: string | null) => void,
) {
  const [tops, setTops] = useState<Map<string, number>>(new Map())
  const ranges = useRef(new Map<string, Range>())
  const [placed, setPlaced] = useState(0)
  const pick = useRef(onPick)
  pick.current = onPick

  useEffect(() => {
    editor._tiptapEditor.registerPlugin(suggestionMarksPlugin)
    return () => void editor._tiptapEditor.unregisterPlugin(suggestionMarksPlugin.spec.key!)
  }, [editor])

  useEffect(() => {
    let frame = 0
    const place = () => {
      const view = scrollRef.current
      if (!view) return
      // Suggestions first: drawing them re-renders the text, which would leave ranges measured before it behind.
      const marks: SuggestionMark[] = []
      for (const { key, blockId, quote, suggestion } of anchors) {
        const block = suggestion && blockElement(view, blockId)
        const removal = block && textRangeIn(block, suggestion.removal, quote)
        if (suggestion && removal) marks.push({ key, removal, insertion: suggestion.insertion })
      }
      showSuggestionMarks(editor, marks)
      const viewTop = view.getBoundingClientRect().top
      const next = new Map<string, number>()
      ranges.current = new Map()
      for (const anchor of anchors) {
        const block = blockElement(view, anchor.blockId)
        const range = block && textRangeIn(block, anchor.quote)
        if (!range) continue
        next.set(anchor.key, offsetInView(view, range, viewTop))
        ranges.current.set(anchor.key, range)
      }
      setTops((current) => (sameTops(current, next) ? current : next))
      setPlaced((count) => count + 1)
    }
    const placeSoon = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(place)
    }
    place()
    const stop = editor.onChange(placeSoon)
    window.addEventListener('resize', placeSoon)
    return () => {
      cancelAnimationFrame(frame)
      stop()
      window.removeEventListener('resize', placeSoon)
    }
  }, [editor, scrollRef, anchors])

  useEffect(() => {
    const active = activeKey ? ranges.current.get(activeKey) : undefined
    paintHighlight(
      CommentHighlight.thread,
      [...ranges.current].filter(([key]) => key !== activeKey).map(([, range]) => range),
    )
    paintHighlight(CommentHighlight.activeThread, active ? [active] : [])
  }, [activeKey, placed])

  useEffect(() => {
    const view = scrollRef.current
    if (!view) return
    const onClick = (event: MouseEvent) => {
      const inText = event.target instanceof Element && event.target.closest('[contenteditable="true"]')
      if (!inText || !window.getSelection()?.isCollapsed) return
      pick.current(rangeAtPoint(ranges.current, event.clientX, event.clientY))
    }
    view.addEventListener('click', onClick)
    return () => view.removeEventListener('click', onClick)
  }, [scrollRef])

  useEffect(
    () => () => {
      clearHighlight(CommentHighlight.thread)
      clearHighlight(CommentHighlight.activeThread)
    },
    [],
  )

  return tops
}
