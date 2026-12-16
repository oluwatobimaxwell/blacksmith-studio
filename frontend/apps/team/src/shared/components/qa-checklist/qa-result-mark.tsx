import { CheckCircle2, Circle, XCircle } from 'lucide-react'
import { Flex } from '@chakra-ui/react'
import type { QaCaseResultEnum } from '@blacksmith/api'

const MARK = {
  untested: { icon: Circle, color: 'ink.faint', label: 'Not tested' },
  passed: { icon: CheckCircle2, color: 'success', label: 'Passed' },
  failed: { icon: XCircle, color: 'danger', label: 'Failed' },
} as const

/** Where one test case stands, as a mark. */
export function QaResultMark({ result }: { result: QaCaseResultEnum }) {
  const mark = MARK[result] ?? MARK.untested
  const Icon = mark.icon

  return (
    <Flex color={mark.color} flexShrink={0} aria-label={mark.label} role="img">
      <Icon size={16} aria-hidden />
    </Flex>
  )
}
