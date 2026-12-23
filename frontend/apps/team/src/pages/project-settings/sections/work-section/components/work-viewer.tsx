import { DescriptionList, Flex, SettingsCard, SettingsSectionPage, Text } from '@blacksmith/ui-kit'
import type { Project } from '@blacksmith/api'
import { useFlowLimitsForm } from '../hooks'
import { WORK_DESCRIPTION } from '../utils/copy'
import { workFacts } from '../utils/work-facts'
import { FlowLimitsCard } from './flow-limits-card'
import { WorkSaveBar } from './work-save-bar'

/** What a member who is not the owner sees: the settings, read only, except a Flow project's limits for somebody
 *  who plans its work. */
export function WorkViewer({ project }: { project: Project }) {
  const limits = useFlowLimitsForm(project)
  return (
    <SettingsSectionPage title="Work" description={WORK_DESCRIPTION}>
      <Flex direction="column" gap="lg">
        <SettingsCard title="How work is done here" description="Set by the project's owner.">
          <DescriptionList
            items={workFacts(project).map(({ label, value }) => ({
              label,
              value: (
                <Text fontSize="13px" color="ink">
                  {value}
                </Text>
              ),
            }))}
          />
        </SettingsCard>
        {project.is_flow && <FlowLimitsCard form={limits} />}
      </Flex>
      {limits.canEdit && <WorkSaveBar save={limits} />}
    </SettingsSectionPage>
  )
}
