import { Text as ChakraText, type TextProps as ChakraTextProps } from '@chakra-ui/react'
import { forwardRef } from 'react'

export type TextVariant = 'body' | 'prose' | 'lede' | 'muted' | 'mono' | 'eyebrow'

export interface TextProps extends Omit<ChakraTextProps, 'variant'> {
  variant?: TextVariant
}

export const Text = forwardRef<HTMLParagraphElement, TextProps>(function Text(props, ref) {
  return <ChakraText ref={ref} {...props} />
})
