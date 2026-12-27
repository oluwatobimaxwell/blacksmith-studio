import { Box, Flex } from '@chakra-ui/react'
import { Text } from '@blacksmith/ui-kit'
import {
  APP_STEP_KIND,
  appStepText,
  parseAppStep,
  ARTIFACT_STEP_KIND,
  artifactStepText,
  parseArtifactStep,
  FLOW_STEP_KIND,
  GITHUB_STEP_KIND,
  GITHUB_STEP_TEXT,
  flowStepText,
  parseFlowStep,
  askedQuestionText,
  connectorCallText,
  parseAskedQuestion,
  parseConnectorCall,
  parsePresentedPlan,
  parseQuestionAnswer,
  questionAnswerText,
  parsePreviewStep,
  parseSecurityStep,
  parseServerCommandAsk,
  previewStepText,
  securityStepText,
  TESTING_STEP_KIND,
  parseTestingStep,
  testingStepText,
  type WorkStepKind,
} from '../utils'
import { useDocWords } from '../docs-screen/words'
import { ActivityStepIcon } from './activity-step-icon'
import { SaidLine } from './said-line'
import { stepKindOf } from './step-kind'
import { stepParts } from './step-parts'

interface Props {
  line: string
  /** The newest step. Only it speaks in the foreground; the rest are the record. */
  isLatest: boolean
  /** Whether the work is still going, so the newest step is the one happening now. */
  isLive: boolean
  /** Whether a step follows, which draws the line down to it. */
  hasNext: boolean
  /** `said` for the agent's own words, set as prose rather than as a step; `ask` for a question, set as its words; `plan` for a plan it presented; `answer` for the developer's answer to either;
   *  `permit` for a command it asked to run on the server; `connector` for a call to one of the workspace's
   *  connectors; `preview` for a step of getting the work showing in Previews; `artifact` for one written or changed; `security` for
   *  findings muted or given a fix ticket; `app` for work on a Studio app, a step in its folder drawn as any other. */
  kind?: WorkStepKind
}

/** One step on the timeline: what it did, and the file or command it did it to. */
export function ActivityLine({ line, isLatest, isLive, hasNext, kind: lineKind = 'step' }: Props) {
  const words = useDocWords()
  if (lineKind === 'said') return <SaidLine text={line} hasNext={hasNext} />
  if (lineKind === 'ask') {
    const asked = parseAskedQuestion(line)
    return <SaidLine text={asked ? askedQuestionText(asked) : ''} hasNext={hasNext} />
  }
  if (lineKind === 'planning' || lineKind === 'suggestion') return null
  if (lineKind === 'plan')
    return <SaidLine text={parsePresentedPlan(line) ? 'Presented a plan' : ''} hasNext={hasNext} />
  if (lineKind === 'answer') {
    const answer = parseQuestionAnswer(line)
    return <SaidLine text={answer ? questionAnswerText(answer) : ''} hasNext={hasNext} />
  }
  if (lineKind === 'permit') {
    return (
      <SaidLine
        text={`Asked to run \`${parseServerCommandAsk(line)?.command ?? ''}\` on the server`}
        hasNext={hasNext}
      />
    )
  }
  if (lineKind === 'preview') {
    const step = parsePreviewStep(line)
    return <SaidLine text={step ? previewStepText(step) : ''} hasNext={hasNext} />
  }
  if (lineKind === ARTIFACT_STEP_KIND) {
    const step = parseArtifactStep(line)
    return <SaidLine text={step ? artifactStepText(step, words) : ''} hasNext={hasNext} />
  }
  if (lineKind === APP_STEP_KIND) {
    const step = parseAppStep(line)
    if (step?.tool === 'work')
      return <ActivityLine line={step.line} isLatest={isLatest} isLive={isLive} hasNext={hasNext} />
    return <SaidLine text={step ? appStepText(step) : ''} hasNext={hasNext} />
  }
  if (lineKind === 'security') {
    const step = parseSecurityStep(line)
    return <SaidLine text={step ? securityStepText(step) : ''} hasNext={hasNext} />
  }
  if (lineKind === FLOW_STEP_KIND) {
    const step = parseFlowStep(line)
    return <SaidLine text={step ? flowStepText(step) : ''} hasNext={hasNext} />
  }
  if (lineKind === TESTING_STEP_KIND) {
    const step = parseTestingStep(line)
    return <SaidLine text={step ? testingStepText(step) : ''} hasNext={hasNext} />
  }
  if (lineKind === GITHUB_STEP_KIND) return <SaidLine text={GITHUB_STEP_TEXT} hasNext={hasNext} />
  if (lineKind === 'connector') {
    const call = parseConnectorCall(line)
    return <SaidLine text={call ? connectorCallText(call) : ''} hasNext={hasNext} />
  }
  const kind = stepKindOf(line)
  const { action, target } = stepParts(line)
  const isForeground = isLatest || kind === 'change'

  return (
    <Flex gap="sm" minW={0}>
      <Flex direction="column" align="center" flexShrink={0}>
        <ActivityStepIcon kind={kind} isActive={isLatest && isLive} />
        {hasNext && <Box flex={1} w="1px" bg="border.subtle" />}
      </Flex>
      <Box minW={0} flex={1} pb={hasNext ? 'md' : 0}>
        <Flex align="baseline" gap="xs" minW={0} lineHeight="22px">
          <Text
            fontSize="13px"
            fontWeight={isLatest ? 600 : 500}
            color={isForeground ? 'ink' : 'ink.muted'}
            flexShrink={0}
          >
            {action}
          </Text>
          {target && (
            <Text
              fontFamily="mono"
              fontSize="12px"
              color={isForeground ? 'ink' : 'ink.muted'}
              noOfLines={1}
              title={target.full}
            >
              {target.name}
            </Text>
          )}
        </Flex>
        {target?.context && (
          <Text fontFamily="mono" fontSize="11px" color="ink.faint" noOfLines={1} title={target.full}>
            {target.context}
          </Text>
        )}
      </Box>
    </Flex>
  )
}
