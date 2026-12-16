import { Box } from '@chakra-ui/react'
import { DocumentAddButton, DocumentSection } from '@blacksmith/common/document-editor'
import { Text } from '@blacksmith/ui-kit'
import type { SprintDocument } from '../../hooks/use-sprint-document'
import { useTaskList } from '../../hooks/use-task-list'
import { sectionOf } from '../../utils/section-of'
import { TaskRow } from './task-row'

const SECTION = sectionOf('tasks')

/** Every task on the sprint, in the order they should be done, ending on a way to add another. */
export function TasksSection({ sprint }: { sprint: SprintDocument }) {
  const list = useTaskList(sprint)
  return (
    <DocumentSection id={SECTION.id} title={SECTION.title} description={SECTION.description}>
      <Box>
        {list.fields.length === 0 && (
          <Text fontSize="14px" color="ink.faint" py="md" borderTop="1px solid" borderColor="border.subtle">
            No tasks yet. Add the first one, or ask the agent to set the sprint up from its goal.
          </Text>
        )}
        {list.fields.map((field, index) => (
          <TaskRow key={field.fieldId} sprint={sprint} list={list} index={index} taskKey={field.key} />
        ))}
        {sprint.editable && <DocumentAddButton label="Add a task" onClick={list.add} />}
      </Box>
    </DocumentSection>
  )
}
