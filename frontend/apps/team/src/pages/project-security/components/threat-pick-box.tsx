import { Box } from '@chakra-ui/react'
import { Checkbox } from '@blacksmith/ui-kit'
import type { FixSelection } from '../hooks'
import { type FixGroup } from '@/features/security'

/** The box that picks a fix, at the end of its row while fixes are picked: its own click only, as the row around it
 *  opens the fix. */
export function ThreatPickBox({ group, selection }: { group: FixGroup; selection: FixSelection }) {
  return (
    <Box
      onClick={(event) => {
        event.preventDefault()
        event.stopPropagation()
        selection.toggle(group)
      }}
    >
      <Checkbox aria-label={`Select ${group.title}`} isChecked={selection.isPicked(group)} isReadOnly />
    </Box>
  )
}
