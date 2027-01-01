import pluralize from 'pluralize'
import { ListChecks } from 'lucide-react'
import { ChatStep, ChatStepAction, Text } from '@blacksmith/ui-kit'
import type { TestingStep } from '@blacksmith/common'
import type { TestingStepState } from '../../hooks/use-testing-step'
import { TestingRefusal } from './testing-refusal'

interface Props {
  step: TestingStep
  state: TestingStepState
}

/** The test cases the tester wrote, as a line with how many; opened, their titles. View opens them in their tab. */
export function CasesWrittenCard({ step, state }: Props) {
  return (
    <ChatStep
      icon={ListChecks}
      title="Wrote test cases"
      detail={pluralize('test case', step.titles.length, true)}
      standing={state.status}
      actions={state.openTests && !state.refusal && <ChatStepAction onClick={state.openTests}>View</ChatStepAction>}
    >
      {step.titles.map((title) => (
        <Text key={title} fontSize="12.5px" color="ink.muted" noOfLines={1} title={title}>
          {title}
        </Text>
      ))}
      {state.refusal && <TestingRefusal text={state.refusal} />}
    </ChatStep>
  )
}
