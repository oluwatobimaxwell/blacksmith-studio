import { VStack } from '@chakra-ui/react'
import { Alert, Button, Flex, Skeleton } from '@blacksmith/ui-kit'
import { useValuesStep } from '../hooks'
import { SETUP_STEPS, VALUES_STEP_COPY, type ValuesStepKey } from '../utils'
import { FieldGroupCard } from './field-group-card'
import { FirebaseConfigPaste } from './firebase-config-paste'
import { StepActions } from './step-actions'
import { StepFinding } from './step-finding'
import { StepHeading } from './step-heading'
import { StepPresets } from './step-presets'
import { ValueField } from './value-field'

interface Props {
  code: string
  step: ValuesStepKey
  index: number
  isOptional: boolean
  hasTest: boolean
  onDone: () => void
  onBack?: () => void
}

/** A step that saves values: the address, storage, sign-in, the AI keys, email and errors. */
export function ValuesStep({ code, step, index, isOptional, hasTest, onDone, onBack }: Props) {
  const form = useValuesStep(code, step, hasTest, onDone)
  return (
    <VStack align="stretch" spacing="xl">
      <StepHeading
        index={index}
        title={SETUP_STEPS[index]?.label ?? ''}
        description={VALUES_STEP_COPY[step]}
        isOptional={isOptional}
      />
      <Flex as="form" direction="column" gap="md" w="full" onSubmit={form.submit}>
        {form.presets && (
          <StepPresets presets={form.presets} picked={form.pickedPreset} onPick={form.pickPreset} onFill={form.fill} />
        )}
        {form.isLoading && <Skeleton h="240px" borderRadius="xl" />}
        {form.groups.map((group) => (
          <FieldGroupCard key={group.title ?? 'values'} title={group.title} description={group.description}>
            {group.shortcut === 'firebase-config' && <FirebaseConfigPaste onFill={form.fill} />}
            {group.rows.map((row) => (
              <ValueField
                key={row.name}
                row={row}
                value={form.draft[row.name] ?? ''}
                error={form.fieldErrors[row.name]?.[0]}
                onChange={(value) => form.change(row.name, value)}
              />
            ))}
          </FieldGroupCard>
        ))}
        {form.finding && <StepFinding finding={form.finding} />}
        {form.errorMessage && <Alert intent="danger">{form.errorMessage}</Alert>}
        <StepActions onBack={onBack}>
          {isOptional && (
            <Button variant="subtle" onClick={onDone}>
              Skip for now
            </Button>
          )}
          <Button type="submit" variant="primary" isLoading={form.isSaving} isDisabled={!form.canSave}>
            {hasTest ? 'Save and test' : 'Save and continue'}
          </Button>
        </StepActions>
      </Flex>
    </VStack>
  )
}
