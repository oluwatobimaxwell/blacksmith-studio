import type { DomainEnum } from '@blacksmith/api'
import { Text } from '@blacksmith/ui-kit'
import { taskDomainLabel } from '@/shared/utils'

/** The kind of work on a task, beside its code on a board card; nothing for a generic task. */
export function TaskDomainTag({ domain }: { domain: DomainEnum }) {
  const label = taskDomainLabel(domain)
  if (!label) return null
  return (
    <Text as="span" fontSize="13px" fontWeight={500} color="ink.muted" noOfLines={1} minW={0}>
      {label}
    </Text>
  )
}
