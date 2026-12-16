import { Check, X } from 'lucide-react'
import { Flex } from '@chakra-ui/react'
import { IconButton, Tooltip } from '@blacksmith/ui-kit'
import type { QaCase } from '@blacksmith/api'
import { useQaVerdict } from './hooks/use-qa-verdict'
import type { QaCaseActions } from './hooks/use-qa-case-actions'
import { QaMarkDrawer } from './qa-mark-drawer'
import { markButtonTone } from './utils'

interface Props {
  actions: QaCaseActions
  qaCase: QaCase
}

/** Pass or fail from the row, as one joined control: only the standing answer is coloured. Passed is one click and
 *  pressed again clears it; failed opens a drawer for what went wrong. */
export function QaMarkActions({ actions, qaCase }: Props) {
  const { isPassed, isFailed, isMarking, togglePass, failing } = useQaVerdict(actions, qaCase)

  return (
    <Flex
      align="center"
      flexShrink={0}
      p="2px"
      gap="2px"
      borderRadius="full"
      borderWidth="1px"
      borderColor="border.subtle"
      bg="surface.canvas"
      onClick={(event) => event.stopPropagation()}
    >
      <Tooltip label={isPassed ? 'Clear the pass' : 'Passed'}>
        <IconButton
          size="xs"
          variant="ghost"
          {...markButtonTone('success', isPassed)}
          icon={<Check size={13} aria-hidden />}
          aria-label="Passed"
          aria-pressed={isPassed}
          onClick={togglePass}
          isDisabled={isMarking}
        />
      </Tooltip>
      <Tooltip label="Failed">
        <IconButton
          size="xs"
          variant="ghost"
          {...markButtonTone('danger', isFailed)}
          icon={<X size={13} aria-hidden />}
          aria-label="Failed"
          aria-pressed={isFailed}
          onClick={failing.open}
          isDisabled={isMarking}
        />
      </Tooltip>
      <QaMarkDrawer drawer={failing} qaCase={qaCase} />
    </Flex>
  )
}
