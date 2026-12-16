import { Text } from '@blacksmith/ui-kit'

/** The unit a number is in, at the end of its field. */
export function OverrideUnit({ children }: { children: string }) {
  return (
    <Text as="span" fontSize="12px" color="ink.faint" pr="sm">
      {children}
    </Text>
  )
}
