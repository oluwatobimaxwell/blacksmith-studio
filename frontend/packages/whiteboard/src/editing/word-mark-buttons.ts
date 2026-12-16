import { Bold, Code, Italic, Strikethrough, Underline, type LucideIcon } from 'lucide-react'
import type { WordMark } from '../elements/shared/inline-marks'

/** The buttons for marks on the text bar, with the keys that do the same. */
export const WORD_MARK_BUTTONS: readonly { mark: WordMark; icon: LucideIcon; label: string }[] = [
  { mark: 'bold', icon: Bold, label: 'Bold (⌘B)' },
  { mark: 'italic', icon: Italic, label: 'Italic (⌘I)' },
  { mark: 'underline', icon: Underline, label: 'Underline (⌘U)' },
  { mark: 'strike', icon: Strikethrough, label: 'Strikethrough (⌘⇧S)' },
  { mark: 'code', icon: Code, label: 'Code (⌘E)' },
]
