import { Button } from '@blacksmith/ui-kit'
import type { PrimaryAction } from '../utils'

interface WizardActionsProps {
  canGoBack: boolean
  onBack: () => void
  action: PrimaryAction | null
  /** The action across the whole column, for a form with one way forward. */
  isFullWidth?: boolean
}

export function WizardActions({ canGoBack, onBack, action, isFullWidth = false }: WizardActionsProps) {
  return (
    <>
      {canGoBack && (
        <Button variant="subtle" size="md" onClick={onBack}>
          Back
        </Button>
      )}
      {action && (
        <Button
          type={action.form ? 'submit' : 'button'}
          form={action.form}
          variant={action.variant ?? 'primary'}
          size="md"
          onClick={action.onClick}
          isDisabled={action.isDisabled}
          isLoading={action.isLoading}
          w={isFullWidth ? 'full' : undefined}
        >
          {action.label}
        </Button>
      )}
    </>
  )
}
