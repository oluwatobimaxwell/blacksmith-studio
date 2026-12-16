import { useState, type ReactElement } from 'react'
import { Popover, PopoverContent, PopoverTrigger, type PlacementWithLogical } from '@chakra-ui/react'
import { Calendar, type DatePreset } from './calendar'

export interface DatePickerProps {
  /** ISO `YYYY-MM-DD` or null when unset. */
  value: string | null
  /** Fires with the new ISO date or `null` when the user clears. */
  onChange: (next: string | null) => void
  /** Trigger element — receives no extra props; clicks open the popover. */
  trigger: ReactElement
  /** Quick-pick buttons. Default: Today / Tomorrow / Next week.
   *  Pass `[]` to hide. */
  presets?: DatePreset[]
  /** Hide the "Clear" button. Default: visible whenever there's a value. */
  allowClear?: boolean
  /** Inclusive bounds (`YYYY-MM-DD`). */
  minDate?: string
  maxDate?: string
  /** Popover placement. Defaults to `'bottom-start'`. */
  placement?: PlacementWithLogical
  /** When true, the trigger renders but the popover never opens. */
  isDisabled?: boolean
}

/**
 * Borderless calendar in a popover. Premium feel: clean month grid,
 * today/selected indicators, optional quick-picks, and a Clear
 * affordance. ISO `YYYY-MM-DD` round-trips both ways — no timezone
 * surprises (all dates are interpreted in local wall-clock).
 */
export function DatePicker({
  value,
  onChange,
  trigger,
  presets,
  allowClear,
  minDate,
  maxDate,
  placement = 'bottom-start',
  isDisabled = false,
}: DatePickerProps) {
  const [isOpen, setIsOpen] = useState(false)

  if (isDisabled) {
    return trigger
  }

  return (
    <Popover
      placement={placement}
      isLazy
      isOpen={isOpen}
      onOpen={() => setIsOpen(true)}
      onClose={() => setIsOpen(false)}
    >
      <PopoverTrigger>{trigger}</PopoverTrigger>
      <PopoverContent
        w="auto"
        bg="transparent"
        border="none"
        boxShadow="none"
        _focus={{ outline: 'none', boxShadow: 'none' }}
      >
        <Calendar
          value={value}
          onChange={(next) => {
            onChange(next)
            setIsOpen(false)
          }}
          presets={presets}
          allowClear={allowClear}
          minDate={minDate}
          maxDate={maxDate}
        />
      </PopoverContent>
    </Popover>
  )
}
