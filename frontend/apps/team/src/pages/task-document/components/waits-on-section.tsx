import { VStack } from '@chakra-ui/react'
import { Controller } from 'react-hook-form'
import type { TaskLink } from '@blacksmith/api'
import { DocumentSection } from '@blacksmith/common/document-editor'
import { TaskLinkGroup } from '@blacksmith/common/task-links'
import { TaskDependsOnMenu } from '@/shared/components/task-fields'
import { Path } from '@/router/paths'
import { useBuildPath } from '@/router/use-build-path'
import type { TaskEditor } from '../hooks/use-task-editor'
import { TASK_SECTIONS } from '../utils/task-sections'

const SECTION = TASK_SECTIONS.links

/** The tasks on the sprint this one waits on, chosen from a menu and listed as links, and the ones that wait on it. */
export function WaitsOnSection({ editor }: { editor: TaskEditor }) {
  const p = useBuildPath()
  const hrefOf = (link: TaskLink) => p.build(Path.TaskDetail, { sprintId: editor.sprintId, taskId: link.id })
  const { options, waitsOn, neededBy, rows } = editor.waitsOn
  return (
    <DocumentSection id={SECTION.id} title={SECTION.title} description={SECTION.description}>
      <VStack align="stretch" spacing="lg">
        <Controller
          control={editor.form.control}
          name="waitsOn"
          render={({ field }) => (
            <TaskDependsOnMenu
              value={field.value}
              onChange={field.onChange}
              options={options}
              isDisabled={!editor.editable}
            />
          )}
        />
        <TaskLinkGroup
          label="Waits on"
          hint="These have to be done before this one can start."
          links={waitsOn}
          hrefOf={hrefOf}
          rows={rows}
        />
        <TaskLinkGroup label="Needed by" hint="These wait on this one." links={neededBy} hrefOf={hrefOf} rows={rows} />
      </VStack>
    </DocumentSection>
  )
}
