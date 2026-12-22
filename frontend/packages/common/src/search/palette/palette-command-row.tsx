import { VERB_LABEL, type PaletteCommand } from '../commands'
import { HighlightedText } from '../components'
import { PaletteRowShell } from './palette-row-shell'

interface PaletteCommandRowProps {
  command: PaletteCommand
  term: string
  isActive: boolean
  onHover: () => void
  onSelect: () => void
}

/** A place to go or a thing to start, laid out as a result with its verb at the end. */
export function PaletteCommandRow({ command, term, isActive, onHover, onSelect }: PaletteCommandRowProps) {
  const Icon = command.icon

  return (
    <PaletteRowShell
      isActive={isActive}
      onHover={onHover}
      onSelect={onSelect}
      icon={<Icon size={16} strokeWidth={1.9} aria-hidden />}
      trailing={VERB_LABEL[command.verb]}
    >
      <HighlightedText
        text={command.label}
        terms={term ? [term] : []}
        fontSize="14px"
        color="ink"
        lineHeight="1.4"
        noOfLines={1}
      />
    </PaletteRowShell>
  )
}
