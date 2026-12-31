import { Box, HStack, type StackProps } from '@chakra-ui/react'
import { type ReactNode } from 'react'
import { Divider } from '../../atoms/divider'

export interface OrDividerProps extends Omit<StackProps, 'children'> {
  /** Text shown between the two rule segments. Defaults to "or". */
  label?: ReactNode
  /** The label in sentence case at body size, for pages that keep to one size of text. */
  isPlain?: boolean
}

/**
 * A horizontal rule with a centered label — typical "─── or ───" form-section
 * separator. Composed from the kit's `Divider`; used in auth flows
 * ("or continue with"), import dialogs, etc.
 */
export function OrDivider({ label = 'or', isPlain, ...rest }: OrDividerProps) {
  return (
    <HStack
      role="separator"
      aria-label={typeof label === 'string' ? label : undefined}
      gap="md"
      align="center"
      w="full"
      {...rest}
    >
      <Divider flex={1} aria-hidden="true" />
      <Box
        as="span"
        fontSize={isPlain ? 'sm' : '11px'}
        fontWeight={isPlain ? 400 : 500}
        textTransform={isPlain ? 'none' : 'uppercase'}
        letterSpacing={isPlain ? 'normal' : 'wider'}
        color="ink.muted"
      >
        {label}
      </Box>
      <Divider flex={1} aria-hidden="true" />
    </HStack>
  )
}
