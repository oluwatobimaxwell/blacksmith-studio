import type { IconButtonProps } from '@blacksmith/ui-kit'

/** How a toggle icon button is drawn: `strip`, small and square in a page's own strip; `bar`, round and the size of a
 *  studio rail's icons, for a studio's bar, spaced the way the rail spaces them. */
export type IconButtonLook = 'strip' | 'bar'

type LookProps = Pick<IconButtonProps, 'variant' | 'size' | 'borderRadius' | 'color' | 'bg' | '_hover'>

/** A toggle's button props in a look, pressed or not. Pressed in the bar, it sits on the rail's faint wash of the ink:
 *  plainly stronger than a hover, without a solid block. */
export function iconButtonLook(look: IconButtonLook, isPressed: boolean): LookProps {
  if (look === 'strip') return { variant: isPressed ? 'soft' : 'subtle', size: 'sm' }
  return {
    variant: 'ghost',
    size: 'md',
    borderRadius: 'full',
    color: isPressed ? 'ink' : 'ink.muted',
    bg: isPressed ? 'color-mix(in srgb, var(--chakra-colors-ink) 14%, transparent)' : 'transparent',
    _hover: isPressed ? undefined : { bg: 'surface.subtle', color: 'ink' },
  }
}

/** The icon's size in each look: the rail's 18 in the bar. */
export const ICON_SIZE_OF_LOOK: Record<IconButtonLook, number> = { strip: 16, bar: 18 }
