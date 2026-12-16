import type { LucideIcon } from 'lucide-react'
import { Check } from 'lucide-react'
import { Box, Center } from '@chakra-ui/react'
import { Flex, Text } from '@blacksmith/ui-kit'

interface Props {
  icon: LucideIcon
  label: string
  hint: string
  tone: 'success' | 'danger'
  isChosen: boolean
  isDisabled: boolean
  onChoose: () => void
}

/** One answer to "did it do what it should?", as a card: tinted, ringed and ticked once it is the answer. */
export function QaVerdictChoice({ icon: Icon, label, hint, tone, isChosen, isDisabled, onChoose }: Props) {
  return (
    <Flex
      as="button"
      type="button"
      aria-pressed={isChosen}
      onClick={onChoose}
      disabled={isDisabled}
      position="relative"
      flex={1}
      direction="column"
      align="flex-start"
      gap="sm"
      p="md"
      textAlign="left"
      borderRadius="lg"
      borderWidth="1px"
      borderColor={isChosen ? tone : 'border.subtle'}
      bg={isChosen ? `${tone}.soft` : 'surface.paper'}
      boxShadow={isChosen ? `0 0 0 3px var(--chakra-colors-${tone}-soft)` : 'none'}
      transition="background 160ms ease, border-color 160ms ease, box-shadow 160ms ease, transform 120ms ease"
      cursor={isDisabled ? 'default' : 'pointer'}
      opacity={isDisabled && !isChosen ? 0.6 : 1}
      _hover={isDisabled ? undefined : { borderColor: isChosen ? tone : `${tone}.line`, bg: `${tone}.soft` }}
      _active={isDisabled ? undefined : { transform: 'scale(0.98)' }}
      _focusVisible={{ outline: '2px solid', outlineColor: tone, outlineOffset: '2px' }}
    >
      <Center
        boxSize="32px"
        borderRadius="full"
        bg={isChosen ? tone : `${tone}.soft`}
        color={isChosen ? 'surface.canvas' : tone}
      >
        <Icon size={16} strokeWidth={2.25} aria-hidden />
      </Center>
      <Box>
        <Text fontSize="13.5px" fontWeight={600} color={isChosen ? tone : 'ink'}>
          {label}
        </Text>
        <Text fontSize="12px" color="ink.muted" lineHeight="1.45">
          {hint}
        </Text>
      </Box>
      {isChosen && (
        <Center
          position="absolute"
          top="sm"
          right="sm"
          boxSize="18px"
          borderRadius="full"
          bg={tone}
          color="surface.canvas"
        >
          <Check size={11} strokeWidth={3} aria-hidden />
        </Center>
      )}
    </Flex>
  )
}
