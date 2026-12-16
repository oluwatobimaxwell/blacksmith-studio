import { Text } from '@blacksmith/ui-kit'

/** What something in the launcher is, said quietly at the end of its line. */
export function LauncherKind({ children }: { children: string }) {
  return (
    <Text as="span" fontSize="12px" color="ink.faint" flexShrink={0}>
      {children}
    </Text>
  )
}
