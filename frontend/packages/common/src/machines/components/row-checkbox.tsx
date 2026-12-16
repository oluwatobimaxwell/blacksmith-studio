import { Box } from '@chakra-ui/react'
import { Checkbox } from '@blacksmith/ui-kit'

interface Props {
  label: string
  isChecked: boolean
  isDisabled: boolean
  onToggle: () => void
}

/** A table row's tick, whose clicks stay its own: the row toggles on a click too, and both would cancel out. */
export function RowCheckbox({ label, isChecked, isDisabled, onToggle }: Props) {
  return (
    <Box onClick={(event) => event.stopPropagation()} display="inline-flex">
      <Checkbox isChecked={isChecked} isDisabled={isDisabled} onChange={onToggle} aria-label={label} />
    </Box>
  )
}
