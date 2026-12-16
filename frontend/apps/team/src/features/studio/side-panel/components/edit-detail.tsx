import { Flex } from '@chakra-ui/react'
import { Text } from '@blacksmith/ui-kit'
import { timeOfDay } from '../../utils/time-of-day'
import { type StudioBranch } from '../../utils/studio-branch'
import type { PanelSelection } from '../hooks/use-side-panel'
import { StepFileDiff } from './step-file-diff'

interface Props {
  work: StudioBranch
  selection: Extract<PanelSelection, { type: 'edit' }>
}

/** A change to one file: which, when, and the file as that edit left it. */
export function EditDetail({ work, selection }: Props) {
  const { step } = selection

  return (
    <Flex direction="column" gap="md">
      <Flex direction="column" gap="2px">
        <Text fontSize="14px" fontWeight={600} color="ink">
          {step.action} {step.target?.name}
        </Text>
        <Text fontFamily="mono" fontSize="11px" color="ink.faint" wordBreak="break-all">
          {step.target?.full}
          {step.at && ` · ${timeOfDay(step.at)}`}
        </Text>
      </Flex>
      <StepFileDiff work={work} step={step} isRunLive={Boolean(selection.isRunLive)} />
    </Flex>
  )
}
