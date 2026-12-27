import type { LucideIcon } from 'lucide-react'
import { Flex, Text } from '@blacksmith/ui-kit'

interface Props {
  icon: LucideIcon
  label: string
  tone: 'success' | 'danger'
  isChosen: boolean
  isDisabled: boolean
  onChoose: () => void
}

/** One answer to "did it do what it should?": a plain button, in its colour once it is the answer. */
export function QaVerdictChoice({ icon: Icon, label, tone, isChosen, isDisabled, onChoose }: Props) {
  return (
    <Flex
      as="button"
      type="button"
      aria-pressed={isChosen}
      onClick={onChoose}
      disabled={isDisabled}
      flex={1}
      align="center"
      justify="center"
      gap="xs"
      h="36px"
      px="md"
      borderRadius="md"
      borderWidth="1px"
      borderColor={isChosen ? tone : 'border.subtle'}
      color={isChosen ? tone : 'ink.muted'}
      transition="border-color 0.12s ease, color 0.12s ease, background 0.12s ease"
      cursor={isDisabled ? 'default' : 'pointer'}
      opacity={isDisabled && !isChosen ? 0.6 : 1}
      _hover={isDisabled ? undefined : { bg: 'surface.hover', color: isChosen ? tone : 'ink' }}
      _focusVisible={{ outline: '2px solid', outlineColor: tone, outlineOffset: '2px' }}
    >
      <Icon size={15} aria-hidden />
      <Text as="span" fontSize="14px" fontWeight={500} color="inherit">
        {label}
      </Text>
    </Flex>
  )
}
