import { Box } from '@chakra-ui/react'
import { Flex, SearchInput, SegmentedControl } from '@blacksmith/ui-kit'

interface Props<T extends string> {
  options: { value: T; label: string }[]
  value: T
  onChange: (value: T) => void
  /** What the slices are, for a screen reader. */
  ariaLabel: string
  search: string
  onSearchChange: (search: string) => void
  placeholder: string
}

/** A list page's slices on the left and its search on the right. */
export function ListToolbar<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
  search,
  onSearchChange,
  placeholder,
}: Props<T>) {
  return (
    <Flex align="center" justify="space-between" gap="md" wrap="wrap">
      <SegmentedControl<T>
        options={options}
        value={value}
        onChange={onChange}
        size="xs"
        isFullWidth={false}
        ariaLabel={ariaLabel}
      />
      <Box w={{ base: 'full', sm: '260px' }}>
        <SearchInput
          size="sm"
          placeholder={placeholder}
          value={search}
          onChange={(event) => onSearchChange(event.target.value)}
          onClear={() => onSearchChange('')}
        />
      </Box>
    </Flex>
  )
}
