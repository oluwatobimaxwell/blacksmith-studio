import { Flex } from '@chakra-ui/react'
import { LiveDot, RecordFrame, Text } from '@blacksmith/ui-kit'
import { commandSelection } from '../utils/selection-for'
import { hasOutput, isFileChange, toolSummary } from '../utils/tool-summary'
import { type ToolStep } from '../../conversation/utils/timeline-types'
import type { PanelSelection } from '../hooks/use-side-panel'
import { useWorkClock } from '../hooks/use-work-clock'
import { PanelSection } from '@/shared/components/panel-section'
import { StepRow } from './step-row'

interface Props {
  selection: Extract<PanelSelection, { type: 'work' }>
  onOpen: (selection: PanelSelection) => void
}

/** A stretch of an agent's work in full: its activities, newest first, each change opening its
 *  file and each command what it wrote. */
export function WorkDetail({ selection, onOpen }: Props) {
  const { steps, isLive = false } = selection
  const clock = useWorkClock({ steps, isLive, startedAt: selection.startedAt })
  // Newest first, as it happens: the step under way is the one at the top.
  const newestFirst = [...steps].reverse()
  const opener = (step: ToolStep) => {
    if (isFileChange(step)) return () => onOpen({ type: 'edit', id: step.id, step, back: selection })
    if (hasOutput(step)) return () => onOpen(commandSelection(step, selection))
    return undefined
  }

  return (
    <Flex direction="column" gap="lg">
      <Flex direction="column" gap="2px">
        <Text fontSize="15px" fontWeight={600} color="ink" lineHeight="1.4">
          {toolSummary(steps)}
        </Text>
        <Flex align="center" gap="sm" fontSize="12px" color="ink.faint" sx={{ fontVariantNumeric: 'tabular-nums' }}>
          {isLive && <LiveDot intent="working" />}
          {isLive ? (
            <>
              <Text as="span" fontSize="12px" color="ink.muted">
                Running
              </Text>
              {clock.label && (
                <Text as="span" fontSize="12px" fontFamily="mono" color="ink">
                  {clock.label}
                </Text>
              )}
            </>
          ) : (
            <Text as="span" fontSize="12px" color="ink.faint">
              {steps.length} {steps.length === 1 ? 'step' : 'steps'}
              {clock.label && ` · ${clock.label}`}
            </Text>
          )}
        </Flex>
      </Flex>
      <PanelSection label="Activities">
        <RecordFrame>
          {newestFirst.map((step, index) => (
            <StepRow key={step.id} step={step} isActive={isLive && index === 0} onOpen={opener(step)} />
          ))}
        </RecordFrame>
      </PanelSection>
    </Flex>
  )
}
