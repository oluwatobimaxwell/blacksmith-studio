import { useRef, useState, type ChangeEvent, type KeyboardEvent, type SyntheticEvent } from 'react'
import { mentionAt } from './mention-at'
import { mentionClosing } from './mention-closing'
import { mentionMatches } from './mention-matches'
import type { MentionItem, MentionTrigger } from './mention-types'

type Control = HTMLInputElement | HTMLTextAreaElement

/** Where an item picked goes: the text it replaces, and the character that closes it when the rest goes too. */
interface Picking {
  start: number
  end: number
  closesWith?: string
}

interface Options {
  value: string
  onChange: (next: string) => void
  items: readonly MentionItem[]
  triggers: readonly MentionTrigger[]
  /** The text an item picked writes in. */
  onInsert: (item: MentionItem) => string
}

/** A field's list of things to insert: opened by a trigger typed before the caret, or asked for; searched; picked with
 *  the arrows and Enter or Tab, or a click; and closed with Escape, back where the typing was. A trigger closed with
 *  Escape does not open it again until another is typed. */
export function useMentionField({ value, onChange, items, triggers, onInsert }: Options) {
  const control = useRef<Control | null>(null)
  const dismissed = useRef(-1)
  const [picking, setPicking] = useState<Picking | null>(null)
  const [search, setSearch] = useState('')
  const [active, setActive] = useState(0)
  const matches = picking ? mentionMatches(items, search) : []
  const shown = Math.min(active, Math.max(matches.length - 1, 0))

  const open = (next: Picking, searched: string) => {
    setPicking(next)
    setSearch(searched)
    setActive(0)
  }
  const back = (caret: number) =>
    requestAnimationFrame(() => {
      control.current?.focus()
      control.current?.setSelectionRange(caret, caret)
    })
  const close = () => {
    if (!picking) return
    dismissed.current = picking.start
    setPicking(null)
    back(picking.end)
  }
  const pick = (item: MentionItem) => {
    if (!picking) return
    const rest = value.slice(picking.end)
    const closing = mentionClosing(rest, picking.closesWith)
    const written = onInsert(item)
    onChange(value.slice(0, picking.start) + written + rest.slice(closing))
    setPicking(null)
    back(picking.start + written.length)
  }

  return {
    isOpen: !!picking,
    search,
    matches,
    active: shown,
    pick,
    close,
    /** Opens the list at the caret, for something not begun by typing. */
    ask: () => {
      const caret = control.current?.selectionStart ?? value.length
      open({ start: caret, end: caret }, '')
    },
    controlProps: {
      value,
      onChange: (event: ChangeEvent<Control>) => onChange(event.target.value),
      onSelect: (event: SyntheticEvent<Control>) => {
        control.current = event.currentTarget
        const caret = event.currentTarget.selectionStart
        const begun = mentionAt(event.currentTarget.value, caret, triggers)
        if (!begun) dismissed.current = -1
        else if (!picking && begun.start !== dismissed.current) {
          open(
            { start: begun.start, end: caret ?? begun.start, closesWith: begun.trigger.closesWith },
            begun.trigger.searchFrom?.(begun.typed) ?? begun.typed,
          )
        }
      },
    },
    searchProps: {
      value: search,
      onChange: (event: ChangeEvent<HTMLInputElement>) => {
        setSearch(event.target.value)
        setActive(0)
      },
      onKeyDown: (event: KeyboardEvent<HTMLInputElement>) => {
        if (event.key === 'Escape') {
          event.preventDefault()
          event.stopPropagation()
          close()
        } else if (matches.length && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
          event.preventDefault()
          setActive((shown + (event.key === 'ArrowDown' ? 1 : matches.length - 1)) % matches.length)
        } else if (matches.length && (event.key === 'Enter' || event.key === 'Tab')) {
          event.preventDefault()
          pick(matches[shown]!)
        }
      },
    },
  }
}

export type MentionFieldModel = ReturnType<typeof useMentionField>
