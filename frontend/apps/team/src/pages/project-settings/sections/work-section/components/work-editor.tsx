import { Flex, SettingsSaveBar, SettingsSectionPage } from '@blacksmith/ui-kit'
import type { Project } from '@blacksmith/api'
import { useWorkForm } from '../hooks'
import { WORK_DESCRIPTION } from '../utils/copy'
import { LearningProjectNote } from './learning-project-note'
import { WorkSettingsForm } from './work-settings-form'

/** The owner's Work settings: the switches, saved together. */
export function WorkEditor({ project }: { project: Project }) {
  const form = useWorkForm(project)

  return (
    <SettingsSectionPage
      title="Work"
      description={WORK_DESCRIPTION}
      footer={
        <SettingsSaveBar
          isDirty={form.isDirty}
          isValid
          isSubmitting={form.isSubmitting}
          onSave={form.submit}
          onDiscard={form.discard}
        />
      }
    >
      <Flex direction="column" gap="lg">
        {!project.is_professional && <LearningProjectNote />}
        <WorkSettingsForm form={form} />
      </Flex>
    </SettingsSectionPage>
  )
}
