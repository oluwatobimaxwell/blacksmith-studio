import type { SprintStudio } from '@blacksmith/api'
import { StudioPanelDocumentEditor } from '@/features/studio-panel'
import { useSprintDocument } from '../hooks/use-sprint-document'
import { SPRINT_CHAT } from '../utils/sprint-chat'
import { ProseSection } from './sections/prose-section'
import { TasksSection } from './sections/tasks-section'
import { SprintDocumentActions } from './sprint-document-actions'
import { SprintDocumentNotice } from './sprint-document-notice'
import { SprintProperties } from './sprint-properties'
import { SprintTitle } from './sprint-title'

/** The sprint as one document to scroll through and write in, with the agent's plain chat beside it to set it up. */
export function SprintDocument({ studio }: { studio: SprintStudio }) {
  const sprint = useSprintDocument(studio)
  return (
    <StudioPanelDocumentEditor
      kind={SPRINT_CHAT}
      document={sprint.assisted}
      eyebrow="Sprints"
      name={sprint.sprintName}
      outline={sprint.outline}
      heading={<SprintTitle sprint={sprint} />}
      properties={<SprintProperties sprint={sprint} />}
      notice={<SprintDocumentNotice sprint={sprint} />}
      status={sprint.saveState}
      onSave={sprint.editable ? sprint.saving.save : undefined}
      actions={<SprintDocumentActions sprint={sprint} />}
      onClose={sprint.close}
    >
      <ProseSection
        sprint={sprint}
        name="goal"
        placeholder="Customers can pay for their order with a card, and get a receipt by email."
        minRows={1}
      />
      <ProseSection
        sprint={sprint}
        name="brief"
        placeholder="Why this sprint, what is in and out of scope, and what the team should know before they start."
        isRich
      />
      <TasksSection sprint={sprint} />
    </StudioPanelDocumentEditor>
  )
}
