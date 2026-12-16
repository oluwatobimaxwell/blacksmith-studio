import { VStack } from '@chakra-ui/react'
import { Text } from '../../atoms/text'
import type { LeadingCommand } from './leading-command'

/** What a highlighted command does, as its hover card shows it: the command, its name and what it does. */
export function CommandCard({ command }: { command: LeadingCommand }) {
  return (
    <VStack align="stretch" spacing="4px">
      <Text fontFamily="mono" fontSize="12px" color="ink.faint">
        {command.text}
      </Text>
      <Text fontSize="13px" fontWeight={600} color="ink">
        {command.title}
      </Text>
      <Text fontSize="13px" lineHeight="1.5" color="ink.muted">
        {command.description}
      </Text>
    </VStack>
  )
}
