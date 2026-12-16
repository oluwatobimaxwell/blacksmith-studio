import { useState, type FormEvent } from 'react'

/** The welcome page's code box. */
export function useCodeForm(onSubmit: (code: string) => void) {
  const [draft, setDraft] = useState('')
  const submit = (event: FormEvent) => {
    event.preventDefault()
    onSubmit(draft)
  }
  return { draft, setDraft, submit, canSubmit: draft.trim().length > 0 }
}
