import { Button, Tooltip } from '@blacksmith/ui-kit'
import type { SprintDocument } from '../hooks/use-sprint-document'
import { DiscardDraftButton } from './discard-draft-button'

/** What can be done with the sprint: a draft is saved, committed or discarded; a committed
 *  sprint has its changes saved. Nothing for someone who cannot change it. */
export function SprintDocumentActions({ sprint }: { sprint: SprintDocument }) {
  const { saving, isDraft, editable } = sprint
  return (
    <>
      {editable && isDraft && <DiscardDraftButton onDiscard={saving.discard} isDiscarding={saving.isDiscarding} />}
      {editable && isDraft && (
        <Button
          variant="secondary"
          size="xs"
          onClick={saving.save}
          isDisabled={saving.isBusy}
          isLoading={saving.isSaving && !saving.isCommitting}
        >
          Save draft
        </Button>
      )}
      {editable && isDraft && (
        <Tooltip label={sprint.commitBlocker} isDisabled={!sprint.commitBlocker}>
          <Button
            variant="primary"
            size="xs"
            onClick={saving.commit}
            isDisabled={saving.isBusy || !!sprint.commitBlocker}
            isLoading={saving.isCommitting}
          >
            Commit sprint
          </Button>
        </Tooltip>
      )}
      {editable && !isDraft && (
        <Button
          variant="primary"
          size="xs"
          onClick={saving.save}
          isDisabled={saving.isBusy}
          isLoading={saving.isSaving}
        >
          Save changes
        </Button>
      )}
    </>
  )
}
