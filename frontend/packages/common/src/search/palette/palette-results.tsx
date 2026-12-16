import { Box } from '@chakra-ui/react'
import type { HitGroup } from '../utils'
import { PaletteCommandRow } from './palette-command-row'
import { PaletteGroupHeader } from './palette-group-header'
import { PaletteRow } from './palette-row'
import type { PaletteController } from '../hooks'

interface PaletteResultsProps {
  controller: PaletteController
  groups: HitGroup[]
}

/**
 * Groups are drawn; the cursor is flat. `offset` walks the same index
 * the keyboard hook uses, so a row's highlight and the arrow keys can
 * never disagree about which row is current.
 *
 * Commands lead, in the same order the controller stacked them, and
 * only take a heading when the reader asked for them by verb — one
 * "Sprints" above four sprints explains itself.
 */
export function PaletteResults({ controller, groups }: PaletteResultsProps) {
  const { commands, commandTerm, isCommanding } = controller
  let offset = -1

  return (
    <Box role="listbox" aria-label="Search results" pb="sm">
      {commands.length > 0 && (
        <Box>
          {isCommanding && <PaletteGroupHeader label="Commands" />}
          <Box px="sm">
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
        </Box>
      )}

      {groups.map((group) => (
        <Box key={group.family}>
          <PaletteGroupHeader label={group.label} shown={group.hits.length} total={group.total} />
          <Box px="sm">
            {group.hits.map((hit) => {
              offset += 1
              const index = offset
              return (
                <PaletteRow
                  key={hit.id}
                  hit={hit}
                  isActive={index === controller.activeIndex}
                  onHover={() => controller.setActiveIndex(index)}
                  onSelect={(inNewTab) => controller.openRow(hit, inNewTab)}
                />
              )
            })}
          </Box>
        </Box>
      ))}
    </Box>
  )
}
