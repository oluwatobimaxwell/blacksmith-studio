import type { ReactNode } from 'react'
import { X } from 'lucide-react'
import { Flex, IconButton, Text } from '../../atoms'

interface Props {
  icon: ReactNode
  /** What is being said about the lines picked: "Comment on lines 4–9". */
  title: string
  /** Where they are from, in a chip beside it: a file, a log. */
  tag: ReactNode
  /** What follows the tag, quieter: "before the change". */
  aside?: ReactNode
  closeLabel: string
  onClose: () => void
}

/** Above a box opened under picked lines: what it is about, where the lines are from, and the way out. */
export function PickHeader({ icon, title, tag, aside, closeLabel, onClose }: Props) {
  return (
    <Flex align="center" gap="sm" mt="-6px" mb="-6px">
      <Flex color="ink.muted" flexShrink={0}>
        {icon}
      </Flex>
      <Text fontSize="13px" fontWeight={600} color="ink" flexShrink={0}>
        {title}
      </Text>
      <Flex align="center" gap="xs" minW={0} px="sm" h="22px" borderRadius="md" bg="surface.subtle">
        {tag}
      </Flex>
      {aside}
      <IconButton
        aria-label={closeLabel}
        icon={<X size={14} />}
        size="xs"
        variant="subtle"
        ml="auto"
        onClick={onClose}
      />
    </Flex>
  )
}
