import { VStack } from '@chakra-ui/react'
import { Alert, Text } from '@blacksmith/ui-kit'
import type { AppInstaller } from '../../hooks'
import { InstallerAdds } from './installer-adds'
import { InstallerPermissions } from './installer-permissions'
import { InstallerProjects } from './installer-projects'
import { AppDetailSection } from '../detail/app-detail-section'

interface Props {
  installer: AppInstaller
}

/** What adding the app would do, for the admin to approve: what it adds, what it asks for, where it reaches, and the
 *  projects it is on for. An update says what changes and that the workspace keeps its version until then. */
export function InstallerReview({ installer }: Props) {
  const { review, choice, projects, adds, reach } = installer
  if (!review) return null
  return (
    <VStack align="stretch" spacing="xl">
      {review.installed && (
        <VStack align="stretch" spacing="md">
          <Alert intent="info">
            The workspace keeps {review.installed.version} until you update. Permissions marked New need your approval.
          </Alert>
          {review.release_notes && (
            <AppDetailSection title="What's new">
              <Text fontSize="sm" color="ink.muted" whiteSpace="pre-line">
                {review.release_notes}
              </Text>
            </AppDetailSection>
          )}
        </VStack>
      )}
      <InstallerAdds adds={adds} />
      <InstallerPermissions
        permissions={review.permissions}
        granted={choice.optional}
        onToggle={choice.toggleOptional}
      />
      <AppDetailSection title="It reaches">
        <Text fontSize="sm" color="ink.muted">
          {reach}
        </Text>
      </AppDetailSection>
      <InstallerProjects
        selection={choice.selection}
        chosen={choice.projects}
        projects={projects}
        onSelection={choice.chooseSelection}
        onToggle={choice.toggleProject}
      />
    </VStack>
  )
}
