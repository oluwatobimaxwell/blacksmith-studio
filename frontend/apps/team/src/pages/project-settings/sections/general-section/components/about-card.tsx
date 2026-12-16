import { Flex, SettingsCard } from '@blacksmith/ui-kit'
import type { Project } from '@blacksmith/api'
import { TemplateCard } from '../../../components/template-card'
import { ProjectFacts } from './project-facts'

/** What the project is, the same for everyone on it: its status, when it started, and the template it came from. */
export function AboutCard({ project }: { project: Project }) {
  return (
    <SettingsCard title="About this project">
      <Flex direction="column" gap="lg">
        <ProjectFacts project={project} />
        {project.template && <TemplateCard template={project.template} />}
      </Flex>
    </SettingsCard>
  )
}
