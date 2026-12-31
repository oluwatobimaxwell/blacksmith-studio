import type { ReactNode } from 'react'
import { Image } from '@chakra-ui/react'

interface Props {
  src: string
  /** Drawn instead when the logo does not load. */
  fallback: ReactNode
}

/** An app's own logo at the size its glyph is drawn in a tab, the launcher or a menu line, in place of the glyph; the
 *  glyph again should the logo not load. */
export function AppLogoGlyph({ src, fallback }: Props) {
  return (
    <Image
      src={src}
      alt=""
      boxSize="15px"
      borderRadius="3px"
      objectFit="cover"
      flexShrink={0}
      fallback={<>{fallback}</>}
      fallbackStrategy="onError"
    />
  )
}
