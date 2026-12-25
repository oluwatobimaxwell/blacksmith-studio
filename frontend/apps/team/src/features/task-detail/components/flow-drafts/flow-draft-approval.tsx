import { Button, Flex, Text } from '@blacksmith/ui-kit'
import type { FlowDraftApproval } from '../../hooks/use-flow-draft-approval'
import { DRAFT_COPY } from '../../utils'
import { BriefProse } from '../task-brief/brief-prose'

/** On a Flow ticket: its intent above the brief, and, in Plan or Specs, the part waiting to be approved with the way
 *  to approve it. Nothing on a ticket with neither. */
export function FlowDraftApprovalCard({ drafts }: { drafts: FlowDraftApproval }) {
  const { intent, awaited } = drafts
  if (!drafts.isFlow || (!intent && !awaited)) return null
  const copy = awaited && DRAFT_COPY[awaited.part]
  return (
    <Flex direction="column" gap="lg">
      {intent && <BriefProse label="Intent" body={intent.text} />}
      {awaited && copy && (
        <Flex
          as="section"
          aria-label={`${copy.label} approval`}
          align="center"
          gap="md"
          p="md"
          borderRadius="lg"
          borderWidth="1px"
          borderColor="border.subtle"
        >
          <Text flex={1} fontSize="13.5px" color="ink.muted">
            {awaited.text ? copy.awaiting : copy.drafting}
          </Text>
          {drafts.canApprove && (
            <Button size="sm" variant="primary" onClick={drafts.approve} isLoading={drafts.isApproving}>
              Approve the {awaited.part}
            </Button>
          )}
        </Flex>
      )}
    </Flex>
  )
}
