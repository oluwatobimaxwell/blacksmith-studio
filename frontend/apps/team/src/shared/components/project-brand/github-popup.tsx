import { Box } from '@chakra-ui/react'
import { Flex, Text } from '@blacksmith/ui-kit'
import type { RepoStatusMeta } from './use-project-brand'

/** The repo's GitHub standing, in the tooltip over its line: which repo, how it stands, and why. The tooltip's
 *  surface is dark (`ink`), so its text takes the tooltip's own light colour. */
export function GithubPopup({ repoFullName, status }: { repoFullName: string; status: RepoStatusMeta }) {
  return (
    <Flex direction="column" gap="xs" py="xs" maxW="240px">
      <Text variant="mono" fontSize="12px" fontWeight={600} color="surface.canvas">
        {repoFullName || 'No repository linked'}
      </Text>
      <Flex align="center" gap="xs">
        <Box boxSize="8px" borderRadius="full" bg={status.color} flexShrink={0} />
        <Text fontSize="12px" fontWeight={500} color="surface.canvas">
          {status.label}
        </Text>
      </Flex>
      <Text fontSize="11px" color="surface.canvas" opacity={0.72}>
        {status.description}
      </Text>
    </Flex>
  )
}
