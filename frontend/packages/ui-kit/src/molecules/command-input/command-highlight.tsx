import type { BoxProps } from '@chakra-ui/react'
import { Box } from '@chakra-ui/react'
import type { MouseEvent } from 'react'
import { Tooltip } from '../../atoms/tooltip'
import { CommandCard } from './command-card'
import type { LeadingCommand } from './leading-command'

interface Props extends Omit<BoxProps, 'children'> {
  value: string
  command: LeadingCommand
  /** How far the field under it is scrolled, so the text drawn here stays on its own. */
  scroll: { top: number; left: number }
  /** Puts the caret back in the field when the highlighted command is pressed. */
  onPress: () => void
}

/** A field's text drawn over it, its leading command highlighted and telling what it does on hover. Laid over a field
 *  whose own text is transparent, in the field's own font, padding and wrapping, which the caller passes. */
export function CommandHighlight({ value, command, scroll, onPress, ...typography }: Props) {
  return (
    <Box aria-hidden position="absolute" inset={0} overflow="hidden" pointerEvents="none" color="ink" {...typography}>
      <Box transform={`translate(${-scroll.left}px, ${-scroll.top}px)`}>
        <Tooltip
          label={<CommandCard command={command} />}
          placement="top-start"
          openDelay={200}
          gutter={10}
          bg="surface.raised"
          color="ink"
          border="1px solid"
          borderColor="border"
          borderRadius="lg"
          boxShadow="lg"
          px="md"
          py="sm"
          maxW="320px"
        >
          <Box
            as="span"
            pointerEvents="auto"
            cursor="text"
            color="brand"
            borderRadius="sm"
            transition="background 120ms ease, box-shadow 120ms ease"
            _hover={{ bg: 'brand.soft', boxShadow: '0 0 0 2px var(--chakra-colors-brand-soft)' }}
            onMouseDown={(event: MouseEvent) => {
              event.preventDefault()
              onPress()
            }}
          >
            {command.text}
          </Box>
        </Tooltip>
        {value.slice(command.text.length)}
      </Box>
    </Box>
  )
}
