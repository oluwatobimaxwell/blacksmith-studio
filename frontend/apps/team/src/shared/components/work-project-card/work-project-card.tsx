import { Link as RouterLink } from 'react-router-dom'
import { Box, Flex } from '@chakra-ui/react'
import { Text } from '@blacksmith/ui-kit'
import type { WorkProject } from '@blacksmith/api'
import { InitialsMark } from '@/shared/components/initials-mark'
import { getInitials } from '@/shared/utils'
import { projectRowEnd } from '@/shared/utils/project-row-end'
import { projectWorkLine } from '@/shared/utils/project-work-line'

interface WorkProjectCardProps {
  project: WorkProject
  href: string
}

/** One project as a small card in a grid: its mark, its name, and one grey line with its sprint and, after it, the one
 *  thing worth a look, an environment in trouble or its open pull requests; the whole card opens it. */
export function WorkProjectCard({ project, href }: WorkProjectCardProps) {
  const end = projectRowEnd(project)
  return (
    <Flex
      as={RouterLink}
      to={href}
      align="center"
      gap="md"
      minW={0}
      px="md"
      py="14px"
      borderWidth="1px"
      borderColor="border.subtle"
      borderRadius="lg"
      bg="surface.raised"
      transition="background-color 0.12s ease, border-color 0.12s ease"
      _hover={{ bg: 'surface.subtle', borderColor: 'border.default' }}
    >
      <Box aria-hidden flexShrink={0}>
        <InitialsMark text={getInitials(project.name) || 'P'} size="32px" fontSize="12px" isQuiet />
      </Box>
      <Box minW={0}>
        <Text fontSize="14px" fontWeight={500} noOfLines={1}>
          {project.name}
        </Text>
        <Text fontSize="13px" color="ink.muted" noOfLines={1}>
          {projectWorkLine(project.sprint)}
          {end && (
            <Text as="span" color={end.color}>
              {' · '}
              {end.text}
            </Text>
          )}
        </Text>
      </Box>
    </Flex>
  )
}
