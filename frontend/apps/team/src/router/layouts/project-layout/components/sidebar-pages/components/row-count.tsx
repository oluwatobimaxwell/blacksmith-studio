import { Text } from '@blacksmith/ui-kit'

/** How many wait behind a sidebar row, at its end; nothing for none. The row's own label says what it means. */
export function RowCount({ count }: { count?: number }) {
  if (!count) return null
  return (
    <Text as="span" fontSize="12px" color="ink.muted" aria-hidden>
      {count}
    </Text>
  )
}
