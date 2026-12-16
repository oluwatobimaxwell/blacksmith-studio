import { defineStyleConfig } from '@chakra-ui/react'

export const Spinner = defineStyleConfig({
  baseStyle: {
    color: 'accent',
    // A spinner is a fixed-size indicator, never a flexible box. As a
    // flex child next to a paragraph it would otherwise give up width
    // and spin as an oval — the size props are the only thing that
    // should decide how big it is.
    flexShrink: 0,
  },
})
