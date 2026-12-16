import { HStack } from '@chakra-ui/react'
import { Text } from '@blacksmith/ui-kit'
import type { WhiteboardTipState } from '../hooks/use-whiteboard-tip'

/** "Tip: ask the agent to …", which asks it when clicked; read only where nobody can be asked. */
export function WhiteboardTipLine({ tip }: { tip: WhiteboardTipState }) {
  return (
    <HStack
      as="button"
      type="button"
      disabled={!tip.canAsk}
      onClick={tip.ask}
      spacing="sm"
      align="baseline"
      color="ink.faint"
      pointerEvents={tip.canAsk ? 'auto' : 'none'}
      cursor={tip.canAsk ? 'pointer' : 'default'}
      borderRadius="md"
      px="xs"
      transition="color 0.15s ease"
      _hover={{ color: 'ink.muted' }}
      _focusVisible={{ outline: '2px solid var(--chakra-colors-accent)', outlineOffset: '2px' }}
    >
      <Text as="span" fontSize="11px" fontWeight={600} letterSpacing="wider" textTransform="uppercase" color="inherit">
        Tip
      </Text>
      <Text as="span" fontSize="17px" color="inherit">
        {tip.canAsk ? `Ask the agent to ${tip.tip.tip}` : 'Draw with the tools below'}
      </Text>
    </HStack>
  )
}
