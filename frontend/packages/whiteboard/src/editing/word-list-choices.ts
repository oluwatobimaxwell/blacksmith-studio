import { List, ListOrdered, Pilcrow, type LucideIcon } from 'lucide-react'
import type { WordLine } from '../elements/shared/word-lines'

/** The kinds of line the text bar's list menu offers. */
export const WORD_LIST_CHOICES: readonly { list: WordLine['list']; label: string; icon: LucideIcon }[] = [
  { list: undefined, label: 'Text', icon: Pilcrow },
  { list: 'bullet', label: 'Bulleted list', icon: List },
  { list: 'ordered', label: 'Numbered list', icon: ListOrdered },
]
