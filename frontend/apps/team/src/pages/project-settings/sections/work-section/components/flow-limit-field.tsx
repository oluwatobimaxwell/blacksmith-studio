import {
  NumberDecrementStepper,
  NumberIncrementStepper,
  NumberInput,
  NumberInputField,
  NumberInputStepper,
  RowItem,
} from '@blacksmith/ui-kit'
import type { FlowLimitsForm } from '../hooks'
import { limitFromInput, MAX_FLOW_LIMIT } from '../utils'

type Field = FlowLimitsForm['fields'][number]

/** One stage's fixed limit as a row: the stage and what its limit is now, and the number, empty for the team's own. */
export function FlowLimitField({ field, isDisabled }: { field: Field; isDisabled: boolean }) {
  return (
    <RowItem
      py="sm"
      title={field.label}
      titleSize="sm"
      subtitle={field.helper}
      subtitleSize="xs"
      isSubtitleWrapped
      end={
        <NumberInput
          aria-label={`${field.label} limit`}
          size="sm"
          min={1}
          max={MAX_FLOW_LIMIT}
          step={1}
          precision={0}
          value={field.value ?? ''}
          onChange={(text, number) => field.set(limitFromInput(text, number))}
          isDisabled={isDisabled}
          w="96px"
          flexShrink={0}
        >
          <NumberInputField placeholder="Auto" />
          <NumberInputStepper>
            <NumberIncrementStepper />
            <NumberDecrementStepper />
          </NumberInputStepper>
        </NumberInput>
      }
    />
  )
}
