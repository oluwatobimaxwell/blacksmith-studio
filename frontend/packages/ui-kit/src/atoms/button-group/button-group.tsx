import {
  ButtonGroup as ChakraButtonGroup,
  forwardRef,
  type ButtonGroupProps as ChakraButtonGroupProps,
} from '@chakra-ui/react'

export interface ButtonGroupProps extends Omit<ChakraButtonGroupProps, 'variant' | 'colorScheme' | 'size'> {}

/**
 * Buttons side by side. `isAttached` joins them into one capsule: the
 * inner corners square off and neighbouring borders overlap, so a
 * bordered variant shows one hairline between them rather than two.
 */
export const ButtonGroup = forwardRef<ButtonGroupProps, 'div'>(function ButtonGroup({ isAttached, sx, ...rest }, ref) {
  return (
    <ChakraButtonGroup
      ref={ref}
      isAttached={isAttached}
      spacing={isAttached ? 0 : 'xs'}
      sx={isAttached ? { '& > * + *': { marginInlineStart: '-1px' }, ...sx } : sx}
      {...rest}
    />
  )
})
