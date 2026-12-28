import pluralize from 'pluralize'
import { ArrowRight, ListChecks } from 'lucide-react'
import { ChatCard, ChatCardAction, ChatCardRow, ChatCardStatus, Text } from '@blacksmith/ui-kit'
import type { TestingStep } from '@blacksmith/common'
import type { TestingStepState } from '../../hooks/use-testing-step'
import { TestingRefusal } from './testing-refusal'

interface Props {
  step: TestingStep
  state: TestingStepState
}

/** The test cases the tester wrote, by title, with View to open them in their tab beside the chat. */
export function CasesWrittenCard({ step, state }: Props) {
  return (
    <ChatCard
      icon={ListChecks}
      title="Test cases written"
      status={state.status && <ChatCardStatus {...state.status} />}
      description={pluralize('test case', step.titles.length, true)}
      footer={
        state.openTests &&
        !state.refusal && (
          <ChatCardAction onClick={state.openTests} rightIcon={<ArrowRight size={12} aria-hidden />}>
            View
          </ChatCardAction>
        )
      }
    >
      <ChatCardRow>
        {step.titles.map((title) => (
          <Text key={title} fontSize="13px" noOfLines={1} title={title}>
            {title}
          </Text>
        ))}
      </ChatCardRow>
      {state.refusal && <TestingRefusal text={state.refusal} />}
    </ChatCard>
  )
}
