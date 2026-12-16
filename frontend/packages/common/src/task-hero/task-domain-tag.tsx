import { Shapes } from 'lucide-react'
import type { DomainEnum } from '@blacksmith/api'
import { Flex, Text } from '@blacksmith/ui-kit'
import { TASK_DOMAIN_LABEL } from '../utils/task-meta'

/** The kind of work a task is, as a fact in its meta row. */
export function TaskDomainTag({ domain }: { domain: DomainEnum }) {
  return (
    <Flex as="span" align="center" gap="xs" display="inline-flex">
      <Shapes size={13} aria-hidden />
      <Text as="span" fontSize="inherit" color="inherit">
        {TASK_DOMAIN_LABEL[domain]}
      </Text>
    </Flex>
  )
}
