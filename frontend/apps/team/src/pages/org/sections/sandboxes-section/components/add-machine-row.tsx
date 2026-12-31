import { Box } from '@chakra-ui/react'
import { Plus } from 'lucide-react'
import { RecordRow } from '@blacksmith/ui-kit'

/** The list's last row: asking for more sandboxes. */
export function AddMachineRow({ onClick }: { onClick: () => void }) {
  return (
    <RecordRow
      isOnPage
      hideChevron
      onClick={onClick}
      start={
        <Box color="ink.muted" display="inline-flex">
          <Plus size={14} aria-hidden />
        </Box>
      }
      title="Add more"
    />
  )
}
