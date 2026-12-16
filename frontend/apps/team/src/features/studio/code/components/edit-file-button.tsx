import { Pencil } from 'lucide-react'
import { Button, Tooltip } from '@blacksmith/ui-kit'
import type { FileEditing } from '../hooks/use-file-editing'

/** Opens the file in the editor, or says why it cannot while no machine is running. Quiet, beside copy and close. */
export function EditFileButton({ editing }: { editing: FileEditing }) {
  return (
    <Tooltip label={editing.needsMachine} isDisabled={!editing.needsMachine} placement="bottom">
      <Button
        variant="ghost"
        size="xs"
        leftIcon={<Pencil size={12} aria-hidden />}
        isDisabled={Boolean(editing.needsMachine)}
        onClick={() => editing.start()}
      >
        Edit
      </Button>
    </Tooltip>
  )
}
