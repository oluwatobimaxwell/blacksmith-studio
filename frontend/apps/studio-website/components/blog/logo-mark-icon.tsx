'use client'

import { StudioMark } from '@ui-kit/atoms'

/** The logo's own drawing leaves a margin round it, so it is set larger to stand as tall as an icon's lines. */
const LOGO_TO_ICON = 1.25

/** The Blacksmith Studio logo, in the colour around it, sized like a cover's icon so it can stand in for one. */
export function LogoMarkIcon({ size }: { size: number }) {
  return <StudioMark variant="mono" color="currentColor" boxSize={`${size * LOGO_TO_ICON}px`} />
}
