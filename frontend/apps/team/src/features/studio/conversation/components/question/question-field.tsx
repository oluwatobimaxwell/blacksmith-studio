import { Box } from '@chakra-ui/react'
import type { AskedItem } from '@blacksmith/common'
import { CheckboxGroup, ChatCardRow, Flex, Input, RadioGroup } from '@blacksmith/ui-kit'
import type { QuestionForm } from '../../hooks/use-question-form'
import { OTHER_OPTION } from '../../utils/other-option'
import { OptionPreview } from './option-preview'
import { OptionRow } from './option-row'
import { OtherRow } from './other-row'
import { QuestionControl } from './question-control'

interface Props {
  item: AskedItem
  form: QuestionForm
}

/** One question being answered: its options as radios, or checkboxes when it takes several, then Other for their own
 *  words, the preview of the option picked, and a note. */
export function QuestionField({ item, form }: Props) {
  const draft = form.draftOf(item.question)
  const values = [...draft.picked, ...(draft.isOther ? [OTHER_OPTION] : [])]
  const rows = (
    <Flex direction="column">
      {item.options.map((option) => (
        <OptionRow
          key={option.label}
          option={option}
          control={<QuestionControl value={option.label} isMulti={item.isMulti} />}
          isPickable
          isLit={draft.picked.includes(option.label)}
        />
      ))}
      <OtherRow control={<QuestionControl value={OTHER_OPTION} isMulti={item.isMulti} />} isLit={draft.isOther} />
    </Flex>
  )
  const preview = item.isMulti ? '' : (item.options.find((option) => option.label === draft.picked[0])?.preview ?? '')

  return (
    <Flex direction="column">
      {item.isMulti ? (
        <CheckboxGroup value={values} onChange={(next) => form.pickMany(item.question, next.map(String))}>
          {rows}
        </CheckboxGroup>
      ) : (
        <RadioGroup
          value={values[0] ?? ''}
          onChange={(next) => form.pickOne(item.question, next)}
          aria-label={item.question}
        >
          {rows}
        </RadioGroup>
      )}
      <ChatCardRow>
        <Flex direction="column" gap="sm">
          {draft.isOther && (
            <Input
              size="sm"
              autoFocus
              value={draft.other}
              placeholder="Say what you would do instead"
              aria-label="Your own answer"
              onChange={(event) => form.writeOther(item.question, event.target.value)}
            />
          )}
          {preview && (
            <Box>
              <OptionPreview preview={preview} maxH="260px" />
            </Box>
          )}
          <Input
            size="sm"
            variant="filled"
            value={draft.notes}
            placeholder="Add a note (optional)"
            aria-label="Note"
            onChange={(event) => form.writeNotes(item.question, event.target.value)}
          />
        </Flex>
      </ChatCardRow>
    </Flex>
  )
}
