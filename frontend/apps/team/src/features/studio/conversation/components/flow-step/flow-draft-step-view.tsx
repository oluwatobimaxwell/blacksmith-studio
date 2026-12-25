import { Flex } from '@chakra-ui/react'
import { Ban, Check, FileText } from 'lucide-react'
import { flowStepText, type FlowStep } from '@blacksmith/common'
import { Button, Surface, Text } from '@blacksmith/ui-kit'
import type { FlowStepState } from '../../hooks/use-flow-step'

interface Props {
  step: FlowStep
  state: FlowStepState
}

/** The agent wrote the ticket's intent or spec: the part as it stands, who approved it or the way to, or why Flow
 *  refused it. */
export function FlowDraftStepView({ step, state }: Props) {
  const { draft } = state
  return (
    <Surface as="section" aria-label={flowStepText(step, state.ok)} tone="subtle" size="sm">
      <Flex direction="column" gap="sm">
        <Flex align="center" gap="sm" color={state.ok ? 'ink.muted' : 'warning'}>
          {state.ok ? <FileText size={14} aria-hidden /> : <Ban size={14} aria-hidden />}
          <Text fontSize="13px" fontWeight={600} color="ink">
            {flowStepText(step, state.ok)}
          </Text>
        </Flex>
        {state.refusal && (
          <Text fontSize="13px" color="ink.muted">
            {state.refusal}
          </Text>
        )}
        {draft?.text && (
          <Text fontSize="13px" whiteSpace="pre-wrap" noOfLines={8}>
            {draft.text}
          </Text>
        )}
        {draft?.approved_at ? (
          <Flex align="center" gap="xs" color="success">
            <Check size={13} aria-hidden />
            <Text fontSize="12.5px" color="ink.muted">
              Approved{draft.approved_by_name && ` by ${draft.approved_by_name}`}
            </Text>
          </Flex>
        ) : (
          draft?.text && (
            <Flex>
              <Button size="xs" variant="primary" isLoading={state.isApproving} onClick={state.approve}>
                Approve the {draft.part}
              </Button>
            </Flex>
          )
        )}
      </Flex>
    </Surface>
  )
}
