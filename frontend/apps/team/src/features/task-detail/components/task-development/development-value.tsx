import { Flex } from '@blacksmith/ui-kit'
import type { ActionMenuItem } from '@blacksmith/ui-kit'
import { StepMenu, StepValue, type PipelineStep } from '@blacksmith/common'
import { track } from '@/shared/measurement'

interface Props {
  step: PipelineStep
  /** For the steps that own something editable, such as the branch and the pull request. */
  menu?: ActionMenuItem[]
}

/** One development fact: its value, a link to GitHub where it lives there, and its menu. */
export function DevelopmentValue({ step, menu }: Props) {
  return (
    <Flex align="center" gap="xs" minW={0}>
      <StepValue step={step} onLinkOpen={(kind) => track('task_github_opened', { kind })} />
      {!!menu?.length && <StepMenu label={step.label} items={menu} />}
    </Flex>
  )
}
