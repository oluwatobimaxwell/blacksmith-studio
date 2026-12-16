import { Box, HStack, type StackProps } from '@chakra-ui/react'
import { type ReactNode } from 'react'

export interface MetaRowProps extends Omit<StackProps, 'children'> {
  items: ReactNode[]
}

/**
 * A row of facts separated by dots, wrapping when it runs out of room.
 *
 * Each separator travels with the item it precedes. As loose siblings
 * they could break apart at a wrap, leaving a dot stranded at the end
 * of a line with nothing after it — which reads as a rendering fault
 * rather than as punctuation.
 */
export function MetaRow({ items, gap = 'md', ...rest }: MetaRowProps) {
  return (
    <HStack
      as="div"
      gap={gap}
      fontFamily="mono"
      fontSize="11px"
      color="ink.muted"
      fontWeight={500}
      flexWrap="wrap"
      {...rest}
    >
      {items.map((item, i) => (
        <HStack key={i} as="span" gap={gap} minW={0}>
          {i > 0 && <Box w="3px" h="3px" bg="ink.faint" borderRadius="full" flexShrink={0} />}
          <Box minW={0}>{item}</Box>
        </HStack>
      ))}
    </HStack>
  )
}
