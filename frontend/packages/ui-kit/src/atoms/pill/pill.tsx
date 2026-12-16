import { chakra, useStyleConfig, type HTMLChakraProps } from '@chakra-ui/react'
import { forwardRef, type ElementType, type ReactNode } from 'react'

export type PillSize = 'sm' | 'md'
export type PillIntent = 'primary' | 'success' | 'warning' | 'danger' | 'neutral'

interface PillOwnProps {
  /** Selected state for toggle pills — inverts to ink-on-paper.
   *  Ignored when `intent` is set. */
  isActive?: boolean
  /** Tonal variant for static tag-style pills. Overrides `isActive`. */
  intent?: PillIntent
  size?: PillSize
  leftIcon?: ReactNode
  rightIcon?: ReactNode
  /** Numeric badge rendered after the label (e.g. `All · 12`). */
  count?: number
  isDisabled?: boolean
  children?: ReactNode
}

export interface PillProps extends PillOwnProps, Omit<HTMLChakraProps<'button'>, keyof PillOwnProps | 'size'> {}

/**
 * Compact chip — interactive toggle (`isActive`) or static tonal tag
 * (`intent`). Styled entirely from the `Pill` theme config so colour,
 * spacing, and focus treatment stay in sync with `Badge` and the
 * rest of the kit.
 *
 * Renders as `<button>` when `onClick` is provided (no `intent`),
 * otherwise as `<span>` — so tag-style pills don't get button
 * semantics for free.
 */
export const Pill = forwardRef<HTMLElement, PillProps>(function Pill(
  {
    isActive = false,
    intent,
    size = 'sm',
    leftIcon,
    rightIcon,
    count,
    isDisabled = false,
    children,
    onClick,
    type,
    ...rest
  },
  ref,
) {
  const variant = intent ?? (isActive ? 'active' : 'rest')
  const styles = useStyleConfig('Pill', { variant, size })
  const isInteractive = !!onClick && !isDisabled && intent === undefined
  const Element = (isInteractive ? chakra.button : chakra.span) as ElementType

  return (
    <Element
      ref={ref}
      type={isInteractive ? (type ?? 'button') : undefined}
      onClick={isInteractive ? onClick : undefined}
      disabled={isInteractive ? isDisabled : undefined}
      aria-pressed={isInteractive ? isActive : undefined}
      aria-disabled={isDisabled || undefined}
      __css={styles}
      {...rest}
    >
      {leftIcon != null && (
        <chakra.span display="inline-flex" alignItems="center" flexShrink={0}>
          {leftIcon}
        </chakra.span>
      )}
      {children}
      {count !== undefined && (
        <chakra.span fontFamily="mono" opacity={0.7}>
          {count}
        </chakra.span>
      )}
      {rightIcon != null && (
        <chakra.span display="inline-flex" alignItems="center" flexShrink={0}>
          {rightIcon}
        </chakra.span>
      )}
    </Element>
  )
})
