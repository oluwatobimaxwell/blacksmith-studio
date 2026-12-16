import { DescriptionList, SettingsCard, SettingsSectionPage, Text } from '@blacksmith/ui-kit'
import type { Project } from '@blacksmith/api'
import { WORK_DESCRIPTION } from '../utils/copy'
import { workFacts } from '../utils/work-facts'

/** What a member who is not the owner sees: the settings, read only. */
export function WorkViewer({ project }: { project: Project }) {
  return (
    <SettingsSectionPage title="Work" description={WORK_DESCRIPTION}>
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
    </SettingsSectionPage>
  )
}
