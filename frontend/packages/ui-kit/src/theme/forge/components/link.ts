import { defineStyleConfig } from '@chakra-ui/react'
import { Link as classic } from '../../components/link'

/** Classic's link, in the green. */
export const Link = defineStyleConfig({
  baseStyle: {
    ...classic.baseStyle,
    color: 'brand',
    _hover: { ...classic.baseStyle?._hover, color: 'brand.hover' },
  },
})
