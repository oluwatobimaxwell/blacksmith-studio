'use client'

import { HStack, type StackProps } from '@chakra-ui/react'
import { GLASS_PROPS } from '@/lib/glass'

/** A dark, frosted pill that floats over a wallpaper: the hero's tabs, and the chip that names who does the work. */
export function GlassPill(props: StackProps) {
  return <HStack {...GLASS_PROPS} borderRadius="full" {...props} />
}
