import { ArrowUpRight, Github } from 'lucide-react'
import { Box, HStack } from '@chakra-ui/react'
import { Badge, Link as UiLink, SettingsCard, Skeleton, Text } from '@blacksmith/ui-kit'
import type { Project } from '@blacksmith/api'
import { useGithubStatus } from '@/api/hooks/github'
import { DisconnectedCard } from './disconnected-card'

/** The repository the team works in, once it is connected; otherwise what stops it and how to fix it. */
export function ConnectionCard({ project }: { project: Project }) {
  const status = useGithubStatus(project.id, { project })
  if (status.isLoading || !status.raw) return <Skeleton height="96px" borderRadius="lg" />
  if (!status.isConnected) return <DisconnectedCard project={project} status={status} />

  const repo = status.repo.fullName || project.repo_full_name
  const installationId = status.app.installationId
  return (
    <SettingsCard
      title="Repository"
      description="Where the team's work lives."
      // Past the isConnected guard above, so this says the one thing that is actually true here.
      action={
        <Badge intent="success" size="sm">
          Connected
        </Badge>
      }
    >
      <HStack spacing="sm" align="center">
        <Github size={16} aria-hidden />
        <UiLink
          href={`https://github.com/${repo}`}
          isExternal
          fontFamily="mono"
          fontSize="14px"
          color="ink"
          _hover={{ color: 'accent' }}
        >
          {repo}
          <Box as={ArrowUpRight} size={12} display="inline" ml="sm" />
        </UiLink>
      </HStack>
      {installationId !== null && installationId !== undefined && (
        <Text fontSize="12px" color="ink.muted" mt="xs">
          App installation #{installationId}
        </Text>
      )}
    </SettingsCard>
  )
}
