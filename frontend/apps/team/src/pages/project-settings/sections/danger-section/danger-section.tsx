import { AlertTriangle } from 'lucide-react'
import { ProjectStatusEnum } from '@blacksmith/api'
import { Flex, SettingsSectionPage } from '@blacksmith/ui-kit'
import { ProjectSection } from '../../components/project-section'
import { ArchiveRow } from './components/archive-row'
import { DeleteProjectRow } from './components/delete-project-row'
import { DANGER_DESCRIPTION } from './utils/copy'

export default function DangerSection() {
  return (
    <ProjectSection title="Danger zone" description={DANGER_DESCRIPTION} icon={AlertTriangle}>
      {(project) => (
        <SettingsSectionPage title="Danger zone" description={DANGER_DESCRIPTION}>
          <Flex direction="column" gap="lg">
            {project.status !== ProjectStatusEnum.ARCHIVED && (
              <ArchiveRow projectId={project.id} projectName={project.name} />
            )}
            <DeleteProjectRow projectId={project.id} projectName={project.name} />
          </Flex>
        </SettingsSectionPage>
      )}
    </ProjectSection>
  )
}
