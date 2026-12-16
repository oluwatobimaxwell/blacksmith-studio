import type { ReactNode } from 'react'
import { ArrowLeft } from 'lucide-react'
import { Button, Flex } from '@blacksmith/ui-kit'

interface Props {
  /** Back to the step before, when there is one to go back to. */
  onBack?: () => void
  /** The step's own buttons, on the right. */
  children: ReactNode
}

/** The foot of every step: back on the left, the step's buttons on the right. */
export function StepActions({ onBack, children }: Props) {
  return (
    <Flex align="center" gap="sm" pt="lg" mt="xs" borderTopWidth="1px" borderColor="border.subtle">
      {onBack && (
        <Button variant="subtle" leftIcon={<ArrowLeft size={14} aria-hidden />} onClick={onBack}>
          Back
        </Button>
      )}
      <Flex gap="sm" ml="auto" align="center">
        {children}
      </Flex>
    </Flex>
  )
}
