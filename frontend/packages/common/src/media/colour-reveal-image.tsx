import { useState, type ReactNode } from 'react'
import { Box, type BoxProps } from '@chakra-ui/react'
import { Text } from '@blacksmith/ui-kit'

export interface ColourRevealImageProps extends Omit<BoxProps, 'children'> {
  /** Ignored when `children` supplies its own image element. */
  src?: string
  /** Empty for decoration, which is what most of these are. */
  alt?: string
  /** Width ÷ height. Ignored when `fillHeight` is set. */
  ratio?: number
  /**
   * Take the parent's height instead of holding a ratio, for an image
   * bled to the edge of a panel or matching the column beside it.
   *
   * Not called `fill`: that is already a Chakra style prop (SVG fill
   * colour) and `BoxProps` wins the collision.
   */
  fillHeight?: boolean
  /** Photographer credit, bottom-left. Pexels asks for attribution. */
  credit?: string
  showCredit?: boolean
  /** Above-the-fold images should not lazy-load. */
  loading?: 'eager' | 'lazy'
  /**
   * Fade the frame in as it decodes. Worth it where several land at
   * once and would otherwise snap in one after another; unnecessary
   * for a single image the reader is already looking at.
   */
  fadeInOnLoad?: boolean
  /**
   * Render the image element yourself, e.g. `next/image` with `fill`.
   * The reveal, the ratio box and the credit behave the same either
   * way; only the thing being revealed changes.
   */
  children?: ReactNode
}

/**
 * A photograph that sits in greyscale until you point at it.
 *
 * The product is monochrome by design: kit tokens, one accent, no
 * decoration that is not carrying information. A full-colour
 * photograph dropped into that is louder than anything else on the
 * page and pulls the eye off the argument. Desaturated it behaves like
 * a texture; on hover it becomes a photograph again, which makes the
 * colour feel earned rather than applied.
 *
 * `filter` is animated rather than swapped, and paired with a slight
 * scale so the transition reads as the image waking up rather than a
 * stylesheet toggling. `will-change` is deliberately absent: promoting
 * every photograph on a page to its own layer costs more than the
 * animation saves.
 *
 * Respects `prefers-reduced-motion`: the colour still resolves, the
 * movement does not.
 *
 * Note that a touch device has no hover, so these stay grey there.
 * That is the intended resting state rather than a degraded one, which
 * is why there is no tap-to-reveal: a photograph that reacts to being
 * touched reads as a control that does nothing.
 */
export function ColourRevealImage({
  src,
  alt = '',
  ratio,
  fillHeight = false,
  credit,
  showCredit = true,
  loading = 'lazy',
  fadeInOnLoad = false,
  children,
  ...rest
}: ColourRevealImageProps) {
  const [loaded, setLoaded] = useState(false)
  const hidden = fadeInOnLoad && !loaded

  return (
    <Box
      role="group"
      position="relative"
      overflow="hidden"
      borderRadius="xl"
      bg="surface.subtle"
      {...(fillHeight ? { h: 'full', minH: '100%' } : ratio ? { sx: { aspectRatio: String(ratio) } } : {})}
      {...rest}
    >
      <Box
        position="absolute"
        inset={0}
        opacity={hidden ? 0 : 1}
        sx={{
          filter: 'grayscale(1) contrast(1.04)',
          transform: 'scale(1.015)',
          transition: 'filter 600ms ease, transform 600ms ease, opacity 500ms ease-out',
          '@media (prefers-reduced-motion: reduce)': {
            transition: 'filter 600ms ease, opacity 500ms ease-out',
            transform: 'none',
          },
        }}
        _groupHover={{
          filter: 'grayscale(0) contrast(1)',
          transform: 'scale(1)',
        }}
      >
        {children ?? (
          <Box
            as="img"
            src={src}
            alt={alt}
            loading={loading}
            decoding="async"
            onLoad={() => setLoaded(true)}
            w="full"
            h="full"
            objectFit="cover"
            display="block"
          />
        )}
      </Box>

      {showCredit && credit && (
        <Text
          as="span"
          position="absolute"
          left="md"
          bottom="md"
          variant="mono"
          fontSize="9px"
          textTransform="uppercase"
          letterSpacing="0.16em"
          color="whiteAlpha.700"
          opacity={0}
          transition="opacity 400ms ease"
          _groupHover={{ opacity: 1 }}
          pointerEvents="none"
        >
          {credit}
        </Text>
      )}
    </Box>
  )
}
