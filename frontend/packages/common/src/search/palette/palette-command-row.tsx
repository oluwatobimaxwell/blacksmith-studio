import { Flex } from '@chakra-ui/react'
import { Text } from '@blacksmith/ui-kit'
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

/**
 * A place you can go, or a thing you can start.
 *
 * Reads as a result row with the verb where the kind would be, so
 * "Go to · Sprints" and "Sprint · Sprint 4" sit in one list without
 * either having to announce itself as a different sort of thing.
 */
export function PaletteCommandRow({ command, term, isActive, onHover, onSelect }: PaletteCommandRowProps) {
  const Icon = command.icon

  return (
    <PaletteRowShell
      isActive={isActive}
      onHover={onHover}
      onSelect={onSelect}
      icon={
        <Flex
          align="center"
          justify="center"
          boxSize="22px"
          borderRadius="sm"
          bg={isActive ? 'surface.canvas' : 'surface.subtle'}
          color={isActive ? 'accent' : 'ink.muted'}
          transition="color 0.1s ease"
        >
          <Icon size={13} strokeWidth={1.9} aria-hidden />
        </Flex>
      }
    >
      <HighlightedText
        text={command.label}
        terms={term ? [term] : []}
        fontSize="13.5px"
        fontWeight={500}
        color="ink"
        letterSpacing="snug"
        lineHeight="1.4"
        noOfLines={1}
      />
      <Text as="span" fontSize="11.5px" fontWeight={500} color="ink.muted">
        {VERB_LABEL[command.verb]}
      </Text>
    </PaletteRowShell>
  )
}
