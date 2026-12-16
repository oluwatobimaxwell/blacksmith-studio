import { Flex, Text } from '@blacksmith/ui-kit'
import { CountPill } from '../count-pill'

interface TabLabelProps {
  label: string
  count: number
}

/**
 * A tab's label, with how much is behind it.
 *
 * Spans throughout: this renders inside the tab's own
 * `<Text as="span">`, and a `div` in there is invalid markup that
 * browsers silently reflow around.
 *
 * The count inherits the tab's colour rather than setting its own,
 * so it dims with the label when the tab is not the active one —
 * a badge that stayed bright on an inactive tab read as an alert.
 *
 * On a phone the word gives way to the tab's icon, so a row of tabs fits across it; the tab's own label still names it.
 */
export function TabLabel({ label, count }: TabLabelProps) {
  return (
    <Flex as="span" align="center" gap="xs" display="inline-flex">
      <Text as="span" display={{ base: 'none', sm: 'inline' }} color="inherit" fontSize="inherit" fontWeight="inherit">
        {label}
      </Text>
      <CountPill count={count} />
    </Flex>
  )
}
