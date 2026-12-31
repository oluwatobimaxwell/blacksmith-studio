import { Box } from '@chakra-ui/react'
import { Lock } from 'lucide-react'
import { RecordRow } from '@blacksmith/ui-kit'

/** A machine the workspace may have that this server will not run, as a greyed row; the list says why once. */
export function HeldMachineRow() {
  return (
    <RecordRow
      isOnPage
      isDimmed
      start={
        <Box color="ink.faint" display="inline-flex">
          <Lock size={14} aria-hidden />
        </Box>
      }
      title={
        <Box as="span" color="ink.faint">
          Not on this server
        </Box>
      }
    />
  )
}
