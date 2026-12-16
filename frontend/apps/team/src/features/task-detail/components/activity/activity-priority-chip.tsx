import { ArrowDown, ArrowRight, ArrowUp } from 'lucide-react'
import { Flex, Text } from '@blacksmith/ui-kit'
import type { TaskPriorityEnum } from '@blacksmith/api'
import { TASK_PRIORITY_META } from '@/shared/utils'

interface ActivityPriorityChipProps {
  priority: TaskPriorityEnum | string
}

/** Tiny inline priority chip — arrow glyph + label. */
export function ActivityPriorityChip({ priority }: ActivityPriorityChipProps) {
  const key = String(priority) as TaskPriorityEnum
  const meta = TASK_PRIORITY_META[key]
  const label = meta?.label ?? humanize(String(priority))
  const color = meta?.color ?? 'ink.muted'

  let Glyph: typeof ArrowUp = ArrowRight
  if (priority === 'high') Glyph = ArrowUp
  else if (priority === 'low') Glyph = ArrowDown

  return (
    <Flex as="span" align="center" gap="sm" display="inline-flex" color={color}>
      <Glyph size={11} aria-hidden />
      <Text as="span" fontSize="12.5px" color="inherit" fontWeight={500} lineHeight="1.3">
        {label}
      </Text>
    </Flex>
  )
}

function humanize(value: string): string {
  return value.replace(/^\w/, (c) => c.toUpperCase())
}
