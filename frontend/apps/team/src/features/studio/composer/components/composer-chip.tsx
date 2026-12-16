import type { ReactNode } from 'react'
import { Box } from '@chakra-ui/react'
import { X } from 'lucide-react'
import { Flex, Tooltip } from '@blacksmith/ui-kit'

interface Props {
  /** Said in full on hover. */
  tooltip: string
  /** Takes it off the message; left out where it cannot be. */
  onRemove?: () => void
  removeLabel?: string
  children: ReactNode
}

/** Something waiting to go with the next message, as a chip above the box: what it is, and a cross to take it off. */
export function ComposerChip({ tooltip, onRemove, removeLabel, children }: Props) {
  return (
    <Tooltip label={tooltip} openDelay={400} placement="top">
      <Flex
        align="center"
        gap="xs"
        h="26px"
        pl="sm"
        pr={onRemove ? 'xs' : 'sm'}
        maxW="260px"
        borderRadius="md"
        border="1px solid"
        borderColor="border.subtle"
        bg="surface.subtle"
        color="ink.muted"
      >
        {children}
        {onRemove && (
          <Box
            as="button"
            type="button"
            aria-label={removeLabel}
            onClick={onRemove}
            display="flex"
            alignItems="center"
            justifyContent="center"
            w="18px"
            h="18px"
            borderRadius="sm"
            color="ink.faint"
            flexShrink={0}
            _hover={{ bg: 'surface.raised', color: 'ink' }}
            _focusVisible={{ outline: 'none', boxShadow: 'ring' }}
          >
            <X size={12} aria-hidden />
          </Box>
        )}
      </Flex>
    </Tooltip>
  )
}
