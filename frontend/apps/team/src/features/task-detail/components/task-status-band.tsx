import type { ReactNode } from 'react'
import { Avatar, Flex, Text } from '@blacksmith/ui-kit'
import { RunElapsed, RunStateLine } from '@/shared/components/run-drawer'
import type { NextStep, NextStepAction, SpeakerMark } from '../utils'
import { NextStepActions } from './next-step-actions'

interface Props {
  step: NextStep
  /** Whose words they are; none where nobody is saying them, such as a Flow stage waiting on a person. */
  speaker: SpeakerMark | null
  onRun: (action: NextStepAction) => void
  /** Under a hairline at its foot: another way forward, such as handing it to a teammate. */
  footer?: ReactNode
}

/** What to do next on the ticket, as a message from whoever is saying it: its mark and name, the step in a line
 *  and why under it, the teammate's run while one is going, and the way forward beneath. Amber when it is a hold not to
 *  miss or something went wrong on our side. */
export function TaskStatusBand({ step, speaker, onRun, footer }: Props) {
  const isMarked = step.isOurFault || Boolean(step.isAttention)
  const liveRun = step.liveRun
  return (
    <Flex
      as="section"
      aria-label="Next step"
      gap="md"
      p={{ base: 'md', md: 'lg' }}
      borderRadius="xl"
      borderWidth="1px"
      borderColor={isMarked ? 'warning.line' : 'border.subtle'}
      bg={isMarked ? 'warning.soft' : 'surface'}
    >
      {speaker && <Avatar size="sm" name={speaker.name} src={speaker.avatarUrl} flexShrink={0} />}
      <Flex direction="column" gap="xs" flex={1} minW={0}>
        <Flex align="baseline" gap="sm" minW={0}>
          {speaker && (
            <Text as="span" fontSize="13px" fontWeight={600} color="ink" noOfLines={1}>
              {speaker.name}
            </Text>
          )}
          <Text
            as="span"
            variant="eyebrow"
            fontSize="10px"
            color={isMarked ? 'warning' : 'brand'}
            ml="auto"
            flexShrink={0}
          >
            Next step
          </Text>
        </Flex>
        <Text as="h2" fontSize="16px" fontWeight={600} color="ink" lineHeight="1.35">
          {step.title}
        </Text>
        {step.body && (
          <Text fontSize="13.5px" color="ink.muted" lineHeight="1.6">
            {step.body}
          </Text>
        )}
        {liveRun && (
          <Flex align="center" gap="sm" pt="xs">
            <RunStateLine run={liveRun} />
            <RunElapsed since={liveRun.since} />
          </Flex>
        )}
        <NextStepActions step={step} onRun={onRun} />
        {footer}
      </Flex>
    </Flex>
  )
}
