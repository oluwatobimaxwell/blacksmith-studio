import { VStack } from '@chakra-ui/react'
import type { WorkspaceSetupFormModel } from '../hooks'
import { KindDetails } from './kind-details'
import { PickedKindDetails } from './picked-kind-details'
import { WorkspaceKindPicker } from './workspace-kind-picker'
import { WorkspaceSubmitButton } from './workspace-submit-button'

interface Props {
  setup: WorkspaceSetupFormModel
  submitLabel?: string
  /** Set when the button lives elsewhere, a drawer's footer, and
   *  submits this form by id. */
  formId?: string
}

/** The kind, with what that kind needs to know opened under it; only what it needs where there is one kind. */
export function WorkspaceSetupForm({ setup, submitLabel = 'Create workspace', formId }: Props) {
  return (
    <VStack as="form" id={formId} align="stretch" spacing="lg" onSubmit={setup.submit} noValidate>
      {setup.asksKind ? (
        <WorkspaceKindPicker
          groups={setup.kindGroups}
          value={setup.kind}
          onChange={setup.pickKind}
          startLabelFor={setup.trial.labelFor}
        >
          <PickedKindDetails setup={setup} />
        </WorkspaceKindPicker>
      ) : (
        <KindDetails setup={setup} />
      )}
      {!formId && <WorkspaceSubmitButton setup={setup} label={submitLabel} />}
    </VStack>
  )
}
