import { Flex, type FlexProps } from '../../atoms/flex'
import { Pill, type PillSize } from '../../atoms/pill'
import type { PillGroupOption } from './pill-group'

export interface PillMultiGroupProps<T extends string | number> extends Omit<FlexProps, 'children' | 'onChange'> {
  options: PillGroupOption<T>[]
  value: T[]
  onChange: (next: T[]) => void
  /** A leading pill, on while nothing is picked, that clears the picks. */
  anyLabel?: string
  size?: PillSize
  /** Accessibility label for the group. */
  ariaLabel?: string
}

/**
 * Row of pills where any number can be on at once — each tap toggles
 * one. The many-of-N sibling of `<PillGroup>`.
 */
export function PillMultiGroup<T extends string | number>({
  options,
  value,
  onChange,
  anyLabel,
  size = 'sm',
  ariaLabel,
  ...rest
}: PillMultiGroupProps<T>) {
  const toggle = (option: T) =>
    onChange(value.includes(option) ? value.filter((v) => v !== option) : [...value, option])
  return (
    <Flex role="group" aria-label={ariaLabel} gap="xs" align="center" {...rest}>
      {anyLabel && (
        <Pill isActive={value.length === 0} size={size} onClick={() => onChange([])}>
          {anyLabel}
        </Pill>
      )}
      {options.map((opt) => (
        <Pill
          key={String(opt.value)}
          isActive={value.includes(opt.value)}
          isDisabled={opt.isDisabled}
          leftIcon={opt.icon}
          count={opt.count}
          size={size}
          onClick={() => toggle(opt.value)}
        >
          {opt.label}
        </Pill>
      ))}
    </Flex>
  )
}
