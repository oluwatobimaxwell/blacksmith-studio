import { Alert, Flex, Heading, Text } from '@blacksmith/ui-kit'
import { StarterCode, WizardActions } from '@blacksmith/common/setup-wizard'
import type { TeamSetup } from '../hooks'
import { ProjectFields } from './project-fields'
import { RepoChooser } from './repo-chooser'
import { RepoSourceChoice } from './repo-source-choice'

/** Everything a team project needs before it is made, in one slim column: its repository, then, once there is one,
 *  what to write into a new one, its name and its focus. Leaving is the header's close. */
export function NewProjectForm({ setup }: { setup: TeamSetup }) {
  return (
    <Flex direction="column" gap="xl">
      <Flex direction="column" gap="xs">
        <Heading size="xl">New project</Heading>
        <Text variant="muted">Pick the repository the team will work in.</Text>
      </Flex>
      {setup.errorMessage && (
        <Alert intent="danger" title="Couldn't create the project">
          {setup.errorMessage}
        </Alert>
      )}
      <Flex direction="column" gap="md">
        <RepoSourceChoice value={setup.source} onChange={setup.chooseSource} />
        <RepoChooser setup={setup} />
      </Flex>
      {setup.asksStarterCode && <StarterCode scaffold={setup.scaffold} onChange={setup.chooseScaffold} />}
      {setup.repoFullName && <ProjectFields setup={setup} />}
      <WizardActions canGoBack={false} onBack={() => {}} action={setup.submit} isFullWidth />
    </Flex>
  )
}
