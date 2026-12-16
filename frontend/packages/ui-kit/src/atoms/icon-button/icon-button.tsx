import {
  forwardRef,
  IconButton as ChakraIconButton,
  useTheme,
  type IconButtonProps as ChakraIconButtonProps,
} from '@chakra-ui/react'

export interface IconButtonProps extends ChakraIconButtonProps {}

/**
 * Square by construction, at every size.
 *
 * The `Button` theme sizes this inherits declare a height and a
 * horizontal padding and no width, so an icon button came out as wide
 * as its icon plus two paddings — always wider than it was tall. Every
 * round or square one in the app was therefore a lozenge, and the
 * places that noticed worked around it by hand with `boxSize` +
 * `minW` + `p={0}` at the call site.
 *
 * The side is the `Button` theme's height for the same size, read from
 * the active theme, so an icon button and a text button sitting
 * together line up in either theme.
 *
 * Polymorphic like `Button`, so `as="a"` with an `href` is a link that
 * looks like this.
 *
 * Explicit props rather than theme sizes, because Chakra resolves
 * `size` to the shared Button config — teaching that config about
 * icon-only buttons would change text buttons too.
 */
export const IconButton = forwardRef<IconButtonProps, 'button'>(
  // `md` mirrors the Button theme's own default, so naming it here
  // changes nothing except that a size-less icon button is square too.
  function IconButton({ size = 'md', ...rest }, ref) {
    // A responsive size has no single side to set; leave those to the
    // theme rather than picking one breakpoint's value for all of them.
    const theme = useTheme()
    const side: string | undefined = typeof size === 'string' ? theme.components?.Button?.sizes?.[size]?.h : undefined

    return (
      <ChakraIconButton
        ref={ref}
        size={size}
        {...(side ? { boxSize: side, minW: side, px: 0 } : {})}
        // After the geometry, so a caller that needs a different size
        // for one button still wins.
        {...rest}
      />
    )
  },
)
