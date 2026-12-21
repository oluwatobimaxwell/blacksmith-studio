import { VStack } from '@chakra-ui/react'
import type { SecurityOverview } from '@blacksmith/api'
import { securityNotices, type PostureGrade } from '../utils'
import { SecurityNotices } from './security-notices'
import { SecurityStatusLine } from './security-status-line'

interface Props {
  overview: SecurityOverview
  grade: PostureGrade
  onScanNow: () => void
}

/** Under the security page's head, on every tab: the grade and last scan in one line, then anything wrong with
 *  scanning, such as why the last scan failed. */
export function SecurityStatus({ overview, grade, onScanNow }: Props) {
  const notices = securityNotices(overview)
  return (
    <VStack align="stretch" spacing="md">
      <SecurityStatusLine overview={overview} grade={grade} />
      {notices.length > 0 && <SecurityNotices notices={notices} onScanNow={onScanNow} />}
    </VStack>
  )
}
