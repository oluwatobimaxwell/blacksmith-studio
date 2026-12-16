import type { ReactNode } from 'react'

/** One choice in a `SelectField`, for a list richer than `<option>`s. */
export interface SelectFieldOption {
  value: string
  label: string
  /** Before the label, such as a flag. */
  leading?: ReactNode
  /** More words the search matches, such as a code. */
  keywords?: string
  /** A plain line under the label: what it means, or why a disabled one can't be picked. */
  description?: string
  /** Shown but not pickable; its `description` says why. */
  isDisabled?: boolean
}
