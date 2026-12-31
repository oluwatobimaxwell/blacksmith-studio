import { MessageCircleQuestion } from 'lucide-react'
import type { AskedQuestion, QuestionAnswer } from '@blacksmith/common'
import { ChatStep, Text } from '@blacksmith/ui-kit'
import { answeredLine } from '../../utils/answered-line'
import { AnsweredQuestion } from './answered-question'

interface Props {
  question: AskedQuestion
  /** Null while nobody has answered, on a reply that ended first. */
  answer: QuestionAnswer | null
}

/** Questions the teammate asked, once they are settled: a line each with what it was answered with; opened, its
 *  options with the chosen ones ticked, and their own words. */
export function AnsweredQuestionCard({ question, answer }: Props) {
  return (
    <>
      {question.questions.map((item) => {
        const answered = answer?.answers[item.question] ?? ''
        return (
          <ChatStep
            key={item.question}
            icon={MessageCircleQuestion}
            title={item.header || item.question}
            detail={
              <Text as="span" color="ink.muted">
                {answeredLine(item, answered, Boolean(answer?.isSkipped))}
              </Text>
            }
          >
            {item.header && (
              <Text fontSize="13px" color="ink">
                {item.question}
              </Text>
            )}
            <AnsweredQuestion item={item} answer={answered} notes={answer?.notes[item.question] ?? ''} />
          </ChatStep>
        )
      })}
    </>
  )
}
