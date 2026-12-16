import { VStack } from '@chakra-ui/react'
import { Alert, Button, Dialog, Flex, RecordList, SelectField, Text, TextField } from '@blacksmith/ui-kit'
import type { AddEnvironmentModel } from '../hooks/use-add-environment'
import { ENVIRONMENT_PRESETS, ENVIRONMENT_TYPE_OPTIONS } from '../utils/environment-presets'
import { EnvironmentBranchField } from './environment-branch-field'
import { EnvironmentChoiceRow } from './environment-choice-row'

/** A new environment: one of the ready-made ones picked, or a name typed; the branch it deploys; and its type. */
export function AddEnvironmentDialog({ adding }: { adding: AddEnvironmentModel }) {
  return (
    <Dialog
      isOpen={adding.isOpen}
      onClose={adding.close}
      title="New environment"
      footer={
        <Flex gap="sm">
          <Button size="sm" variant="subtle" onClick={adding.close}>
            Cancel
          </Button>
          <Button
            size="sm"
            variant="primary"
            onClick={() => adding.submit()}
            isDisabled={!adding.canAdd}
            isLoading={adding.isAdding}
          >
            Add it
          </Button>
        </Flex>
      }
    >
      <VStack align="stretch" spacing="md">
        <VStack align="stretch" spacing="xs">
          <Text fontSize="13px" fontWeight={500} color="ink">
            Start from
          </Text>
          <RecordList
            items={[...ENVIRONMENT_PRESETS]}
            getItemKey={(preset) => preset.kind}
            renderItem={(preset) => (
              <EnvironmentChoiceRow
                icon={preset.icon}
                title={preset.name}
                description={preset.description}
                isPicked={adding.picked?.name === preset.name}
                onPick={() => adding.pick(preset.name)}
              />
            )}
          />
        </VStack>
        <TextField
          label="Name"
          helper="Unique in this project."
          error={adding.errors.name}
          autoFocus
          onKeyDown={(event) => event.key === 'Enter' && adding.submit()}
          {...adding.register('name')}
        />
        <EnvironmentBranchField choice={adding.choice} field={adding.register('branch')} />
        <SelectField
          label="Type"
          value={adding.choice.kind}
          onChange={(event) => adding.choice.setKind(event.target.value as typeof adding.choice.kind)}
          options={ENVIRONMENT_TYPE_OPTIONS}
        />
        {adding.error && <Alert intent="danger">{adding.error}</Alert>}
      </VStack>
    </Dialog>
  )
}
