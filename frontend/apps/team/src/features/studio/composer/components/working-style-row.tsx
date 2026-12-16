import { Check } from 'lucide-react'
import { Box } from '@chakra-ui/react'
import { Flex, Text } from '@blacksmith/ui-kit'
import type { WorkingStyleOption } from '../../screen/utils/working-styles'

interface Props {
  style: WorkingStyleOption
  isCurrent: boolean
  onPick: () => void
}

/** One way of working in the style menu: its name and what it means, ticked when it is yours. */
export function WorkingStyleRow({ style, isCurrent, onPick }: Props) {
  const Icon = style.icon
  return (
    <Box
      as="button"
      type="button"
      role="menuitemradio"
      aria-checked={isCurrent}
      onClick={onPick}
      display="flex"
      alignItems="flex-start"
      gap="sm"
      w="full"
      px="sm"
      py="sm"
      borderRadius="md"
      textAlign="left"
      _hover={{ bg: 'surface.subtle' }}
      _focusVisible={{ outline: '2px solid', outlineColor: 'border.focus' }}
    >
      <Flex pt="2px" color={isCurrent ? 'ink' : 'ink.faint'} flexShrink={0}>
        <Icon size={14} aria-hidden />
      </Flex>
      <Flex direction="column" gap="1px" flex={1} minW={0}>
        <Text fontSize="13px" fontWeight={isCurrent ? 600 : 500} color="ink">
          {style.label}
        </Text>
        <Text fontSize="12px" color="ink.muted" lineHeight="1.45">
          {style.description}
        </Text>
      </Flex>
      {isCurrent && (
        <Flex pt="2px" color="brand" flexShrink={0}>
          <Check size={14} aria-hidden />
        </Flex>
      )}
    </Box>
  )
}
