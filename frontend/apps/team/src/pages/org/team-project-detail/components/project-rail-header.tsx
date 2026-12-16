import { Box, Flex } from '@chakra-ui/react'
import { Github } from 'lucide-react'
import { Skeleton, Text } from '@blacksmith/ui-kit'
import type { OrgWorkspaceProject } from '@blacksmith/api'

/**
 * Whose project this is, at the head of the rail: its name, the repo
 * behind it, and where its team stands.
 *
 * The panes below name the panel rather than the project, so this is
 * the one place the modal says what it is about.
 */
export function ProjectRailHeader({ project }: { project: OrgWorkspaceProject | undefined }) {
  if (!project) {
    return (
      <Box px="md">
        <Skeleton h="14px" w="70%" borderRadius="sm" />
        <Skeleton h="11px" w="50%" borderRadius="sm" mt="8px" />
      </Box>
    )
  }

  const developers = project.developer_count ?? 0

  return (
    <Box px="md">
      <Text fontSize="14px" fontWeight={600} color="ink" noOfLines={2}>
        {project.name}
      </Text>

      {project.repo_full_name && (
        <Flex align="center" gap="xs" mt="4px" color="ink.faint" minW={0}>
          <Github size={11} aria-hidden />
          <Text as="span" fontFamily="mono" fontSize="10.5px" noOfLines={1}>
            {project.repo_full_name}
          </Text>
        </Flex>
      )}

      <Flex align="center" gap="sm" mt="8px" wrap="wrap">
        <Text as="span" fontSize="11px" color="ink.faint">
          {developers === 1 ? 'Solo' : `${developers} developers`}
        </Text>
      </Flex>
    </Box>
  )
}
