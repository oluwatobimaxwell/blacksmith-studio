import { CircleCheck } from 'lucide-react'
import { VStack } from '@chakra-ui/react'
import { Button, Dialog, Flex, Spinner, Text, TextField } from '@blacksmith/ui-kit'
import { CopyableCode } from '../../copyable-code'
import type { LinkMachineFlow } from '../hooks/use-link-machine-flow'
import { linkDialogCopy } from '../utils/link-dialog-copy'

/** Linking a machine, or adding a server to an infrastructure: its name, then the one command to run on it, and its
 *  connecting, seen as it happens. */
export function LinkMachineDialog({ link }: { link: LinkMachineFlow }) {
  const isOnline = link.machine?.state === 'online'
  const copy = linkDialogCopy(link)
  return (
    <Dialog
      isOpen={link.isOpen}
      onClose={link.close}
      size="lg"
      title={copy.title}
      description={copy.description}
      footer={
        link.command ? (
          <Button size="sm" variant={isOnline ? 'primary' : 'secondary'} onClick={link.close}>
            {isOnline ? 'Done' : 'Close'}
          </Button>
        ) : (
          <Flex gap="sm">
            <Button size="sm" variant="subtle" onClick={link.close}>
              Cancel
            </Button>
            <Button
              size="sm"
              variant="primary"
              onClick={link.create}
              isDisabled={!link.canCreate}
              isLoading={link.isCreating}
            >
              Get the command
            </Button>
          </Flex>
        )
      }
    >
      {link.command ? (
        <VStack align="stretch" spacing="md">
          <CopyableCode code={link.command} label="Copy the command" />
          <Flex align="center" gap="sm" color={isOnline ? 'success' : 'ink.muted'}>
            {isOnline ? <CircleCheck size={16} aria-hidden /> : <Spinner size="sm" />}
            <Text fontSize="13px" color="inherit">
              {isOnline
                ? 'Connected. Open it in the list to see whether previews can run on it.'
                : 'Waiting for it to connect…'}
            </Text>
          </Flex>
          <Text fontSize="12px" color="ink.faint">
            The command works once, for 24 hours. Close this any time: the machine shows in the list when it connects.
          </Text>
        </VStack>
      ) : (
        <TextField
          label="Name"
          placeholder="Staging server"
          value={link.name}
          onChange={(event) => link.setName(event.target.value)}
          onKeyDown={(event) => event.key === 'Enter' && link.canCreate && link.create()}
          autoFocus
        />
      )}
    </Dialog>
  )
}
