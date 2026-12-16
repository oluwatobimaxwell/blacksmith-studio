import { AlignCenter, AlignJustify, AlignLeft, AlignRight, type LucideIcon } from 'lucide-react'

export type TextAlignment = 'left' | 'center' | 'right' | 'justify'

/** The alignments the selection bar offers, in order, each with its label and icon. */
export const TEXT_ALIGNMENTS: { value: TextAlignment; label: string; icon: LucideIcon }[] = [
  { value: 'left', label: 'Left', icon: AlignLeft },
  { value: 'center', label: 'Centre', icon: AlignCenter },
  { value: 'right', label: 'Right', icon: AlignRight },
  { value: 'justify', label: 'Justify', icon: AlignJustify },
]
