import { Box, HStack } from '@chakra-ui/react'
import { MoreHorizontal } from 'lucide-react'
import type { ReactNode } from 'react'
import { IconButton } from '../../atoms/icon-button'
import { Popover, PopoverBody, PopoverContent, PopoverTrigger } from '../../atoms/popover'
import { overflowItems } from './overflow-items'
import { useOverflowItems } from './use-overflow-items'

export interface OverflowRowProps {
  /** Its items; one in an `OverflowItem` with `isPinned` stays in the row before the rest. */
  children: ReactNode
  /** Between items, in pixels. */
  gap?: number
  /** The button that holds what does not fit. */
  moreLabel?: string
}

/** A row on one line: the items that fit its width, in order, then a button that opens the rest beside each other. */
export function OverflowRow({ children, gap = 2, moreLabel = 'More' }: OverflowRowProps) {
  const items = overflowItems(children)
  const { rowRef, itemRefs, hidden } = useOverflowItems(items, gap)
  const behind = items.filter((item) => hidden.has(item.key))

  return (
    <HStack ref={rowRef} spacing={`${gap}px`} minW={0} w="full" overflow="hidden" flexWrap="nowrap">
      {items
        .filter((item) => !hidden.has(item.key))
        .map((item) => (
          <Box
            key={item.key}
            ref={(node: HTMLDivElement | null) => {
              if (node) itemRefs.current.set(item.key, node)
              else itemRefs.current.delete(item.key)
            }}
            flexShrink={0}
            display="flex"
            alignItems="center"
          >
            {item.node}
          </Box>
        ))}
      {behind.length > 0 && (
        <Popover placement="top-start" isLazy>
          <PopoverTrigger>
            <IconButton
              aria-label={moreLabel}
              icon={<MoreHorizontal size={16} />}
              variant="ghost"
              size="sm"
              borderRadius="lg"
              flexShrink={0}
            />
          </PopoverTrigger>
          <PopoverContent w="auto" maxW="calc(100vw - 32px)">
            <PopoverBody p="xs">
              <HStack spacing={`${gap}px`} flexWrap="wrap">
                {behind.map((item) => (
                  <Box key={item.key}>{item.node}</Box>
                ))}
              </HStack>
            </PopoverBody>
          </PopoverContent>
        </Popover>
      )}
    </HStack>
  )
}
