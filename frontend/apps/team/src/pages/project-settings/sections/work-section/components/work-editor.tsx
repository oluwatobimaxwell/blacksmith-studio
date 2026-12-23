import { Flex, SettingsSectionPage } from '@blacksmith/ui-kit'
import type { Project } from '@blacksmith/api'
import { useFlowLimitsForm, useWorkForm, useWorkSave } from '../hooks'
import { WORK_DESCRIPTION } from '../utils/copy'
import { DeliveryModeCard } from './delivery-mode-card'
import { FlowLimitsCard } from './flow-limits-card'
import { LearningProjectNote } from './learning-project-note'
import { WorkSaveBar } from './work-save-bar'
import { WorkSettingsForm } from './work-settings-form'

/** The owner's Work settings, saved together: how work runs, then a Flow project's stage limits, or in sprints the
 *  agent, QA and design review switches. Flow's stages carry those itself. */
export function WorkEditor({ project }: { project: Project }) {
  const form = useWorkForm(project)
  const limits = useFlowLimitsForm(project)
  const save = useWorkSave([form, limits])

  return (
    <SettingsSectionPage title="Work" description={WORK_DESCRIPTION}>
      <Flex direction="column" gap="lg">
        {!project.is_professional && <LearningProjectNote />}
        <DeliveryModeCard project={project} />
        {project.is_flow && <FlowLimitsCard form={limits} />}
        {!project.is_flow && <WorkSettingsForm form={form} />}
      </Flex>
      <WorkSaveBar save={save} />
    </SettingsSectionPage>
  )
}
