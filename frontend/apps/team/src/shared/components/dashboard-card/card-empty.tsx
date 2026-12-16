import type { ReactNode } from 'react'
import { Box } from '@chakra-ui/react'
import { EmptyStateIcon, Flex, Text } from '@blacksmith/ui-kit'

interface Props {
  icon: ReactNode
  /** Over the line, when the empty card has something to announce. */
  title?: string
  /** Nothing here is good news, such as nothing needing attention: the icon sits on a green tile. */
  isGood?: boolean
  children: string
}

/** A dashboard card with nothing to show: its icon over one line saying why, grey, or on a green tile when nothing
 *  here is good news. Fills the card, at least a chart's height, so a grid of cards keeps its shape. */
export function CardEmpty({ icon, title, isGood = false, children }: Props) {
  return (
    <Flex flex={1} minH="200px" direction="column" align="center" justify="center" gap="sm" textAlign="center" px="lg">
      {isGood ? (
        <EmptyStateIcon size="lg" bg="success.soft" color="success" mb="xs">
          {icon}
        </EmptyStateIcon>
      ) : (
        <Box
          color="ink.faint"
          opacity={0.6}
          lineHeight={0}
          aria-hidden
          sx={{ '& svg': { width: '28px', height: '28px', strokeWidth: 1.5 } }}
        >
          {icon}
        </Box>
      )}
      {title && (
        <Text fontSize="15px" fontWeight={600} color="ink">
          {title}
        </Text>
      )}
      <Text fontSize="13px" color={title ? 'ink.muted' : 'ink.faint'} maxW="280px">
        {children}
      </Text>
    </Flex>
  )
}
