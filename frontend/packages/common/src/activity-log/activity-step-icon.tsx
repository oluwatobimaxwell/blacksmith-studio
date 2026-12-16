import { Center } from '@chakra-ui/react'
import { Spinner } from '@blacksmith/ui-kit'
import { Box as BoxIcon, FileText, PenLine, Plug, Search, SquareTerminal, Wrench } from 'lucide-react'
import type { StepKind } from './step-kind'

const ICONS = {
  read: FileText,
  search: Search,
  command: SquareTerminal,
  change: PenLine,
  setup: BoxIcon,
  connector: Plug,
  tool: Wrench,
} satisfies Record<StepKind, unknown>

interface Props {
  kind: StepKind
  /** The step still happening: a spinner in place of its icon. */
  isActive: boolean
}

/**
 * A step's marker on the timeline. Finished changes are filled, because
 * they are what the work leaves behind. The step still happening is
 * never filled: its spinner has to show on it, whatever kind it is.
 */
export function ActivityStepIcon({ kind, isActive }: Props) {
  const Icon = ICONS[kind]
  const isFilled = kind === 'change' && !isActive

  return (
    <Center
      boxSize="22px"
      flexShrink={0}
      borderRadius="full"
      borderWidth="1px"
      borderColor={isFilled || isActive ? 'accent' : 'border.subtle'}
      bg={isFilled ? 'accent' : 'surface.paper'}
      color={isFilled ? 'surface.paper' : 'ink.muted'}
    >
      {isActive ? <Spinner size="xs" thickness="1.5px" color="ink" /> : <Icon size={11} strokeWidth={2} />}
    </Center>
  )
}
