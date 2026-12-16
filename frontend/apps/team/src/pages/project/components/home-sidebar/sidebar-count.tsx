import { Text } from '@blacksmith/ui-kit'

/** How many wait in a section, at the end of its row. */
export function SidebarCount({ count }: { count: number }) {
  return (
    <Text as="span" fontFamily="mono" fontSize="11px" color="ink.faint" lineHeight="1">
      {count}
    </Text>
  )
}
