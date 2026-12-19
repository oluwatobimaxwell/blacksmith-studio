import { VStack } from '@chakra-ui/react'
import type { Project, ProjectSelectionEnum } from '@blacksmith/api'
import { Checkbox, CheckboxGroup, Radio, RadioGroup, Text } from '@blacksmith/ui-kit'
import { AppDetailSection } from '../detail/app-detail-section'

interface Props {
  selection: ProjectSelectionEnum
  chosen: readonly string[]
  projects: readonly Project[]
  onSelection: (selection: ProjectSelectionEnum) => void
  onToggle: (id: string) => void
}

/** Which projects the app is on for: all of them, or the ones picked. */
export function InstallerProjects({ selection, chosen, projects, onSelection, onToggle }: Props) {
  return (
    <AppDetailSection title="Projects">
      <RadioGroup value={selection} onChange={(value) => onSelection(value as ProjectSelectionEnum)}>
        <VStack align="stretch" spacing="sm">
          <Radio value="all">All projects, and new ones</Radio>
          <Radio value="selected">Only the projects I pick</Radio>
        </VStack>
      </RadioGroup>
      {selection === 'selected' && (
        <VStack align="stretch" spacing="xs" pl="lg" maxH="160px" overflowY="auto">
          {projects.length ? (
            <CheckboxGroup value={[...chosen]}>
              {projects.map((project) => (
                <Checkbox key={project.id} value={project.id} onChange={() => onToggle(project.id)}>
                  {project.name}
                </Checkbox>
              ))}
            </CheckboxGroup>
          ) : (
            <Text variant="muted" fontSize="sm">
              This workspace has no projects yet.
            </Text>
          )}
        </VStack>
      )}
    </AppDetailSection>
  )
}
