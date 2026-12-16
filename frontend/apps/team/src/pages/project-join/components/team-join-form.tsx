import { Alert, Button, Flex, PageHeader } from '@blacksmith/ui-kit'
import { IdentitySelect } from '@blacksmith/common/setup-flow'
import type { ProjectJoin } from '../hooks/use-project-join'

/** Joining a team's project: what they do on it, and in. */
export function TeamJoinForm({ join }: { join: ProjectJoin }) {
  return (
    <Flex direction="column" gap="xl" w="full" maxW="600px" mx="auto" px="lg" py={{ base: 'lg', md: 'xxl' }}>
      <PageHeader
        title={`Join ${join.projectName}`}
        description="Say what you do on the project, then go straight in. You can change it later."
      />
      {join.error && (
        <Alert intent="danger" title="Couldn't join the project">
          {join.error}
        </Alert>
      )}
      <IdentitySelect
        label="Discipline"
        placeholder="Pick one"
        options={join.disciplines}
        value={join.discipline}
        onSelect={join.setDiscipline}
        isSearchable
      />
      <Flex justify="flex-end" gap="sm">
        <Button variant="subtle" onClick={join.onClose}>
          Cancel
        </Button>
        <Button variant="primary" onClick={join.onJoin} isDisabled={!join.discipline} isLoading={join.isSaving}>
          Join project
        </Button>
      </Flex>
    </Flex>
  )
}
