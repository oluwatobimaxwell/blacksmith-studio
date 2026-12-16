import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Flex, IconButton, Text } from '@blacksmith/ui-kit'
import type { QuestionCarousel } from '../../hooks/use-question-carousel'

/** Back a question, which one of how many, on a question: at the card's header when it asked several. */
export function QuestionPager({ carousel }: { carousel: QuestionCarousel }) {
  const { index, count, go } = carousel
  return (
    <Flex align="center" gap="xs" flexShrink={0}>
      <IconButton
        aria-label="Previous question"
        icon={<ChevronLeft size={14} aria-hidden />}
        size="xs"
        variant="ghost"
        isDisabled={index <= 0}
        onClick={() => go(index - 1)}
      />
      <Text as="span" fontSize="12px" color="ink.muted" whiteSpace="nowrap" sx={{ fontVariantNumeric: 'tabular-nums' }}>
        {index + 1} of {count}
      </Text>
      <IconButton
        aria-label="Next question"
        icon={<ChevronRight size={14} aria-hidden />}
        size="xs"
        variant="ghost"
        isDisabled={index >= count - 1}
        onClick={() => go(index + 1)}
      />
    </Flex>
  )
}
