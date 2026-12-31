import { Box } from '@chakra-ui/react'
import { Monitor } from 'lucide-react'
import { RecordRow } from '@blacksmith/ui-kit'

/** A machine the workspace may use that nothing runs in, as a quiet row. */
export function OpenMachineRow() {
  return (
    <RecordRow
      isOnPage
      isDimmed
      start={
        <Box color="ink.faint" display="inline-flex">
          <Monitor size={14} aria-hidden />
        </Box>
      }
      title="Free"
    />
  )
}
