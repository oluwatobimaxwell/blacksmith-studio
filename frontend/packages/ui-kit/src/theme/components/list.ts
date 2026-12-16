import { listAnatomy } from '@chakra-ui/anatomy'
import { createMultiStyleConfigHelpers } from '@chakra-ui/react'

const { definePartsStyle, defineMultiStyleConfig } = createMultiStyleConfigHelpers(listAnatomy.keys)

const baseStyle = definePartsStyle({
  container: {
    fontFamily: 'body',
    color: 'ink.subtle',
    fontSize: '14px',
  },
  item: {
    lineHeight: 'relaxed',
  },
  icon: {
    color: 'accent',
  },
})

export const List = defineMultiStyleConfig({ baseStyle })
