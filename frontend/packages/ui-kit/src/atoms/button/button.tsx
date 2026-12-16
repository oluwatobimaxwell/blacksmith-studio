import { Button as ChakraButton, forwardRef, type ButtonProps as ChakraButtonProps } from '@chakra-ui/react'

export type ButtonVariant = 'primary' | 'secondary' | 'soft' | 'subtle' | 'danger' | 'ghost' | 'link'
export type ButtonSize = 'xs' | 'sm' | 'md' | 'lg'

export interface ButtonProps extends Omit<ChakraButtonProps, 'variant' | 'colorScheme' | 'size'> {
  variant?: ButtonVariant
  size?: ButtonSize
}

/**
 * Polymorphic via Chakra's `forwardRef` rather than React's: that is
 * what carries the `as` target's own props through the type, so
 * `<Button as={Link} to="/settings">` is accepted and `to` is checked
 * against the router's `Link`. React's `forwardRef` pins the props to
 * `ButtonProps`, which rejects anything the target needs.
 */
export const Button = forwardRef<ButtonProps, 'button'>(function Button(props, ref) {
  return <ChakraButton ref={ref} {...props} />
})
