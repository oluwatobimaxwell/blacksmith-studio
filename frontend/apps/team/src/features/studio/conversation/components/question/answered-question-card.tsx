import type { AskedQuestion, QuestionAnswer } from '@blacksmith/common'
import { ChatCard, ChatCardNotice, ChatCardStatus, Flex } from '@blacksmith/ui-kit'
import { useQuestionCarousel } from '../../hooks/use-question-carousel'
import { AnsweredQuestion } from './answered-question'
import { QuestionHeading } from './question-heading'
import { QuestionPager } from './question-pager'

interface Props {
  question: AskedQuestion
  /** Null while nobody has answered, on a reply that ended first. */
  answer: QuestionAnswer | null
}

/** Questions the teammate asked, once they are settled, one at a time: what each was answered with, or that they
 *  were skipped. */
export function AnsweredQuestionCard({ question, answer }: Props) {
  const carousel = useQuestionCarousel(question.questions.length)
  const item = question.questions[carousel.index]
  if (!item) return null

  return (
    <ChatCard
      notice={answer && !answer.isSkipped ? <ChatCardNotice label="Answered" intent="success" /> : null}
      title={<QuestionHeading item={item} />}
      status={
        <Flex align="center" gap="sm">
          {answer?.isSkipped && <ChatCardStatus label="Skipped" />}
          {carousel.count > 1 && <QuestionPager carousel={carousel} />}
        </Flex>
      }
    >
      <AnsweredQuestion
        item={item}
        answer={answer?.answers[item.question] ?? ''}
        notes={answer?.notes[item.question] ?? ''}
      />
    </ChatCard>
  )
}
