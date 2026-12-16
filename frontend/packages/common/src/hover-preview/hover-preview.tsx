import type { ReactNode } from 'react'
import { Box } from '@chakra-ui/react'
import { Popover, PopoverBody, PopoverContent, PopoverTrigger, Portal, type PopoverProps } from '@blacksmith/ui-kit'

interface Props {
  /** What the card is about, across its top. */
  header: ReactNode
  /** What it says, under the header. Scrolls when it runs long. */
  body: ReactNode
  /** The row that shows the card while it is rested on. */
  children: ReactNode
  placement?: PopoverProps['placement']
  /** The card's width, for previews with less to say. */
  width?: string
  /** How long the row is rested on before the card shows, in milliseconds. */
  openDelay?: number
}

/** A card that shows more of a row while it is rested on, before the
 *  row is opened. Waits a beat before showing, so moving the pointer
 *  across a list does not flash one card after another. Rendered in a
 *  portal, so a sidebar or panel that clips what overflows it cannot
 *  cut it off. */
export function HoverPreview({
  header,
  body,
  children,
  placement = 'bottom-start',
  width = '380px',
  openDelay = 450,
}: Props) {
  return (
    <Popover trigger="hover" placement={placement} openDelay={openDelay} closeDelay={120} isLazy gutter={6}>
      <PopoverTrigger>
        <Box>{children}</Box>
      </PopoverTrigger>
      <Portal>
        <PopoverContent w={width} maxW="calc(100vw - 32px)">
          <PopoverBody p="md">
            <Box mb="sm">{header}</Box>
            <Box maxH="280px" overflowY="auto" fontSize="13px" color="ink.muted">
              {body}
            </Box>
          </PopoverBody>
        </PopoverContent>
      </Portal>
    </Popover>
  )
}
