import { Box } from '@chakra-ui/react'
import { Button } from '@blacksmith/ui-kit'
import type { PaletteController } from '../hooks'
import { PaletteGroupHeader } from './palette-group-header'
import { PaletteRow } from './palette-row'

interface PaletteLaunchpadProps {
  controller: PaletteController
}

/**
 * What the palette is before anything is typed: one thing, not four.
 *
 * Recents render through the same row and the same cursor as results,
 * so ⌘K → ↓ → ↵ reopens the last thing you were in without the
 * palette ever having run a search. That is the whole job of an empty
 * launcher, and anything sharing the space competes with it.
 */
export function PaletteLaunchpad({ controller }: PaletteLaunchpadProps) {
  const { recents } = controller

  // Nothing opened yet is not an empty state to dress — the tips
  // card under the panel is already saying what to do, and a second
  // message here would be the same advice twice.
  if (!controller.rows.length) return null

  return (
    <Box pb="sm">
      <PaletteGroupHeader
        label="Recent"
        action={
          <Button
            variant="subtle"
            size="sm"
            color="ink.faint"
            fontSize="11px"
            _hover={{ color: 'ink', bg: 'transparent' }}
            onClick={recents.clear}
          >
            Clear
          </Button>
        }
      />
      <Box px="sm" role="listbox" aria-label="Recently opened">
        {controller.rows.map((hit, index) => (
          <PaletteRow
            key={hit.id}
            hit={hit}
            isActive={index === controller.activeIndex}
            onHover={() => controller.setActiveIndex(index)}
            onSelect={(inNewTab) => controller.openRow(hit, inNewTab)}
          />
        ))}
      </Box>
    </Box>
  )
}
