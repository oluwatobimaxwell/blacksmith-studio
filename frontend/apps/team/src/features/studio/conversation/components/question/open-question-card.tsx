import type { AskedQuestion } from '@blacksmith/common'
import { ChatCard, ChatCardAction, ChatCardNotice, ChatCardRow, Flex, Text } from '@blacksmith/ui-kit'
import { useQuestionCarousel } from '../../hooks/use-question-carousel'
import { useQuestionForm } from '../../hooks/use-question-form'
import { isSendKeys } from '../../utils/is-send-keys'
import { QuestionField } from './question-field'
import { QuestionHeading } from './question-heading'
import { QuestionPager } from './question-pager'
import { useQuestions } from './questions-context'
import { SendPill } from './send-pill'

interface Props {
  questionRef: string
  question: AskedQuestion
}

/** Questions the teammate's reply is waiting on, answered right here one at a time: Next moves on, and on the last,
 *  submitting hands the answers to the reply, which goes on with them; skipping tells it to go on without.
 *  ⌘/Ctrl+Enter does what the main button does. */
export function OpenQuestionCard({ questionRef, question }: Props) {
  const questions = useQuestions()
  const form = useQuestionForm(question, (body) => questions.answer(questionRef, body))
  const carousel = useQuestionCarousel(question.questions.length)
  const item = question.questions[carousel.index]
  const isSending = questions.isSending(questionRef)
  const advance = carousel.isLast ? form.submit : carousel.next
  const canAdvance = carousel.isLast ? form.canSubmit : Boolean(item && form.isAnswered(item.question))
  if (!item) return null

  return (
    <ChatCard
      notice={<ChatCardNotice label="Needs your input" />}
      title={<QuestionHeading item={item} />}
      status={carousel.count > 1 ? <QuestionPager carousel={carousel} /> : null}
      onKeyDown={(event) => {
        if (isSendKeys(event) && canAdvance) advance()
      }}
      footer={
        <Flex gap="xs">
          <ChatCardAction variant="subtle" isDisabled={isSending} onClick={() => questions.skip(questionRef)}>
            Skip
          </ChatCardAction>
          <SendPill
            label={carousel.isLast ? 'Submit answers' : 'Next'}
            isDisabled={!canAdvance}
            isSending={isSending}
            onSend={advance}
          />
        </Flex>
      }
    >
      <QuestionField key={item.question} item={item} form={form} />
      {questions.errorMessage && !isSending && (
        <ChatCardRow>
          <Text fontSize="12.5px" color="danger">
            {questions.errorMessage}
          </Text>
        </ChatCardRow>
      )}
    </ChatCard>
  )
}
