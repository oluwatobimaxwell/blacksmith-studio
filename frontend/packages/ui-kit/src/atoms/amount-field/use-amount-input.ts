import { useState, type ChangeEvent } from 'react'

const grouped = new Intl.NumberFormat(undefined, { maximumFractionDigits: 20 })

/** The amount as typed while the field has focus, and grouped ("12,000,000") once it is left, so reading it back is
 *  easy and typing into it never moves the caret. Empty is no amount, never 0. */
export function useAmountInput(value: number | null, onChange: (amount: number | null) => void) {
  const [draft, setDraft] = useState<string | null>(null)
  const shown = draft ?? (value == null || Number.isNaN(value) ? '' : grouped.format(value))
  return {
    value: shown,
    onFocus: () => setDraft(value == null || Number.isNaN(value) ? '' : String(value)),
    onBlur: () => setDraft(null),
    onChange: (event: ChangeEvent<HTMLInputElement>) => {
      const typed = event.target.value.replace(/[^\d.]/g, '')
      setDraft(typed)
      onChange(typed === '' || typed === '.' ? null : Number(typed))
    },
  }
}
