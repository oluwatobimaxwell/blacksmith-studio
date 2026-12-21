import { defineStyleConfig } from '@chakra-ui/react'
import { Heading as forge } from '../../forge/components/heading'

/** Forge's headings, with the page title (`xl`) at 24px. */
export const Heading = defineStyleConfig({
  ...forge,
  sizes: { ...forge.sizes, xl: { fontSize: '24px', letterSpacing: '-0.02em', lineHeight: '1.2' } },
})
