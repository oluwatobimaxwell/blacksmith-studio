import type { DomainEnum } from '@blacksmith/api'
import { Text } from '@blacksmith/ui-kit'
import { TASK_DOMAIN_LABEL } from '@/shared/utils'

/** The kind of work on a task, beside its code: small in the list, a field's size on a board card. Nothing for a
 *  generic task, which says nothing about itself. */
export function TaskDomainTag({ domain, size = 'sm' }: { domain: DomainEnum; size?: 'sm' | 'md' }) {
  if (domain === 'generic') return null
  return (
    <Text
      as="span"
      fontSize={size === 'md' ? '13px' : '10.5px'}
      fontWeight={500}
      color="ink.muted"
      noOfLines={1}
      minW={0}
    >
      {TASK_DOMAIN_LABEL[domain]}
    </Text>
  )
}
