import { Check, ChevronDown } from 'lucide-react'
import { Box } from '@chakra-ui/react'
import { ActionMenu, Flex, LabelChip, Text } from '@blacksmith/ui-kit'
import type { FilterOption } from '../utils'

interface Props {
  /** What it filters by, on the chip: "Sprint". */
  label: string
  options: FilterOption[]
  value: string
  onChange: (value: string) => void
}

/** One filter as a chip that opens its choices: "Sprint: All sprints ▾", marked while it narrows the list. */
export function FilterMenu({ label, options, value, onChange }: Props) {
  const current = options.find((option) => option.value === value) ?? options[0]
  const isActive = value !== ''
  return (
    <ActionMenu
      placement="bottom-end"
      trigger={
        // A role and a tab stop rather than `as="button"`, which the menu's trigger does not survive.
        <LabelChip
          role="button"
          tabIndex={0}
          size="md"
          borderWidth="1px"
          borderColor={isActive ? 'ink.faint' : 'border'}
          color={isActive ? 'ink' : 'ink.muted'}
          aria-label={`${label}: ${current?.label ?? ''}`}
          trailing={
            <Box color="ink.faint" display="inline-flex">
              <ChevronDown size={12} aria-hidden />
            </Box>
          }
        >
          {/* One child that owns the row: the menu wraps whatever is here in a block span. */}
          <Flex as="span" align="center" gap="4px" minW={0}>
            <Text as="span" fontSize="inherit" color="ink.faint" flexShrink={0}>
              {label}:
            </Text>
            <Text as="span" fontSize="inherit" color="inherit" maxW="200px" isTruncated>
              {current?.short ?? current?.label}
            </Text>
          </Flex>
        </LabelChip>
      }
      items={options.map((option) => ({
        label: option.label,
        command: option.value === value ? <Check size={14} aria-hidden /> : undefined,
        onClick: () => onChange(option.value),
      }))}
      listProps={{ minW: '220px', maxH: '320px', overflowY: 'auto' }}
    />
  )
}
