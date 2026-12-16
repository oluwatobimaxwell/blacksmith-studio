import { ArrowUpRight } from 'lucide-react'
import { Flex, Text } from '@blacksmith/ui-kit'

interface Props {
  kindTitle: string
  host: string
}

/** Why the picked kind continues in another app, said before the button takes them there. */
export function HandoffNote({ kindTitle, host }: Props) {
  return (
    <Flex align="flex-start" gap="sm" color="ink.muted">
      <ArrowUpRight size={14} aria-hidden style={{ marginTop: 3, flexShrink: 0 }} />
      <Text fontSize="13px" color="ink.muted">
        {kindTitle} workspaces live in another app. Continue takes you to {host}, where you sign in with this same
        account.
      </Text>
    </Flex>
  )
}
