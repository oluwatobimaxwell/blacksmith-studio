import { HStack, VStack } from '@chakra-ui/react'
import type { DeployTarget } from '@blacksmith/api'
import { CopyButton, Text } from '@blacksmith/ui-kit'
import { kindLabel } from '../../environments/utils/deploy-targets'
import { formatLongDate } from '../../utils/format-long-date'
import { EnvironmentMark } from './environment-mark'

/** Which environment this is, at the head of its settings: its mark, its name and type, when it was made, and its id
 *  to copy. */
export function EnvironmentIdentity({ environment }: { environment: DeployTarget }) {
  return (
    <HStack spacing="md" align="center">
      <EnvironmentMark kind={environment.kind} size={36} />
      <VStack align="stretch" spacing="2px" minW={0} flex={1}>
        <Text fontSize="15px" fontWeight={500} color="ink" noOfLines={1}>
          {environment.name}
        </Text>
        <Text fontSize="13px" color="ink.muted">
          {kindLabel(environment.kind)} environment · Made {formatLongDate(environment.created_at)}
        </Text>
      </VStack>
      <HStack spacing="xs" flexShrink={0}>
        <Text fontSize="13px" color="ink.faint" display={{ base: 'none', md: 'block' }}>
          {environment.id.slice(0, 8)}
        </Text>
        <CopyButton value={environment.id} label="Copy its id" isQuiet />
      </HStack>
    </HStack>
  )
}
