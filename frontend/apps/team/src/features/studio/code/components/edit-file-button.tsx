import { Pencil } from 'lucide-react'
import { Button, Tooltip } from '@blacksmith/ui-kit'

interface Props {
  /** Why it cannot be edited now; '' when it can. */
  needsMachine: string
  onStart: () => void
}

/** Opens the file in the editor, or says why it cannot while no machine is running. Quiet, beside copy and close. */
export function EditFileButton({ needsMachine, onStart }: Props) {
  return (
    <Tooltip label={needsMachine} isDisabled={!needsMachine} placement="bottom">
      <Button
        variant="ghost"
        size="xs"
        leftIcon={<Pencil size={12} aria-hidden />}
        isDisabled={Boolean(needsMachine)}
        onClick={onStart}
      >
        Edit
      </Button>
    </Tooltip>
  )
}
