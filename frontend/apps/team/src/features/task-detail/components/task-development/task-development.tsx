import { Box } from '@chakra-ui/react'
import type { ActionMenuItem } from '@blacksmith/ui-kit'
import type { PipelineStep, PipelineStepKey } from '../../utils'
import { TaskPanelSection } from '../task-details/task-panel-section'
import { DevelopmentStepRow } from './development-step-row'

interface Props {
  steps: PipelineStep[]
  menus: Partial<Record<PipelineStepKey, ActionMenuItem[]>>
}

/** Where the ticket's code stands, down a track in the order it gets there: its branch, pull request, review and
 *  tests, each marked done, current or still to come. */
export function TaskDevelopment({ steps, menus }: Props) {
  if (steps.length === 0) return null
  return (
    <TaskPanelSection title="Development">
      <Box as="ol" listStyleType="none" pt="xs">
        {steps.map((step, index) => (
          <DevelopmentStepRow key={step.key} step={step} menu={menus[step.key]} isLast={index === steps.length - 1} />
        ))}
      </Box>
    </TaskPanelSection>
  )
}
