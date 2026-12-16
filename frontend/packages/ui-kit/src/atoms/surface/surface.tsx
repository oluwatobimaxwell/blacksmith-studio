import { Box, forwardRef, useStyleConfig, type BoxProps } from '@chakra-ui/react'

export type SurfaceTone = 'paper' | 'subtle' | 'accent'
export type SurfaceSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl'

export interface SurfaceProps extends BoxProps {
  tone?: SurfaceTone
  size?: SurfaceSize
}

/**
 * Brand-correct surface treatment in one component.
 * Wraps any layout primitive (Box / Grid / Flex / section / etc. via `as`)
 * with the system's card-style bg + border + radius + shadow + padding,
 * from the theme's `Surface` config.
 *
 * Pick a size (xs–xl) to scale the recipe; tone shifts the palette.
 * Individual props (boxShadow, borderRadius, p, px, py) override the recipe.
 * Polymorphic via Chakra's `forwardRef`, so `as={Link} to=…` and
 * `as="button" type=…` type-check.
 */
export const Surface = forwardRef<SurfaceProps, 'div'>(function Surface(
  { tone = 'paper', size = 'md', children, ...rest },
  ref,
) {
  const styles = useStyleConfig('Surface', { variant: tone, size })
  return (
    <Box ref={ref} __css={styles} {...rest}>
      {children}
    </Box>
  )
})
