import { useMemo, useRef, useState, type ChangeEvent, type KeyboardEvent, type RefObject } from 'react'
import type { Agent } from '@blacksmith/api'
import { useAgents } from '../../agents/use-agents'
import type { CommentInputVM } from './use-comment-input'

const MENTION_RE = /(?:^|\s)@([A-Za-z0-9_-]{0,32})$/
const MAX_TEXTAREA_HEIGHT = 240

interface MentionState {
  start: number
  query: string
}

export interface CommentComposerVM {
  textareaRef: RefObject<HTMLTextAreaElement | null>
  draft: string
  mention: MentionState | null
  agents: Agent[]

  isSending: boolean
  isDisabled: boolean
  canSubmit: boolean

  focus: () => void
  onChange: (event: ChangeEvent<HTMLTextAreaElement>) => void
  onSelect: () => void
  onKeyDown: (event: KeyboardEvent<HTMLTextAreaElement>) => void
  onSubmit: () => Promise<void>
  triggerMentionAtCursor: () => void
  insertMention: (slug: string) => void
  dismissMention: () => void
}

interface UseCommentComposerArgs {
  input: CommentInputVM
  isDisabled?: boolean
  onCancel?: () => void
}

export function useCommentComposer({ input, isDisabled = false, onCancel }: UseCommentComposerArgs): CommentComposerVM {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null)
  const [draft, setDraft] = useState('')
  const [mention, setMention] = useState<MentionState | null>(null)
  const agentsQuery = useAgents(undefined)
  const agents = agentsQuery.data ?? []

  const canSubmit = draft.trim().length > 0 && !input.isSending && !isDisabled

  const focus = () => textareaRef.current?.focus()

  const onSubmit = async () => {
    if (!canSubmit) return
    const body = draft.trim()
    await input.onSend({ text: body, attachments: [] })
    setDraft('')
    setMention(null)
    focus()
  }

  const updateMentionFromCursor = (value: string, caret: number) => {
    const sub = value.slice(0, caret)
    const match = sub.match(MENTION_RE)
    if (!match) {
      setMention(null)
      return
    }
    const query = match[1] ?? ''
    setMention({ start: caret - query.length - 1, query })
  }

  const onChange = (event: ChangeEvent<HTMLTextAreaElement>) => {
    const next = event.target.value
    setDraft(next)
    const caret = event.target.selectionStart ?? next.length
    updateMentionFromCursor(next, caret)
    autoGrow(event.target)
  }

  const onSelect = () => {
    const el = textareaRef.current
    if (!el) return
    updateMentionFromCursor(el.value, el.selectionStart ?? el.value.length)
  }

  const insertMention = (slug: string) => {
    if (!mention) return
    const el = textareaRef.current
    const caret = el?.selectionStart ?? draft.length
    const before = draft.slice(0, mention.start)
    const after = draft.slice(caret)
    const insertion = `@${slug} `
    const next = `${before}${insertion}${after}`
    setDraft(next)
    setMention(null)
    requestAnimationFrame(() => {
      if (!el) return
      const newCaret = before.length + insertion.length
      el.focus()
      el.setSelectionRange(newCaret, newCaret)
      autoGrow(el)
    })
  }

  const dismissMention = () => setMention(null)

  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (mention) return
    if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) {
      event.preventDefault()
      onSubmit()
      return
    }
    if (event.key === 'Escape' && onCancel) {
      event.preventDefault()
      onCancel()
    }
  }

  const triggerMentionAtCursor = () => {
    const el = textareaRef.current
    if (!el) return
    const caret = el.selectionStart ?? draft.length
    const before = draft.slice(0, caret)
    const after = draft.slice(caret)
    const prefix = before.length === 0 || /\s$/.test(before) ? '@' : ' @'
    const next = `${before}${prefix}${after}`
    setDraft(next)
    requestAnimationFrame(() => {
      const newCaret = before.length + prefix.length
      el.focus()
      el.setSelectionRange(newCaret, newCaret)
      updateMentionFromCursor(next, newCaret)
      autoGrow(el)
    })
  }

  return useMemo(
    () => ({
      textareaRef,
      draft,
      mention,
      agents,
      isSending: input.isSending,
      isDisabled,
      canSubmit,
      focus,
      onChange,
      onSelect,
      onKeyDown,
      onSubmit,
      triggerMentionAtCursor,
      insertMention,
      dismissMention,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [draft, mention, input.isSending, isDisabled, agents],
  )
}

function autoGrow(el: HTMLTextAreaElement) {
  el.style.height = 'auto'
  el.style.height = `${Math.min(el.scrollHeight, MAX_TEXTAREA_HEIGHT)}px`
}
