import { ShieldCheck } from 'lucide-react'
import { useParams } from 'react-router-dom'
import type { ScheduleEnum } from '@blacksmith/api'
import { Select, SettingsCard, SettingsSectionPage, Switch, Text } from '@blacksmith/ui-kit'
import { SectionPlaceholder } from '../../components/section-placeholder'
import { useSecuritySettings } from './hooks'
import { SCHEDULE_OPTIONS } from './utils'

const DESCRIPTION =
  'How the project is scanned for vulnerable packages, committed secrets, unsafe configuration and open infrastructure.'

/** How often the project is scanned: on every push, and on a clock every night, once a week or never. Saved as each is
 *  changed; members who cannot manage the project see them without being able to change them. */
export default function SecuritySection() {
  const { projectId = '' } = useParams<{ projectId: string }>()
  const settings = useSecuritySettings(projectId)
  const isLocked = !settings.canManage || settings.isSaving
  if (settings.isError) {
    return (
      <SectionPlaceholder
        icon={ShieldCheck}
        title="Couldn't load the security settings"
        description="Refresh the page or try again in a moment."
      />
    )
  }
  return (
    <SettingsSectionPage title="Security" description={DESCRIPTION} isLoading={settings.isLoading}>
      <SettingsCard
        title="Scan on every push"
        description="Scan the default branch each time something is pushed to it."
        action={
          <Switch
            aria-label="Scan on every push"
            isChecked={settings.scanOnPush}
            isDisabled={isLocked}
            onChange={(event) => settings.setScanOnPush(event.target.checked)}
          />
        }
      />
      <SettingsCard
        title="Scheduled scans"
        description="Scan on a clock too, so a package newly found vulnerable shows up even when nobody pushes. Scan now on the security page works whatever is chosen here."
        action={
          <Select
            aria-label="Scheduled scans"
            size="sm"
            w="auto"
            value={settings.schedule}
            isDisabled={isLocked}
            onChange={(event) => settings.setSchedule(event.target.value as ScheduleEnum)}
          >
            {SCHEDULE_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </Select>
        }
      />
      {!settings.canManage && (
        <Text fontSize="13px" color="ink.muted">
          Only someone who manages the project can change these.
        </Text>
      )}
    </SettingsSectionPage>
  )
}
