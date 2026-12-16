import { Text } from '@blacksmith/ui-kit'
import type { MoveLine } from '../utils/move-line'

/** How a move between servers stands, quiet while under way and in danger when it failed. */
export function MoveLineText({ line, px }: { line: MoveLine | null; px?: string }) {
  if (!line) return null
  return (
    <Text fontSize="12.5px" color={line.isError ? 'danger' : 'ink.faint'} px={px}>
      {line.text}
    </Text>
  )
}
