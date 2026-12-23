import { VStack } from '@chakra-ui/react'
import { Alert, ConfirmModal, Skeleton, Text } from '@blacksmith/ui-kit'
import type { DeliverySwitchDialog } from '../hooks'

/** The switch's preview, every change it makes, before it is made. */
export function DeliverySwitchModal({ dialog }: { dialog: DeliverySwitchDialog }) {
  return (
    <ConfirmModal
      isOpen={dialog.isOpen}
      onClose={dialog.close}
      onConfirm={dialog.confirm}
      isLoading={dialog.isSwitching}
      isConfirmDisabled={!dialog.canConfirm}
      title={dialog.words.switchTitle}
      confirmLabel={dialog.words.action}
      description={
        <VStack align="stretch" spacing="sm">
          {dialog.isReading && <Skeleton height="64px" />}
          {dialog.refusal && <Alert intent="warning" title={dialog.refusal} />}
          {!dialog.refusal &&
            dialog.lines.map((line) => (
              <Text key={line} variant="body">
                {line}
              </Text>
            ))}
          {!dialog.isReading && !dialog.refusal && dialog.lines.length === 0 && (
            <Text variant="body">No open tickets or sprints change.</Text>
          )}
        </VStack>
      }
    />
  )
}
