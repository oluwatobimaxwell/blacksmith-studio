import type { ReactNode } from 'react'
import { ArrowUpRight } from 'lucide-react'
import { VStack } from '@chakra-ui/react'
import type { MemberProject } from '@blacksmith/api'
import { formatRelativeTime } from '@blacksmith/common'
import { Button, Divider, Flex, Text } from '@blacksmith/ui-kit'
import { MemberProjectField } from './member-project-field'

/** Where the row's title starts (its padding, icon and gap), so the details line up under the name. */
const DETAILS_INSET = 'calc(var(--chakra-space-lg) + 15px + var(--chakra-space-md))'

interface Props {
  project: MemberProject
  /** What they do on it, and changing that. */
  discipline: ReactNode
  onOpen: () => void
  onRemove: () => void
}

/** An opened project row: their discipline there, the project's repository and when they joined it, then opening it
 *  or taking them off it; the one they made they stay on. For a project their invite waits on, no discipline yet and
 *  when it was added. */
export function MemberProjectDetails({ project, discipline, onOpen, onRemove }: Props) {
  const joined = formatRelativeTime(project.joined_at)
  return (
    <VStack align="stretch" spacing="xs" pl={DETAILS_INSET} pr="lg" pb="md" pt="xs">
      {!project.is_invited && <MemberProjectField label="Discipline">{discipline}</MemberProjectField>}
      <MemberProjectField label="Repository">
        <Text
          as="span"
          fontFamily="mono"
          fontSize="12px"
          color={project.project_repo_full_name ? 'ink' : 'ink.faint'}
          noOfLines={1}
          title={project.project_repo_full_name || undefined}
        >
          {project.project_repo_full_name || 'Not connected'}
        </Text>
      </MemberProjectField>
      {joined && (
        <MemberProjectField label={project.is_invited ? 'Added' : 'Joined'}>
          <Text as="span" fontSize="12px" color="ink">
            {joined}
          </Text>
        </MemberProjectField>
      )}
      <Divider my="xs" />
      <Flex align="center" justify="space-between" gap="sm">
        {project.is_project_owner ? (
          <Text fontSize="12px" color="ink.faint">
            They made it, so they stay on it.
          </Text>
        ) : (
          (project.membership_id || project.is_invited) && (
            <Button
              variant="subtle"
              size="xs"
              color="danger"
              onClick={onRemove}
              aria-label={`Remove from ${project.project_name}`}
            >
              Remove from project
            </Button>
          )
        )}
        <Button
          variant="secondary"
          size="xs"
          ml="auto"
          rightIcon={<ArrowUpRight size={13} aria-hidden />}
          onClick={onOpen}
        >
          Open project
        </Button>
      </Flex>
    </VStack>
  )
}
