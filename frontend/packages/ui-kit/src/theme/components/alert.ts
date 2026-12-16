import { alertAnatomy } from '@chakra-ui/anatomy'
import { createMultiStyleConfigHelpers } from '@chakra-ui/react'

const { definePartsStyle, defineMultiStyleConfig } = createMultiStyleConfigHelpers(alertAnatomy.keys)

const baseStyle = definePartsStyle({
  container: {
    borderRadius: 'md',
    border: '1px solid',
    fontFamily: 'body',
    px: '14px',
    py: '12px',
    alignItems: 'flex-start',
  },
  title: {
    fontWeight: 600,
    fontSize: '13px',
    lineHeight: 'normal',
    color: 'inherit',
    mr: 0,
    mb: 0,
  },
  description: {
    fontSize: '12.5px',
    lineHeight: 'normal',
    color: 'inherit',
    opacity: 0.9,
    display: 'block',
  },
  icon: {
    color: 'inherit',
    me: '10px',
    mt: '1px',
    flexShrink: 0,
  },
})

const variants = {
  info: definePartsStyle({
    container: {
      bg: 'accent.soft',
      borderColor: 'accent.line',
      color: 'accent.text',
    },
  }),
  success: definePartsStyle({
    container: {
      bg: 'success.soft',
      borderColor: 'success.line',
      color: 'success',
    },
  }),
  warning: definePartsStyle({
    container: {
      bg: 'warning.soft',
      borderColor: 'warning.line',
      color: 'warning',
    },
  }),
  danger: definePartsStyle({
    container: {
      bg: 'danger.soft',
      borderColor: 'danger.line',
      color: 'danger',
    },
  }),
}

export const Alert = defineMultiStyleConfig({
  baseStyle,
  variants,
  defaultProps: { variant: 'info' },
})
