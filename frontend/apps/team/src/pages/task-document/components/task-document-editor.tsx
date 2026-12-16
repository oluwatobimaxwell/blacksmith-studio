import type { TaskDocument } from '@blacksmith/api'
import { StudioPanelDocumentEditor } from '@/features/studio-panel'
import { useTaskEditor } from '../hooks/use-task-editor'
import { TASK_CHAT } from '../utils/task-chat'
import { DescriptionSection } from './description-section'
import { TaskDocumentActions } from './task-document-actions'
import { TaskDocumentNotice } from './task-document-notice'
import { TaskProperties } from './task-properties'
import { TaskTitle } from './task-title'
import { WaitsOnSection } from './waits-on-section'

/** A task as one document to write in, new or saved, with the agent's plain chat beside it to write it. */
export function TaskDocumentEditor({ document }: { document: TaskDocument }) {
  const editor = useTaskEditor(document)
  return (
    <StudioPanelDocumentEditor
      kind={TASK_CHAT}
      document={editor.assisted}
      eyebrow={editor.sprintName}
      name={editor.taskName}
      outline={editor.outline}
      heading={<TaskTitle editor={editor} />}
      properties={<TaskProperties editor={editor} />}
      notice={<TaskDocumentNotice editor={editor} />}
      status={editor.saveState}
      onSave={editor.editable ? editor.saving.save : undefined}
      actions={<TaskDocumentActions editor={editor} />}
      onClose={editor.close}
    >
      <DescriptionSection editor={editor} />
      <WaitsOnSection editor={editor} />
    </StudioPanelDocumentEditor>
  )
}
