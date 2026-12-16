import { CornerDownRight } from 'lucide-react'
import { Flex, Text } from '@blacksmith/ui-kit'

/** The tasks that wait on this one, by name. Nothing when none do. */
export function TaskNeededBy({ labels }: { labels: string[] }) {
  if (labels.length === 0) return null
  return (
    <Flex align="flex-start" gap="xs" color="ink.faint">
      <CornerDownRight size={13} aria-hidden style={{ marginTop: 2, flexShrink: 0 }} />
      <Text fontSize="12px" color="inherit">
        Needed by {labels.join(', ')}
      </Text>
    </Flex>
  )
}
