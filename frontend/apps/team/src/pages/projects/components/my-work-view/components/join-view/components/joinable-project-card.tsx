import { Link as RouterLink } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { Button, Flex, Surface, Text } from '@blacksmith/ui-kit'
import { buildPath, Path } from '@/router/paths'
import { archetypeLabel, specializationLabel, type Project } from '../../../../../types'

interface JoinableProjectCardProps {
  project: Project
}

/**
 * Presents a project the caller has been added to but hasn't yet
 * onboarded on. The card is a full clickable row (like `ProjectRow`)
 * plus an explicit primary "Join" affordance, so the intent stays
 * unmistakable even at a glance.
 */
export function JoinableProjectCard({ project }: JoinableProjectCardProps) {
  const to = buildPath(Path.ProjectJoin, project)

  return (
    <Surface
      as={RouterLink}
      to={to}
      display="flex"
      alignItems={{ base: 'flex-start', sm: 'center' }}
      gap="md"
      p="lg"
      borderRadius="lg"
      flexDirection={{ base: 'column', sm: 'row' }}
      transition="border-color 0.12s ease, background-color 0.12s ease"
      _hover={{ borderColor: 'border.strong', bg: 'surface.raised' }}
      _focusVisible={{ outline: 'none', boxShadow: 'ring' }}
    >
      <Flex direction="column" gap="xs" flex={1} minW={0}>
        <Text fontSize="md" fontWeight={600} color="ink" letterSpacing="-0.005em" isTruncated>
          {project.name}
        </Text>
        <Flex align="center" gap="xs" color="ink.faint" wrap="wrap">
          <Text fontSize="xs">{archetypeLabel(project.effective_archetype)}</Text>
          <Text as="span" fontSize="xs" color="ink.faint">
            ·
          </Text>
          <Text fontSize="xs">{specializationLabel(project.effective_specialization)}</Text>
          <Text as="span" fontSize="xs" color="ink.faint">
            ·
          </Text>
          <Text fontSize="xs">Waiting on you to join</Text>
        </Flex>
      </Flex>
      <Button
        as="span"
        variant="primary"
        size="sm"
        rightIcon={<ArrowRight size={14} aria-hidden />}
        pointerEvents="none"
      >
        Join project
      </Button>
    </Surface>
  )
}
