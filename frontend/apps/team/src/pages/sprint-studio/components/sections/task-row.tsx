import { HStack } from '@chakra-ui/react'
import { ArrowDown, ArrowUp, Trash2 } from 'lucide-react'
import { Controller, useFormState } from 'react-hook-form'
import { DocumentBlock, DocumentInput, DocumentRichField } from '@blacksmith/common/document-editor'
import { IconButton, Tooltip } from '@blacksmith/ui-kit'
import type { SprintDocument } from '../../hooks/use-sprint-document'
import {
  TaskAssigneeMenu,
  TaskDependsOnMenu,
  TaskDomainMenu,
  TaskNeededBy,
  TaskPriorityMenu,
  TaskRowStatus,
} from '@/shared/components/task-fields'
import { TASK_TITLE_RULES } from '@/shared/utils'
import type { useTaskList } from '../../hooks/use-task-list'

interface TaskRowProps {
  sprint: SprintDocument
  list: ReturnType<typeof useTaskList>
  index: number
  taskKey: string
}

/** One task, written into the document: its title in place, the first lines of its description, written in a bigger
 *  editor it opens into, who it is for, the kind of work, its
 *  priority and what it waits on as chips under them, and the way to move or remove it at hand while it is worked on. */
export function TaskRow({ sprint, list, index, taskKey }: TaskRowProps) {
  const { register, control } = sprint.form
  // Subscribed, not read off the form: the form changes these in place, which React does not see.
  const { errors } = useFormState({ control })
  const isDisabled = !sprint.editable
  const number = index + 1
  const toolbar = !isDisabled && (
    <>
      <Tooltip label="Move up">
        <IconButton
          aria-label="Move up"
          variant="ghost"
          size="xs"
          icon={<ArrowUp size={13} />}
          isDisabled={index === 0}
          onClick={() => list.moveUp(index)}
        />
      </Tooltip>
      <Tooltip label="Move down">
        <IconButton
          aria-label="Move down"
          variant="ghost"
          size="xs"
          icon={<ArrowDown size={13} />}
          isDisabled={index === list.fields.length - 1}
          onClick={() => list.moveDown(index)}
        />
      </Tooltip>
      <Tooltip label="Remove task">
        <IconButton
          aria-label="Remove task"
          variant="ghost"
          size="xs"
          icon={<Trash2 size={13} />}
          onClick={() => list.remove(index)}
        />
      </Tooltip>
    </>
  )
  return (
    <DocumentBlock marker={String(number).padStart(2, '0')} toolbar={toolbar || undefined}>
      <TaskRowStatus code={list.at(index)?.code} status={list.at(index)?.status} />
      <DocumentInput
        aria-label={`Task ${number} title`}
        placeholder="What needs doing?"
        isDisabled={isDisabled}
        error={errors.tasks?.[index]?.title?.message}
        pr={{ base: 'none', md: 'xxxl' }}
        {...register(`tasks.${index}.title`, TASK_TITLE_RULES)}
      />
      <Controller
        control={control}
        name={`tasks.${index}.description`}
        render={({ field }) => (
          <DocumentRichField
            label={`Task ${number} description`}
            description="What to do, and what is true when it is done."
            value={field.value}
            onChange={field.onChange}
            placeholder="What to do, and what is true when it is done."
            isDisabled={isDisabled}
            isPreview
          />
        )}
      />
      <HStack spacing="xs" wrap="wrap" ml="-xs">
        <Controller
          control={control}
          name={`tasks.${index}.assigneeUserId`}
          render={({ field }) => (
            <TaskAssigneeMenu
              value={field.value}
              onChange={field.onChange}
              members={sprint.members}
              currentUserId={sprint.currentUserId}
              isDisabled={isDisabled}
            />
          )}
        />
        <Controller
          control={control}
          name={`tasks.${index}.domain`}
          render={({ field }) => (
            <TaskDomainMenu value={field.value} onChange={field.onChange} isDisabled={isDisabled} />
          )}
        />
        <Controller
          control={control}
          name={`tasks.${index}.priority`}
          render={({ field }) => (
            <TaskPriorityMenu value={field.value} onChange={field.onChange} isDisabled={isDisabled} />
          )}
        />
        <Controller
          control={control}
          name={`tasks.${index}.dependsOn`}
          render={({ field }) => (
            <TaskDependsOnMenu
              value={field.value}
              onChange={field.onChange}
              options={list.othersThan(taskKey)}
              isDisabled={isDisabled}
            />
          )}
        />
      </HStack>
      <TaskNeededBy labels={list.neededBy(taskKey)} />
    </DocumentBlock>
  )
}
