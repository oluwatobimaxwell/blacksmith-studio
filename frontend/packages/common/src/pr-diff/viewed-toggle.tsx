import { Checkbox } from '@blacksmith/ui-kit'

interface Props {
  isViewed: boolean
  onToggle: () => void
}

/** "Viewed" on a changed file, as on GitHub: ticked once it has been read, and folding the file away. */
export function ViewedToggle({ isViewed, onToggle }: Props) {
  return (
    <Checkbox
      size="sm"
      isChecked={isViewed}
      onChange={onToggle}
      flexShrink={0}
      sx={{ '.chakra-checkbox__label': { fontSize: '11.5px', color: isViewed ? 'ink' : 'ink.muted', ml: '6px' } }}
    >
      Viewed
    </Checkbox>
  )
}
