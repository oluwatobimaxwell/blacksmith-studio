import { Box } from '@chakra-ui/react'
import { ChevronDown, Shapes } from 'lucide-react'
import type { Task } from '@blacksmith/api'
import { TaskDomainTag } from '@blacksmith/common/task-hero'
import { LabelChip } from '@blacksmith/ui-kit'
import { TaskDomainMenu } from '@/shared/components/task-fields'
import { TASK_DOMAIN_LABEL } from '@/shared/utils'
import { useDomainPicker } from '../hooks/use-domain-picker'

interface DomainPickerProps {
  task: Task
  isReadOnly: boolean
}

/** The kind of work the task is, in its meta row, changed from the same menu the task document uses. A plain fact on
 *  a sprint that is closed for changes. */
export function DomainPicker({ task, isReadOnly }: DomainPickerProps) {
  const picker = useDomainPicker(task)
  if (isReadOnly) return <TaskDomainTag domain={task.domain} />
  return (
    <TaskDomainMenu
      value={task.domain}
      onChange={picker.change}
      isDisabled={picker.isChanging}
      trigger={
        <LabelChip
          size="md"
          isMuted
          aria-label={`Kind of work: ${TASK_DOMAIN_LABEL[task.domain]}`}
          leading={<Shapes size={13} aria-hidden />}
          trailing={
            <Box color="ink.faint" display="inline-flex">
              <ChevronDown size={12} aria-hidden />
            </Box>
          }
        >
          {TASK_DOMAIN_LABEL[task.domain]}
        </LabelChip>
      }
    />
  )
}
