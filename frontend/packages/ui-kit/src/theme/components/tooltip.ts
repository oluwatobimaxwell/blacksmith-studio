import { defineStyleConfig } from '@chakra-ui/react'

export const Tooltip = defineStyleConfig({
  baseStyle: {
    bg: 'ink',
    color: 'surface.canvas',
    fontFamily: 'body',
    fontSize: '11.5px',
    fontWeight: 500,
    px: '10px',
    py: '6px',
    borderRadius: 'sm',
    boxShadow: 'md',
    letterSpacing: 'normal',
    maxW: '280px',
    '--popper-arrow-bg': 'var(--chakra-colors-ink)',
    // The kit's Text sets its own colour, the tooltip's background: inside a tooltip it takes the tooltip's instead,
    // or rich content (a title and lines) reads as nothing. A quieter line dims with opacity.
    '& .chakra-text': { color: 'inherit' },
  },
})
