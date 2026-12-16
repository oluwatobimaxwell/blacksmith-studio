import { ArrowRight } from 'lucide-react'
import { Button, Flex } from '@blacksmith/ui-kit'
import type { NextStep, NextStepAction } from '../utils'

/** The next step's way forward, under its words: the move it asks for, and a second way beside it. */
export function NextStepActions({ step, onRun }: { step: NextStep; onRun: (action: NextStepAction) => void }) {
  const { action, actionLabel, secondaryAction, secondaryLabel, isOurFault } = step
  if (!action && !secondaryAction) return null
  return (
    <Flex gap="sm" align="center" wrap="wrap" pt="sm">
      {action && (
        <Button
          variant={isOurFault ? 'secondary' : 'primary'}
          size="sm"
          rightIcon={<ArrowRight size={14} aria-hidden />}
          onClick={() => onRun(action)}
        >
          {actionLabel}
        </Button>
      )}
      {secondaryAction && (
        <Button variant="ghost" size="sm" onClick={() => onRun(secondaryAction)}>
          {secondaryLabel}
        </Button>
      )}
    </Flex>
  )
}
