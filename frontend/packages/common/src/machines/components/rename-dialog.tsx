import type { ReactNode } from 'react'
import { VStack } from '@chakra-ui/react'
import { Button, Dialog, Flex, TextField } from '@blacksmith/ui-kit'

/** What a rename dialog works with: a machine's edits or an infrastructure's rename both carry it. */
export interface Renaming {
  renaming: { name: string } | null
  setName: (name: string) => void
  cancelRename: () => void
  saveRename: () => void
  isRenaming: boolean
}

interface Props {
  rename: Renaming
  title: string
  confirmLabel?: string
  /** Under the name, for what else is asked with it. */
  children?: ReactNode
}

/** A name for something, typed and saved: a new one for what exists, or the first for what is being made. */
export function RenameDialog({ rename, title, confirmLabel = 'Save', children }: Props) {
  const renaming = rename.renaming
  return (
    <Dialog
      isOpen={renaming !== null}
      onClose={rename.cancelRename}
      title={title}
      footer={
        <Flex gap="sm">
          <Button size="sm" variant="subtle" onClick={rename.cancelRename}>
            Cancel
          </Button>
          <Button
            size="sm"
            variant="primary"
            onClick={rename.saveRename}
            isDisabled={!renaming?.name.trim()}
            isLoading={rename.isRenaming}
          >
            {confirmLabel}
          </Button>
        </Flex>
      }
    >
      <VStack align="stretch" spacing="md">
        <TextField
          label="Name"
          value={renaming?.name ?? ''}
          onChange={(event) => rename.setName(event.target.value)}
          onKeyDown={(event) => event.key === 'Enter' && rename.saveRename()}
          autoFocus
        />
        {children}
      </VStack>
    </Dialog>
  )
}
