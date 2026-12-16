import { useCallback, useEffect, useImperativeHandle, useRef, type RefObject } from 'react'
import type { ComposerMentionApi } from '../types'
import { findMentionAt } from '../utils/find-mention-at'

interface UseComposerMentionsOptions {
  draft: string
  setDraft: (next: string) => void
  textareaRef: RefObject<HTMLTextAreaElement | null>
  onMention?: (query: string | null) => void
  mentionApiRef?: RefObject<ComposerMentionApi | null>
}

/**
 * Caret-anchored mention detection. Watches the textarea's selection
 * for an `@<query>` token at the cursor and pushes the partial query
 * up to the parent so it can render a picker overlay. Exposes
 * `detectMention` for the textarea to call on select/keyup/click and
 * an imperative `insertMention` via `mentionApiRef` for the picker to
 * commit a pick back into the draft.
 */
export function useComposerMentions({
  draft,
  setDraft,
  textareaRef,
  onMention,
  mentionApiRef,
}: UseComposerMentionsOptions) {
  const mentionRangeRef = useRef<{ start: number; end: number } | null>(null)

  const detectMention = useCallback(() => {
    if (!onMention) return
    const el = textareaRef.current
    if (!el) return
    const caret = el.selectionStart ?? 0
    const end = el.selectionEnd ?? caret
    if (caret !== end) {
      mentionRangeRef.current = null
      onMention(null)
      return
    }
    const range = findMentionAt(draft, caret)
    if (!range) {
      if (mentionRangeRef.current !== null) {
        mentionRangeRef.current = null
        onMention(null)
      }
      return
    }
    mentionRangeRef.current = { start: range.start, end: caret }
    onMention(range.query)
  }, [draft, onMention, textareaRef])

  useEffect(() => {
    detectMention()
  }, [detectMention])

  useImperativeHandle(
    mentionApiRef,
    () => ({
      insertMention: (formatted: string) => {
        const range = mentionRangeRef.current
        const el = textareaRef.current
        if (!range || !el) return
        const before = draft.slice(0, range.start)
        const after = draft.slice(range.end)
        const next = `${before}${formatted}${after}`
        const nextCaret = (before + formatted).length
        setDraft(next)
        mentionRangeRef.current = null
        if (onMention) onMention(null)
        requestAnimationFrame(() => {
          el.focus()
          try {
            el.setSelectionRange(nextCaret, nextCaret)
          } catch {
            // ignore — happens when the element was unmounted mid-frame
          }
        })
      },
    }),
    [draft, onMention, mentionApiRef, setDraft, textareaRef],
  )

  return { detectMention }
}
