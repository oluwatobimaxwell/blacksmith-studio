import { Check, ChevronDown } from 'lucide-react'
import { Box } from '@chakra-ui/react'
import { ActionMenu, type ActionMenuItem, LabelChip } from '@blacksmith/ui-kit'
import type { TaskStatusEnum } from '@blacksmith/api'
import { TASK_STATUS_META } from '@/shared/utils'
import { StatusDot } from './status-dot'

interface StatusPillProps {
  status: TaskStatusEnum
  /** The statuses offered, in order: the project's, by how it runs. */
  options: readonly TaskStatusEnum[]
  onChange: (next: TaskStatusEnum) => void
  isDisabled?: boolean
  /** Statuses shown but not offered, each with why: In review on a plan
   *  without code review. */
  unavailable?: Partial<Record<TaskStatusEnum, string>>
}

export function StatusPill({ status, options, onChange, isDisabled, unavailable = {} }: StatusPillProps) {
  const current = TASK_STATUS_META[status]
  const leading = <StatusDot color={current.dotColor} />

  if (isDisabled) {
    return (
      <LabelChip size="md" leading={leading} isMuted>
        {current.label}
      </LabelChip>
    )
  }

  const items: ActionMenuItem[] = options.map((option) => {
    const meta = TASK_STATUS_META[option]
    const isActive = option === status
    const whyNot = unavailable[option]
    return {
      icon: <StatusDot color={meta.dotColor} />,
      label: meta.label,
      // The status words are the profession's, not the reader's. A
      // menu that only lists them teaches nobody what they mean. One
      // that can't be picked says why instead.
      description: whyNot || meta.meaning,
      command: isActive ? <Check size={14} aria-hidden /> : undefined,
      onClick: () => onChange(option),
      isDisabled: isActive || !!whyNot,
    }
  })

  return (
    <ActionMenu
      placement="bottom-start"
      trigger={
        <LabelChip size="md" leading={leading} trailing={<Chevron />}>
          {current.label}
        </LabelChip>
      }
      items={items}
      listProps={{ minW: '200px' }}
    />
  )
}

function Chevron() {
  return (
    <Box color="ink.faint" display="inline-flex">
      <ChevronDown size={12} aria-hidden />
    </Box>
  )
}
