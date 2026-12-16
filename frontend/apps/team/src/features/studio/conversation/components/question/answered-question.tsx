import type { AskedItem } from '@blacksmith/common'
import { ChatCardRow, Flex, Text } from '@blacksmith/ui-kit'
import { answeredLabels } from '../../utils/answered-labels'
import { ChoiceMark } from './choice-mark'
import { OptionRow } from './option-row'

interface Props {
  item: AskedItem
  /** What it was answered with; empty when it was not. */
  answer: string
  notes: string
}

/** One question once it is settled: a tick on what was chosen, their own words and their note under it. */
export function AnsweredQuestion({ item, answer, notes }: Props) {
  const { chosen, own } = answeredLabels(item, answer)
  return (
    <Flex direction="column">
      {item.options.map((option) => {
        const isChosen = chosen.includes(option.label)
        return (
          <OptionRow
            key={option.label}
            option={option}
            control={<ChoiceMark isChosen={isChosen} />}
            isPickable={false}
            isLit={isChosen}
            isFaded={answer !== '' && !isChosen}
          />
        )
      })}
      {(own || notes) && (
        <ChatCardRow>
          <Flex direction="column" gap="2px">
            {own && (
              <Text fontSize="12.5px" color="ink">
                You answered: {own}
              </Text>
            )}
            {notes && (
              <Text fontSize="12.5px" color="ink.muted">
                Note: {notes}
              </Text>
            )}
          </Flex>
        </ChatCardRow>
      )}
    </Flex>
  )
}
