import { Flex, SettingsSaveBar, SettingsSectionPage } from '@blacksmith/ui-kit'
import type { Project } from '@blacksmith/api'
import { useGeneralSettings } from '../hooks/use-general-settings'
import { GENERAL_DESCRIPTION } from '../utils/copy'
import { AboutCard } from './about-card'
import { FocusCard } from './focus-card'
import { ProjectCard } from './project-card'
import { ProjectSummaryCard } from './project-summary-card'

interface Props {
  project: Project
  /** The owner names the project; anyone else reads it. */
  canEditProject: boolean
}

/** General as cards: the project's name, their own focus, and what the project is, with what changed in any of them
 *  saved together from the bar at the foot. */
export function GeneralCards({ project, canEditProject }: Props) {
  const settings = useGeneralSettings(project, { canEditProject })
  return (
    <SettingsSectionPage
      title="General"
      description={GENERAL_DESCRIPTION}
      footer={
        <SettingsSaveBar
          isDirty={settings.isDirty}
          isValid={settings.isValid}
          isSubmitting={settings.isSubmitting}
          onSave={settings.submit}
          onDiscard={settings.discard}
        />
      }
    >
      <Flex direction="column" gap="lg">
        {canEditProject ? <ProjectCard form={settings.form} /> : <ProjectSummaryCard project={project} />}
        <FocusCard field={settings.focus} />
        <AboutCard project={project} />
      </Flex>
    </SettingsSectionPage>
  )
}
