import { ConfirmModal } from '@blacksmith/ui-kit'
import type { Sprint } from '@blacksmith/api'
import type { SprintArchivePrompt, SprintCompletionPrompt, SprintDeletePrompt, SprintStartPrompt } from '../hooks'

interface SprintDialogsProps {
  sprint: Sprint
  start: SprintStartPrompt
  completion: SprintCompletionPrompt
  archive: SprintArchivePrompt
  remove: SprintDeletePrompt
}

/**
 * Every confirm dialog the sprint page can raise, in one place.
 *
 * Near-identical `ConfirmModal` blocks were inlined in the page, which
 * was a third of its length spent on overlays that are closed almost
 * always. The copy is the reason they are verbose: each one has to say
 * what the transition actually does, because the person clicking it
 * may be doing it for the first time.
 *
 * Every one of them now answers a click. Completion used to raise
 * itself the instant the last task landed; what announces that is the
 * banner on `SprintNextAction`, and this dialog only confirms the
 * transition once the reader asks for it.
 */
export function SprintDialogs({ sprint, start, completion, archive, remove }: SprintDialogsProps) {
  return (
    <>
      <ConfirmModal
        isOpen={start.isOpen}
        onClose={start.onClose}
        onConfirm={start.onConfirm}
        title={`Start ${sprint.name}?`}
        description={
          'Flipping this sprint to active locks the plan in and gets the ' +
          'work moving. The team can still adjust tasks during the sprint.'
        }
        confirmLabel="Start sprint"
        intent="primary"
        isLoading={start.isSubmitting}
      />

      <ConfirmModal
        isOpen={completion.isOpen}
        onClose={completion.onClose}
        onConfirm={completion.onConfirm}
        title={`Complete ${sprint.name}?`}
        description={
          'Every task on this sprint is done. Closing it stamps the ' +
          'wrap-up and moves the team on to the next cycle. You can still ' +
          'reopen tasks if you change your mind.'
        }
        confirmLabel="Complete sprint"
        intent="primary"
        isLoading={completion.isSubmitting}
      />

      <ConfirmModal
        isOpen={archive.isOpen}
        onClose={archive.onClose}
        onConfirm={archive.onConfirm}
        title={`Archive ${sprint.name}?`}
        description={
          'Archiving shelves the sprint without deleting any history. ' +
          'Tasks, comments, and members stay in place. The EM ' +
          'can reopen it later if you change your mind.'
        }
        confirmLabel="Archive sprint"
        intent="primary"
        isLoading={archive.isSubmitting}
      />

      <ConfirmModal
        isOpen={remove.isOpen}
        onClose={remove.onClose}
        onConfirm={remove.onConfirm}
        title={`Delete ${sprint.name}?`}
        description={
          'This permanently removes the sprint along with its tasks, ' +
          'comments, members, and events. ' +
          'This cannot be undone.'
        }
        confirmLabel="Delete sprint"
        intent="danger"
        isLoading={remove.isSubmitting}
      />
    </>
  )
}
