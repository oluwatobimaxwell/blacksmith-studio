import type { ReactNode } from 'react'
import { Flex, type FlexProps } from '../../atoms/flex'
import { Pill, type PillSize } from '../../atoms/pill'

export interface PillGroupOption<T extends string | number> {
  value: T
  label: ReactNode
  icon?: ReactNode
  count?: number
  isDisabled?: boolean
}

export interface PillGroupProps<T extends string | number> extends Omit<FlexProps, 'children' | 'onChange'> {
  options: PillGroupOption<T>[]
  value: T
  onChange: (next: T) => void
  size?: PillSize
  /** Accessibility label for the radio-style group. */
  ariaLabel?: string
}

/**
 * Selectable row of pills — one is active at a time. Use for filter
 * chips, segmented filters, or any small N-of-1 toggle row. For a
 * tab-style picker with a single bordered container, use
 * `<SegmentedControl>` instead.
 */
export function PillGroup<T extends string | number>({
  options,
  value,
  onChange,
  size = 'sm',
  ariaLabel,
  ...rest
}: PillGroupProps<T>) {
  return (
    <Flex role="radiogroup" aria-label={ariaLabel} gap="xs" align="center" {...rest}>
      {options.map((opt) => (
        <Pill
          key={String(opt.value)}
          isActive={opt.value === value}
          isDisabled={opt.isDisabled}
          leftIcon={opt.icon}
          count={opt.count}
          size={size}
          onClick={() => onChange(opt.value)}
        >
          {opt.label}
        </Pill>
      ))}
    </Flex>
  )
}
