import type { ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'
import { Flex, HStack, VStack } from '@chakra-ui/react'
import { Button } from '../../atoms/button'
import { Text } from '../../atoms/text'
import { Dialog } from '../dialog'
import { RadioRow, radioStep } from '../radio-row'
import { RecordFrame } from '../record-list'

export interface PortEditorOption<T extends string> {
  value: T
  title: string
  description: string
  icon: LucideIcon
}

export interface PortEditorProps<T extends string> {
  /** Above the line, as a field's label, and under it what it is for. */
  label?: ReactNode
  helper?: ReactNode
  /** Its ports in one line, shown until edited: `Automatic: given at deploy → 5173`. */
  summary: string
  /** The dialog's title and what it says under it. */
  title: ReactNode
  description?: ReactNode
  /** Where the ports can come from, one picked. */
  options: readonly PortEditorOption<T>[]
  value: T
  onChange: (value: T) => void
  /** What the picked option shows, opened under it: its ports, or the rows to set them. */
  children?: ReactNode
  /** Under the choices, such as how a variable names the port. */
  footer?: ReactNode
  isOpen: boolean
  onOpen: () => void
  onCancel: () => void
  onDone: () => void
}

/** Ports in one line, as a field with an optional label and helper, edited in a dialog: where they come from, picked from a list, with the picked one's ports
 *  opened under it. */
export function PortEditor<T extends string>({
  label,
  helper,
  summary,
  title,
  description,
  options,
  value,
  onChange,
  children,
  footer,
  isOpen,
  onOpen,
  onCancel,
  onDone,
}: PortEditorProps<T>) {
  const values = options.map((option) => option.value)
  return (
    <VStack align="stretch" spacing="xs">
      {label && (
        <Text fontSize="13px" fontWeight={500} color="ink">
          {label}
        </Text>
      )}
      <HStack spacing="md" borderWidth="1px" borderColor="border.subtle" borderRadius="md" pl="md" pr="xs" py="xs">
        <Text variant="mono" fontSize="12.5px" color="ink" flex={1} minW={0} isTruncated title={summary}>
          {summary}
        </Text>
        <Button size="xs" variant="subtle" onClick={onOpen}>
          Edit
        </Button>
      </HStack>
      {helper && (
        <Text fontSize="12.5px" color="ink.muted">
          {helper}
        </Text>
      )}
      <Dialog
        isOpen={isOpen}
        onClose={onCancel}
        title={title}
        description={description}
        size="lg"
        footer={
          <Flex gap="sm" justify="flex-end">
            <Button size="sm" variant="subtle" onClick={onCancel}>
              Cancel
            </Button>
            <Button size="sm" variant="primary" onClick={onDone}>
              Done
            </Button>
          </Flex>
        }
      >
        <VStack align="stretch" spacing="md">
          <RecordFrame role="radiogroup" aria-label="Where the ports come from">
            {options.map((option) => (
              <RadioRow
                key={option.value}
                icon={option.icon}
                title={option.title}
                description={option.description}
                size="sm"
                isPicked={value === option.value}
                onPick={() => onChange(option.value)}
                onKeyDown={(event) => {
                  const next = radioStep(event, values, option.value)
                  if (next) onChange(next)
                }}
              >
                {children}
              </RadioRow>
            ))}
          </RecordFrame>
          {footer}
        </VStack>
      </Dialog>
    </VStack>
  )
}
