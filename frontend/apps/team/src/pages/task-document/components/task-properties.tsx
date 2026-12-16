import { CircleDot, Flag, Palette, Shapes, UserRound } from 'lucide-react'
import { Controller } from 'react-hook-form'
import { DocumentProperties, DocumentProperty } from '@blacksmith/common/document-editor'
import {
  TaskAssigneeMenu,
  TaskDesignReviewMenu,
  TaskDomainMenu,
  TaskPriorityMenu,
  TaskRowStatus,
} from '@/shared/components/task-fields'
import type { TaskEditor } from '../hooks/use-task-editor'

/** The task's facts under its title: who it is for, the kind of work, its priority, whether its design is reviewed on a
 *  project that reviews design, and where it stands once saved. */
export function TaskProperties({ editor }: { editor: TaskEditor }) {
  const { control } = editor.form
  const isDisabled = !editor.editable
  return (
    <DocumentProperties>
      <DocumentProperty icon={<UserRound size={14} />} label="Assignee">
        <Controller
          control={control}
          name="assigneeUserId"
          render={({ field }) => (
            <TaskAssigneeMenu
              value={field.value}
              onChange={field.onChange}
              members={editor.members}
              currentUserId={editor.currentUserId}
              isDisabled={isDisabled}
            />
          )}
        />
      </DocumentProperty>
      <DocumentProperty icon={<Shapes size={14} />} label="Kind of work">
        <Controller
          control={control}
          name="domain"
          render={({ field }) => (
            <TaskDomainMenu value={field.value} onChange={field.onChange} isDisabled={isDisabled} />
          )}
        />
      </DocumentProperty>
      <DocumentProperty icon={<Flag size={14} />} label="Priority">
        <Controller
          control={control}
          name="priority"
          render={({ field }) => (
            <TaskPriorityMenu value={field.value} onChange={field.onChange} isDisabled={isDisabled} />
          )}
        />
      </DocumentProperty>
      {editor.reviewsDesign && (
        <DocumentProperty icon={<Palette size={14} />} label="Design review">
          <Controller
            control={control}
            name="needsDesignReview"
            render={({ field }) => (
              <TaskDesignReviewMenu value={field.value} onChange={field.onChange} isDisabled={isDisabled} />
            )}
          />
        </DocumentProperty>
      )}
      {editor.task && (
        <DocumentProperty icon={<CircleDot size={14} />} label="Status">
          <TaskRowStatus code={editor.task.code} status={editor.task.status} />
        </DocumentProperty>
      )}
    </DocumentProperties>
  )
}
