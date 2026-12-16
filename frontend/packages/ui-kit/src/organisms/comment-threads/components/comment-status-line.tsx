import type { ReactNode } from 'react'
import { HStack } from '@chakra-ui/react'
import { Text } from '../../../atoms/text'

/** A quiet line under a thread's comments saying where it stands, such as the agent working on it, or resolved. */
export function CommentStatusLine({ icon, label }: { icon: ReactNode; label: string }) {
  return (
    <HStack spacing="6px" role="status" color="ink.faint">
      {icon}
      <Text as="span" fontSize="12px" color="inherit">
        {label}
      </Text>
    </HStack>
  )
}
