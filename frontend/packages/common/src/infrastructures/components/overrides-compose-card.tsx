import { FileCode2, GitBranch, Plus } from 'lucide-react'
import { HStack, VStack } from '@chakra-ui/react'
import { Button, Field, SettingsCard, Text } from '@blacksmith/ui-kit'
import { ComposeFileField } from '../../environments/setup/components/compose-file-field'
import type { EnvironmentOverridesModel } from '../hooks/use-environment-overrides'
import { OverrideSectionState } from './override-section-state'

/** Which Compose file it deploys, and the files laid over it in order, each picked from its branch. */
export function OverridesComposeCard({ overrides }: { overrides: EnvironmentOverridesModel }) {
  const { composeFiles, defaults } = overrides
  return (
    <SettingsCard
      isOnPage
      icon={<FileCode2 size={16} aria-hidden />}
      title="Compose files"
      description="Which Compose file it deploys, and any laid over it."
      action={
        <OverrideSectionState isSet={overrides.isSet('compose')} onReset={() => overrides.resetSection('compose')} />
      }
      footer={
        <HStack spacing="xs" color="ink.faint">
          <GitBranch size={13} aria-hidden />
          <Text fontSize="12px" color="ink.faint">
            Picked from {overrides.branch || 'the default branch'}, the branch it deploys.
          </Text>
        </HStack>
      }
    >
      <VStack align="stretch" spacing="lg">
        <ComposeFileField
          label="Compose file"
          path={overrides.composeFile}
          placeholder={`The project's, ${defaults.composeFile || 'compose.yml'}`}
          onBrowse={() => overrides.browse('main')}
          onClear={overrides.clearComposeFile}
          url={overrides.fileUrl(overrides.composeFile)}
        />
        <Field
          label="Laid over it"
          helper={composeFiles.fields.length ? 'In order: a later file changes what an earlier one sets.' : undefined}
        >
          <VStack align="stretch" spacing="xs">
            {composeFiles.fields.length === 0 && (
              <Text fontSize="13px" color="ink.faint">
                None. Add one to change what the Compose file sets here, such as a file that adds monitoring.
              </Text>
            )}
            {composeFiles.fields.map((field, index) => (
              <ComposeFileField
                key={field.id}
                path={overrides.draftFile(index)}
                onBrowse={() => overrides.browse(index)}
                onClear={() => composeFiles.remove(index)}
                url={overrides.fileUrl(overrides.draftFile(index))}
              />
            ))}
            <HStack>
              <Button size="sm" variant="subtle" leftIcon={<Plus size={14} />} onClick={() => overrides.browse('new')}>
                Add a file
              </Button>
            </HStack>
          </VStack>
        </Field>
      </VStack>
    </SettingsCard>
  )
}
