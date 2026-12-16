import { Text } from '@blacksmith/ui-kit'

/** Said when there are chats, but none matches the search. */
export function ChatsUnmatched({ query }: { query: string }) {
  return (
    <Text variant="muted" fontSize="13px" textAlign="center" py="xl">
      No chat matches “{query.trim()}”.
    </Text>
  )
}
