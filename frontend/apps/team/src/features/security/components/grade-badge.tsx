import { Center } from '@chakra-ui/react'
import { Text, Tooltip } from '@blacksmith/ui-kit'
import { tokenAt } from '@blacksmith/ui-kit/theme'
import type { PostureGrade } from '../utils'

/** The grade as a small ring in its colour, why it is that grade on hover. */
export function GradeBadge({ grade }: { grade: PostureGrade }) {
  return (
    <Tooltip label={`${grade.reason}. ${grade.next}`} openDelay={200}>
      <Center
        boxSize="40px"
        flexShrink={0}
        borderRadius="full"
        borderWidth="2px"
        borderColor={grade.tone}
        bg={tokenAt(grade.tone, 12)}
        role="img"
        aria-label={`Security grade ${grade.letter}`}
        tabIndex={0}
      >
        <Text as="span" fontSize="17px" fontWeight={700} color={grade.tone} aria-hidden>
          {grade.letter}
        </Text>
      </Center>
    </Tooltip>
  )
}
