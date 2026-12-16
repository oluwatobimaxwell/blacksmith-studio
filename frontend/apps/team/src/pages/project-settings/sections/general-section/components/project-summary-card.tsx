import { DescriptionList, SettingsCard, Text } from '@blacksmith/ui-kit'
import type { Project } from '@blacksmith/api'

/** The project's name, description and code for someone who cannot change them. */
export function ProjectSummaryCard({ project }: { project: Project }) {
  return (
    <SettingsCard title="Project" description="Its owner names the project.">
      <DescriptionList
        items={[
          {
            label: 'Name',
            value: (
              <Text fontSize="13px" color="ink">
                {project.name}
              </Text>
            ),
          },
          {
            label: 'Description',
            value: (
              <Text fontSize="13px" color={project.description ? 'ink' : 'ink.muted'} whiteSpace="pre-wrap">
                {project.description || 'No description yet.'}
              </Text>
            ),
          },
          {
            label: 'Code',
            value: (
              <Text fontSize="13px" fontFamily="mono" color={project.code ? 'ink' : 'ink.muted'}>
                {project.code || 'Not set'}
              </Text>
            ),
          },
        ]}
      />
    </SettingsCard>
  )
}
