import { ThumbsDown, ThumbsUp } from 'lucide-react'
import { Flex, Text } from '@blacksmith/ui-kit'
import type { QaCase } from '@blacksmith/api'
import { useQaVerdict } from './hooks/use-qa-verdict'
import type { QaCaseActions } from './hooks/use-qa-case-actions'
import { QaMarkDrawer } from './qa-mark-drawer'
import { QaVerdictChoice } from './qa-verdict-choice'
import { qaVerdictHint } from './utils'

/** The decision the panel is for, under the title: two answers, side by side. Choosing the standing pass again clears
 *  it; a failure asks what went wrong. */
export function QaVerdict({ actions, qaCase }: { actions: QaCaseActions; qaCase: QaCase }) {
  const verdict = useQaVerdict(actions, qaCase)
  const hint = qaVerdictHint(verdict)

  return (
    <Flex direction="column" gap="sm">
      <Text fontSize="14px" color="ink">
        Did it do what it should?
      </Text>
      <Flex gap="sm">
        <QaVerdictChoice
          icon={ThumbsUp}
          label={verdict.isPassed ? 'Passed' : 'It works'}
          tone="success"
          isChosen={verdict.isPassed}
          isDisabled={verdict.isMarking}
          onChoose={verdict.togglePass}
        />
        <QaVerdictChoice
          icon={ThumbsDown}
          label={verdict.isFailed ? 'Failed' : "It doesn't"}
          tone="danger"
          isChosen={verdict.isFailed}
          isDisabled={verdict.isMarking}
          onChoose={verdict.failing.open}
        />
      </Flex>
      {hint && (
        <Text fontSize="13px" color="ink.faint">
          {hint}
        </Text>
      )}
      <QaMarkDrawer drawer={verdict.failing} qaCase={qaCase} />
    </Flex>
  )
}
