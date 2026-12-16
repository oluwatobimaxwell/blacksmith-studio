import { ExternalLink } from 'lucide-react'
import { VStack, Wrap } from '@chakra-ui/react'
import { AccordionRow, Badge, Link, Markdown } from '@blacksmith/ui-kit'
import { Severity } from '@blacksmith/common/review'
import { advisoryIds, osvLink, type SecurityFinding } from '../utils'

/** One issue a fix clears, folded to how bad and what it is; opened, its ids to read more under and what it says. */
export function AdvisoryItem({ finding }: { finding: SecurityFinding }) {
  const severity = Severity.describe(finding.severity)
  return (
    <AccordionRow start={<Badge intent={severity.intent}>{severity.label}</Badge>} title={finding.title}>
      <VStack align="stretch" spacing="xs">
        {finding.kind === 'dependency' && (
          <Wrap spacing="sm">
            {advisoryIds(finding).map((id) => (
              <Link
                key={id}
                href={osvLink(id)}
                isExternal
                fontSize="12px"
                fontFamily="mono"
                display="inline-flex"
                alignItems="center"
                gap="3px"
              >
                {id} <ExternalLink size={11} aria-hidden />
              </Link>
            ))}
          </Wrap>
        )}
        {finding.docs && (
          <Link
            href={finding.docs}
            isExternal
            fontSize="12px"
            display="inline-flex"
            alignItems="center"
            gap="3px"
            alignSelf="flex-start"
          >
            How to set it safely <ExternalLink size={11} aria-hidden />
          </Link>
        )}
        {finding.description && (
          <Markdown fontSize="13px" color="ink.muted">
            {finding.description}
          </Markdown>
        )}
      </VStack>
    </AccordionRow>
  )
}
