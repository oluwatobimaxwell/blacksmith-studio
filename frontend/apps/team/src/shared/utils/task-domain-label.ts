import type { DomainEnum } from '@blacksmith/api'
import { TASK_DOMAIN_LABEL } from '@blacksmith/common'

/** The kind of work on a task, in a word; none for a generic task, which says nothing about itself. */
export function taskDomainLabel(domain: DomainEnum): string | null {
  return domain === 'generic' ? null : TASK_DOMAIN_LABEL[domain]
}
