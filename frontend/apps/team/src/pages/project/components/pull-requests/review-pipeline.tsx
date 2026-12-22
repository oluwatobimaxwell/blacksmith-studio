import { Box } from '@chakra-ui/react'
import { SegmentedControl, type SegmentedControlOption } from '@blacksmith/ui-kit'

interface Props {
  options: SegmentedControlOption<string>[]
  selected: string
  onSelect: (state: string) => void
}

/** The open pull requests' road from draft to ready to merge as a filter, each step with its count, picking one to
 *  narrow the list. */
export function ReviewPipeline({ options, selected, onSelect }: Props) {
  return (
    <Box maxW="full" overflowX="auto">
      <SegmentedControl<string>
        options={options}
        value={selected}
        onChange={onSelect}
        size="sm"
        ariaLabel="Which pull requests"
        isFullWidth={false}
        w="max-content"
      />
    </Box>
  )
}
