import { Text } from '@blacksmith/ui-kit'

/** A part of the launcher's name, small and quiet above it. */
export function LauncherHeading({ children }: { children: string }) {
  return (
    <Text fontSize="12px" fontWeight="medium" color="ink.faint" px="sm" pb="xs">
      {children}
    </Text>
  )
}
