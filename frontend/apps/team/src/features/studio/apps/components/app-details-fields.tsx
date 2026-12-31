import { VStack } from '@chakra-ui/react'
import { Accordion, SegmentedControl, TextareaField, TextField } from '@blacksmith/ui-kit'
import { SettingsStep } from '@/shared/components/settings-step'
import type { AppDetailsDrawerState } from '../hooks/use-app-details-drawer'
import { APP_SECTION_OPTIONS } from '../utils/app-details'
import { appDetailStep } from '../utils/app-details-sections'
import type { LauncherSection } from '../utils/launcher-sections'
import { appLogoOr, outsideAppIcon } from '../utils/app-icon'
import { AppDetailsIdentity } from './app-details-identity'
import { AppDetailsPreview } from './app-details-preview'
import { AppIconField } from './app-icon-field'

/** The app's details on the drawer's page: the app as they stand, then a folding section each, opened in any order,
 *  for its icon, what it is, its line in Studio's menu with a preview of it, and its links. */
export function AppDetailsFields({ drawer }: { drawer: AppDetailsDrawerState }) {
  const { register } = drawer.form
  const { errors, preview, summaries } = drawer
  const glyph = outsideAppIcon(drawer.facts?.icon ?? '')
  return (
    <>
      <AppDetailsIdentity
        logoUrl={drawer.icon.src}
        glyph={glyph}
        name={drawer.name}
        id={drawer.facts?.id ?? ''}
        version={drawer.facts?.version ?? ''}
      />
      <Accordion
        allowMultiple
        index={drawer.openSections}
        onChange={(open) => drawer.setOpenSections(open as number[])}
      >
        <SettingsStep {...appDetailStep('icon', summaries)}>
          <AppIconField icon={drawer.icon} />
        </SettingsStep>
        <SettingsStep {...appDetailStep('about', summaries)}>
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
        </SettingsStep>
        <SettingsStep {...appDetailStep('menu', summaries)}>
          <VStack align="stretch" spacing="md">
            <AppDetailsPreview icon={appLogoOr(drawer.icon.src, glyph)} {...preview} />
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
        </SettingsStep>
        <SettingsStep {...appDetailStep('links', summaries)}>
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
        </SettingsStep>
      </Accordion>
    </>
  )
}
