import type { ReactNode } from 'react'
import { Flex } from '@chakra-ui/react'
import { Alert, ConfirmModal, SelectField, Skeleton, Text } from '@blacksmith/ui-kit'
import type { SprintTarget } from '@/shared/utils/sprint-targets'
import { useSprintPicker, type UseSprintPickerArgs } from './use-sprint-picker'

export interface SprintPickerModalProps extends Omit<UseSprintPickerArgs, 'isOpen' | 'defaultTo'> {
  isOpen: boolean
  onClose: () => void
  /** With the sprint picked. */
  onPick: (target: SprintTarget) => void
  title: string
  confirmLabel: string
  /** Under the choice, such as what happens to the ticket. */
  helper?: ReactNode
  defaultTo?: UseSprintPickerArgs['defaultTo']
  isPicking?: boolean
  error?: string | null
}

/** Where a ticket goes: the backlog, the sprint running, or one still to come. One choice and a confirm, for anything
 *  that puts a ticket in a sprint. */
export function SprintPickerModal({
  isOpen,
  onClose,
  onPick,
  title,
  confirmLabel,
  helper,
  excludeSprintId,
  defaultTo = 'first',
  isPicking = false,
  error,
}: SprintPickerModalProps) {
  const picker = useSprintPicker({ isOpen, excludeSprintId, defaultTo })
  const close = () => {
    picker.reset()
    onClose()
  }

  return (
    <ConfirmModal
      isOpen={isOpen}
      onClose={close}
      onConfirm={() => picker.target && onPick(picker.target)}
      title={title}
      confirmLabel={confirmLabel}
      isLoading={isPicking}
      isConfirmDisabled={!picker.target}
      description={
        <Flex direction="column" gap="md">
          {picker.isLoading ? (
            <Skeleton h="40px" borderRadius="md" />
          ) : picker.targets.length ? (
            <SelectField
              label="Sprint"
              helper={helper}
              value={picker.target?.id ?? ''}
              onChange={(event) => picker.pick(event.target.value)}
            >
              {picker.targets.map((target) => (
                <option key={target.id} value={target.id}>
                  {target.label}
                </option>
              ))}
            </SelectField>
          ) : (
            <Text variant="muted">No sprint is running or planned, and there is no backlog yet.</Text>
          )}
          {error && <Alert intent="danger">{error}</Alert>}
        </Flex>
      }
    />
  )
}
