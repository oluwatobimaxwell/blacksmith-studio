import type { SecurityOverview } from '@blacksmith/api'
import { Flex, Text, Tooltip } from '@blacksmith/ui-kit'
import { scanSource, securityLine, type PostureGrade } from '../utils'

/** Under the security page's head: the grade in its colour, why it is that grade on hover, then why and when it was last
 *  scanned in one grey line, what the scan read on hover. */
export function SecurityStatusLine({ overview, grade }: { overview: SecurityOverview; grade: PostureGrade }) {
  const line = securityLine(overview, grade)
  return (
    <Flex align="baseline" gap="sm" minW={0} fontSize="13px">
      <Tooltip label={`${grade.reason}. ${grade.next}`} openDelay={200}>
        <Text as="span" fontSize="inherit" fontWeight={600} color={grade.tone} tabIndex={0} flexShrink={0}>
          Grade {grade.letter}
        </Text>
      </Tooltip>
      <Text as="span" fontSize="inherit" color="ink.muted" noOfLines={1} title={scanSource(overview) || line} minW={0}>
        {line}
      </Text>
    </Flex>
  )
}
