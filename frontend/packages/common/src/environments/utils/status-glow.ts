import type { LiveDotIntent } from '@blacksmith/ui-kit'

/** The faint light the head of an environment's overview is lit with, in the colour of how it is: green running, red
 *  down, amber degraded, the brand's while a deploy runs; none when there is nothing to say. */
export function statusGlow(dot: LiveDotIntent | null): string {
  if (!dot) return 'transparent'
  return (
    { success: 'success.soft', danger: 'danger.soft', warning: 'warning.soft', working: 'brand.soft' }[dot as string] ??
    'transparent'
  )
}
