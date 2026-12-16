import { Flex, RecordList, Text } from '@blacksmith/ui-kit'
import type { StackChoice } from './hooks/use-stack-choice'
import { StackOptionRow } from './stack-option-row'

interface Props {
  /** What this half is called: `Backend`, `Frontend`. */
  label: string
  options: StackChoice[]
  value: string
  onChange: (value: string) => void
}

/**
 * One half of the stack, every way of writing it in one list.
 *
 * A list rather than a dropdown: a closed dropdown shows the default
 * and hides that there is a choice, and the point of this screen is
 * that somebody sees there is one before the starter code is written.
 */
export function StackOptionGroup({ label, options, value, onChange }: Props) {
  return (
    <Flex direction="column" gap="sm">
      <Text variant="eyebrow" color="ink.faint">
        {label}
      </Text>
      <RecordList
        role="radiogroup"
        aria-label={label}
        items={options}
        getItemKey={(option) => option.value || 'none'}
        renderItem={(option) => (
          <StackOptionRow option={option} isSelected={option.value === value} onSelect={() => onChange(option.value)} />
        )}
      />
    </Flex>
  )
}
