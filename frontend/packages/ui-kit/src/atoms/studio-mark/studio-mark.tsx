import { Box } from '@chakra-ui/react'
import { useId } from 'react'
import { PRODUCT_MARK_SIZES, type ProductMarkProps } from '../product-mark'

// Canonical geometry: ui-kit/brand/svg/studio-mark.svg, the agent's own face.
const PROMPT_PATH = 'M14 16.5 L21.5 24 L14 31.5'
const TILE_VIEW = '0 0 48 48'
/** The prompt alone, without the room the tile leaves round it. */
const PROMPT_VIEW = '9.5 10 28 28'
const CURSOR_GREEN = '#57d690'

/** Blacksmith Studio's logo: the agent's prompt on its green tile. `mono` is the prompt alone, in the colour round it. */
export function StudioMark({ size = 'md', variant = 'solid', ...rest }: ProductMarkProps) {
  const id = useId()
  const isMono = variant === 'mono'
  const tile = `${id}tile`
  const prompt = `${id}prompt`

  return (
    <Box
      as="svg"
      viewBox={isMono ? PROMPT_VIEW : TILE_VIEW}
      boxSize={PRODUCT_MARK_SIZES[size]}
      flexShrink={0}
      role="img"
      aria-label="Blacksmith Studio"
      color="ink"
      {...rest}
    >
      <title>Blacksmith Studio</title>
      {!isMono && (
        <>
          <defs>
            <linearGradient id={tile} x1="6" y1="0" x2="42" y2="48" gradientUnits="userSpaceOnUse">
              <stop offset="0" stopColor="#1d4d33" />
              <stop offset="1" stopColor="#0b1e14" />
            </linearGradient>
            <linearGradient id={prompt} x1="13" y1="15" x2="35" y2="33" gradientUnits="userSpaceOnUse">
              <stop offset="0" stopColor="#c6f8dc" />
              <stop offset="1" stopColor={CURSOR_GREEN} />
            </linearGradient>
          </defs>
          <rect width="48" height="48" rx="11" fill={`url(#${tile})`} />
        </>
      )}
      <path
        d={PROMPT_PATH}
        fill="none"
        stroke={isMono ? 'currentColor' : `url(#${prompt})`}
        strokeWidth="3.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <rect x="24.5" y="28.6" width="10" height="3.6" rx="1.8" fill={isMono ? 'currentColor' : CURSOR_GREEN} />
    </Box>
  )
}
