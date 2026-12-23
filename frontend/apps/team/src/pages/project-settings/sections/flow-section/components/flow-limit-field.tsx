import { NumberField } from '@blacksmith/ui-kit'
import type { FlowSettingsForm } from '../hooks'
import { limitFromInput } from '../utils'

type Field = FlowSettingsForm['fields'][number]

/** One stage's fixed limit, empty for the team's own; a whole number from 1. */
export function FlowLimitField({ field, isDisabled }: { field: Field; isDisabled: boolean }) {
  return (
    <NumberField
      label={field.label}
      helper={field.helper}
      placeholder="Set by the team"
      min={1}
      step={1}
      precision={0}
      value={field.value ?? ''}
      onChange={(text, number) => field.set(limitFromInput(text, number))}
      isDisabled={isDisabled}
      maxW="160px"
    />
  )
}
