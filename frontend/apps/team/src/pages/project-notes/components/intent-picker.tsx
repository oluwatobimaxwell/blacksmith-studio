import { Flex } from '@chakra-ui/react'
import { Text } from '@blacksmith/ui-kit'

export type NoteIntent = '' | 'bug' | 'refactor' | 'debt' | 'idea' | 'question'

interface IntentOption {
  value: Exclude<NoteIntent, ''>
  label: string
  /** Background when selected — uses the same tone families as the
   *  IntentBadge atom so add/view feel like one design language. */
  bg: string
  fg: string
}

const OPTIONS: IntentOption[] = [
  { value: 'bug', label: 'Bug', bg: 'danger.soft', fg: 'danger.text' },
  { value: 'refactor', label: 'Refactor', bg: 'warning.soft', fg: 'warning.text' },
  { value: 'debt', label: 'Tech debt', bg: 'warning.soft', fg: 'warning.text' },
  { value: 'idea', label: 'Idea', bg: 'accent.soft', fg: 'accent.text' },
  { value: 'question', label: 'Question', bg: 'surface.subtle', fg: 'ink.subtle' },
]

interface IntentPickerProps {
  value: NoteIntent
  onChange: (v: NoteIntent) => void
  isDisabled?: boolean
}

/**
 * Five intent pills the apprentice can toggle to tag a note. One
 * selection at a time; clicking the active pill clears it. Lives
 * directly under the textarea — no separate "Intent" label, the
 * chip identities do the work.
 */
export function IntentPicker({ value, onChange, isDisabled = false }: IntentPickerProps) {
  return (
    <Flex direction="column" gap="xs">
      <Text fontSize="11px" color="ink.muted" letterSpacing="0.04em" textTransform="uppercase" fontWeight={600}>
        What kind of note?
      </Text>
      <Flex gap="xs" wrap="wrap" role="radiogroup" aria-label="Note intent">
        {OPTIONS.map((option) => {
          const isSelected = value === option.value
          const toggle = () => {
            if (isDisabled) return
            onChange(isSelected ? '' : option.value)
          }
          return (
            <Flex
              key={option.value}
              as="button"
              type="button"
              role="radio"
              aria-checked={isSelected}
              onClick={toggle}
              align="center"
              px="md"
              h="28px"
              borderRadius="full"
              borderWidth="1px"
              borderColor={isSelected ? 'transparent' : 'border.subtle'}
              bg={isSelected ? option.bg : 'transparent'}
              color={isSelected ? option.fg : 'ink.muted'}
              cursor={isDisabled ? 'not-allowed' : 'pointer'}
              opacity={isDisabled ? 0.5 : 1}
              fontSize="12px"
              fontWeight={500}
              letterSpacing="0.005em"
              transition="background 0.14s ease, color 0.14s ease, border-color 0.14s ease"
              _hover={isDisabled ? undefined : isSelected ? {} : { borderColor: 'border', color: 'ink.subtle' }}
              _focusVisible={{
                outline: '2px solid',
                outlineColor: 'accent',
                outlineOffset: '2px',
              }}
            >
              {option.label}
            </Flex>
          )
        })}
      </Flex>
    </Flex>
  )
}
