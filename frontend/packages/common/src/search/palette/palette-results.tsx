import { Box } from '@chakra-ui/react'
import { PaletteCommandRow } from './palette-command-row'
import { PaletteGroupHeader } from './palette-group-header'
import { PaletteRow } from './palette-row'
import type { PaletteController } from '../hooks'

interface PaletteResultsProps {
  controller: PaletteController
}

/** Commands first, then each group of hits. `offset` walks the same flat index the arrow keys use. */
export function PaletteResults({ controller }: PaletteResultsProps) {
  const { commands, commandTerm, isCommanding, groups } = controller
  let offset = -1

  return (
    <Box role="listbox" aria-label="Search results" px="sm" pb="sm">
      {commands.length > 0 && (
        <Box>
          {isCommanding && <PaletteGroupHeader label="Commands" />}
          {commands.map((command) => {
            offset += 1
            const index = offset
            return (
              <PaletteCommandRow
                key={command.id}
                command={command}
                term={commandTerm}
                isActive={index === controller.activeIndex}
                onHover={() => controller.setActiveIndex(index)}
                onSelect={() => controller.openCommand(command)}
              />
            )
          })}
        </Box>
      )}

      {groups.map((group) => (
        <Box key={group.family}>
          <PaletteGroupHeader label={group.label} />
          {group.hits.map((hit) => {
            offset += 1
            const index = offset
            return (
              <PaletteRow
                key={`${hit.kind}-${hit.id}`}
                hit={hit}
                isActive={index === controller.activeIndex}
                onHover={() => controller.setActiveIndex(index)}
                onSelect={(inNewTab) => controller.openRow(hit, inNewTab)}
              />
            )
          })}
        </Box>
      ))}
    </Box>
  )
}
