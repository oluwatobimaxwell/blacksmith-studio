import { Text } from '@blacksmith/ui-kit'

/** How many wait behind a sidebar row, at its end; read from the row's own label. */
export function NavCount({ count }: { count: number }) {
  return (
    <Text as="span" fontSize="12px" color="ink.muted" aria-hidden>
      {count}
    </Text>
  )
}
