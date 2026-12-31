import { Box, Image } from '@chakra-ui/react'
import type { ReactNode } from 'react'
import { APP_MARK_SIZES, type AppMarkSize } from './app-mark-sizes'

interface Props {
  /** Its icon, shown on the brand's soft tile when it has no logo. */
  icon: ReactNode
  /** Its own logo, framed in a hairline tile. */
  logoUrl?: string
  /** Read aloud for a logo; none where its name is beside it. */
  label?: string
  size?: AppMarkSize
}

/** An app's mark: its logo in a hairline frame where it has one, else, or should the logo not load, its icon on the
 *  brand's soft tile. */
export function AppMark({ icon, logoUrl, label = '', size = 'md' }: Props) {
  const { box, radius, pad } = APP_MARK_SIZES[size]
  if (logoUrl) {
    return (
      <Box
        boxSize={box}
        p={pad}
        borderRadius={radius}
        border="1px solid"
        borderColor="border.subtle"
        bg="surface.paper"
        flexShrink={0}
      >
        <Image
          src={logoUrl}
          alt={label}
          boxSize="full"
          borderRadius="sm"
          objectFit="contain"
          fallback={<AppMark icon={icon} size={size} />}
          fallbackStrategy="onError"
        />
      </Box>
    )
  }
  return (
    <Box
      display="grid"
      placeItems="center"
      boxSize={box}
      borderRadius={radius}
      bg="brand.soft"
      color="brand"
      flexShrink={0}
      sx={size === 'lg' ? { svg: { width: '28px', height: '28px' } } : undefined}
    >
      {icon}
    </Box>
  )
}
