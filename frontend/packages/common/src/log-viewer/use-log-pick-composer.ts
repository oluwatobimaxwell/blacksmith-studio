import { useState, type KeyboardEvent } from 'react'
import type { LogSelection } from './use-log-selection'

/** The box under picked log lines: what is asked of them, sent with them now or added to the chat's next message;
 *  Escape lets them go. */
export function useLogPickComposer(selection: LogSelection) {
  const [note, setNote] = useState('')
  return {
    note,
    setNote,
    send: (text: string) => selection.send(text),
    attach: () => selection.attach(note),
    onKeyDown: (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      event.preventDefault()
      selection.close()
    },
  }
}
