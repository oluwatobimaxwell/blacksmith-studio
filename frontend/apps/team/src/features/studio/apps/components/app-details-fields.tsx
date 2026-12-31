import { VStack } from '@chakra-ui/react'
import { Divider, SegmentedControl, SettingsCard, TextareaField, TextField } from '@blacksmith/ui-kit'
import type { AppDetailsDrawerState } from '../hooks/use-app-details-drawer'
import { APP_SECTION_OPTIONS } from '../utils/app-details'
import type { LauncherSection } from '../utils/launcher-sections'
import { AppDetailsPreview } from './app-details-preview'

/** The app's details on the drawer's page: what it is, its line in Studio's menu with a preview of it, and its links. */
export function AppDetailsFields({ drawer }: { drawer: AppDetailsDrawerState }) {
  const { register } = drawer.form
  const { errors, preview } = drawer
  return (
    <VStack align="stretch" spacing="lg" divider={<Divider />}>
      <SettingsCard isOnPage title="About" description="What people see on its page in Apps.">
        <VStack align="stretch" spacing="md">
          <TextField label="Name" size="sm" isRequired error={errors.name?.message} {...register('name')} />
          <TextareaField
            label="Description"
            rows={4}
            placeholder="What it does, and for whom."
            error={errors.description?.message}
            {...register('description')}
          />
        </VStack>
      </SettingsCard>
      <SettingsCard isOnPage title="In Studio's menu" description="Where its tab is opened from.">
        <VStack align="stretch" spacing="md">
          <AppDetailsPreview icon={drawer.facts?.icon ?? ''} {...preview} />
          <TextField label="Label" size="sm" isRequired error={errors.label?.message} {...register('label')} />
          <TextField label="Hint" size="sm" isRequired error={errors.hint?.message} {...register('hint')} />
          <SegmentedControl<LauncherSection>
            options={APP_SECTION_OPTIONS}
            value={preview.section}
            onChange={drawer.onSection}
            size="sm"
            ariaLabel="Section"
          />
        </VStack>
      </SettingsCard>
      <SettingsCard isOnPage title="Links" description="Shown on its page, for anyone who wants more.">
        <VStack align="stretch" spacing="md">
          <TextField
            label="Website"
            size="sm"
            placeholder="https://"
            error={errors.website?.message}
            {...register('website')}
          />
          <TextField
            label="Support"
            size="sm"
            placeholder="https://"
            error={errors.support?.message}
            {...register('support')}
          />
        </VStack>
      </SettingsCard>
    </VStack>
  )
}
