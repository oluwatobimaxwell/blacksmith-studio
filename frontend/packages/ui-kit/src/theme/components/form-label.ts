import { defineStyleConfig } from '@chakra-ui/react'

export const FormLabel = defineStyleConfig({
  baseStyle: {
    fontFamily: 'body',
    fontSize: '12px',
    fontWeight: 500,
    color: 'ink.subtle',
    letterSpacing: 'normal',
    mb: '6px',
    lineHeight: 'normal',
    _disabled: { opacity: 0.5 },

    '& > .chakra-form__required-indicator': {
      color: 'danger',
      ml: '4px',
    },
  },
})
