import { Flex, Text } from '@blacksmith/ui-kit'
import { ChoiceMark } from './question/choice-mark'

/** The answer a click on a question's option sent, as the option it chose, ticked, rather than "I choose: …". */
export function ChosenAnswer({ label }: { label: string }) {
  return (
    <Flex as="span" display="inline-flex" align="center" gap="sm" verticalAlign="middle">
      <ChoiceMark isChosen />
      <Text as="span" color="inherit" fontWeight={500}>
        {label}
      </Text>
    </Flex>
  )
}
