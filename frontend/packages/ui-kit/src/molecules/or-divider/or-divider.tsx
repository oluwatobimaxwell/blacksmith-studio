import { Box, HStack, type StackProps } from '@chakra-ui/react'
import { type ReactNode } from 'react'
import { Divider } from '../../atoms/divider'

export interface OrDividerProps extends Omit<StackProps, 'children'> {
  /** Text shown between the two rule segments. Defaults to "or". */
  label?: ReactNode
}

/**
 * A horizontal rule with a centered label — typical "─── or ───" form-section
 * separator. Composed from the kit's `Divider`; used in auth flows
 * ("or continue with"), import dialogs, etc.
 */
export function OrDivider({ label = 'or', ...rest }: OrDividerProps) {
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
      <Box as="span" fontSize="11px" fontWeight={500} textTransform="uppercase" letterSpacing="wider" color="ink.muted">
        {label}
      </Box>
      <Divider flex={1} aria-hidden="true" />
    </HStack>
  )
}
