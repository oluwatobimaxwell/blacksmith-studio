import { FileCode2, GitBranch } from 'lucide-react'
import { HStack } from '@chakra-ui/react'
import { Text } from '@blacksmith/ui-kit'
import type { EnvironmentOverridesModel } from '../hooks/use-environment-overrides'

/** Where a card's services are read from: the Compose file it would deploy, on its branch. */
export function OverrideServicesSource({ overrides }: { overrides: EnvironmentOverridesModel }) {
  return (
    <HStack spacing="md" color="ink.faint" flexWrap="wrap" rowGap="xs">
      <HStack spacing="xs">
        <FileCode2 size={13} aria-hidden />
        <Text fontSize="12px" color="ink.faint" fontFamily="mono">
          {overrides.serviceFile || 'No Compose file yet'}
        </Text>
      </HStack>
      <HStack spacing="xs">
        <GitBranch size={13} aria-hidden />
        <Text fontSize="12px" color="ink.faint" fontFamily="mono">
          {overrides.branch || 'the default branch'}
        </Text>
      </HStack>
    </HStack>
  )
}
