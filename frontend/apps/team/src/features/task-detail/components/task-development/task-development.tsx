import { Box } from '@chakra-ui/react'
import type { ActionMenuItem } from '@blacksmith/ui-kit'
import type { PipelineStep, PipelineStepKey } from '../../utils'
import { TaskPanelSection } from '../task-details/task-panel-section'
import { DevelopmentStepRow } from './development-step-row'

interface Props {
  /** The track's name: Development on a sprint; Flow, then Code, on a Flow ticket. */
  title: string
  steps: PipelineStep[]
  menus?: Partial<Record<PipelineStepKey, ActionMenuItem[]>>
}

/** Where the ticket stands, down a track in the order it gets there, each step marked done, current or still to come:
 *  its branch, pull request, review and tests on a sprint; its stages, and apart its code, on Flow. */
export function TaskDevelopment({ title, steps, menus = {} }: Props) {
  if (steps.length === 0) return null
  return (
    <TaskPanelSection title={title}>
      <Box as="ol" listStyleType="none" pt="xs">
        {steps.map((step, index) => (
          <DevelopmentStepRow key={step.key} step={step} menu={menus[step.key]} isLast={index === steps.length - 1} />
        ))}
      </Box>
    </TaskPanelSection>
  )
}
