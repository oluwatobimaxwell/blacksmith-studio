import type { ReactNode } from 'react'
import { Box, useMultiStyleConfig, type BoxProps } from '@chakra-ui/react'
import { Flex, type FlexProps } from '../../atoms/flex'
import { Text } from '../../atoms/text'
import { Tooltip } from '../../atoms/tooltip'
import { useSegmentIndicator } from './use-segment-indicator'

export type SegmentedControlSize = 'xs' | 'sm' | 'md' | 'lg'

/** `well`: a recessed round well with a lifted pill. `quiet`: a softly tinted track with a borderless pill. */
export type SegmentedControlVariant = 'well' | 'quiet'

export interface SegmentedControlOption<T extends string | number> {
  value: T
  /** Visible label. Pass empty string for icon-only segments + an
   *  `ariaLabel` for screen readers. */
  label: ReactNode
  icon?: ReactNode
  /** Tooltip text — defaults to the label when omitted. */
  tooltip?: string
  /** Accessibility label when `label` is empty (icon-only). */
  ariaLabel?: string
  isDisabled?: boolean
}

export interface SegmentedControlProps<T extends string | number> extends Omit<FlexProps, 'children' | 'onChange'> {
  options: SegmentedControlOption<T>[]
  value: T
  onChange: (next: T) => void
  size?: SegmentedControlSize
  variant?: SegmentedControlVariant
  /** Equal-width segments that fill the parent. Default `true` — the
   *  toggle reads as a single unit instead of a row of chips. Set
   *  `false` for content-hugging segments (e.g. dense toolbars). */
  isFullWidth?: boolean
  /** Accessibility label for the whole control. */
  ariaLabel?: string
}

const SLIDE = '0.32s cubic-bezier(0.32, 0.72, 0, 1)'

/**
 * Single-row, single-value picker — like Chakra `Tabs` but without
 * panels, and with declarative `options` instead of `<Tab>` children.
 * Use for view switchers, density toggles, "list / grid" picks, and
 * any A-vs-B (or A-vs-B-vs-C) tab-style choice.
 *
 * Visually a recessed well containing inner segments; the active
 * segment lifts to paper-on-canvas with a subtle shadow, the way
 * macOS / GitHub / Linear render segmented controls. The lifted pill
 * slides to the segment picked.
 */
export function SegmentedControl<T extends string | number>({
  options,
  value,
  onChange,
  size = 'sm',
  variant = 'well',
  isFullWidth = true,
  ariaLabel,
  ...rest
}: SegmentedControlProps<T>) {
  const styles = useMultiStyleConfig('SegmentedControl', { size, variant })
  const { wellRef, indicator } = useSegmentIndicator(String(value))

  return (
    <Flex
      ref={wellRef}
      position="relative"
      align="stretch"
      {...(styles.well as FlexProps)}
      role="tablist"
      aria-label={ariaLabel}
      display="inline-flex"
      {...rest}
    >
      {indicator && (
        <Box
          aria-hidden
          position="absolute"
          {...(styles.indicator as BoxProps)}
          left={0}
          w={`${indicator.width}px`}
          transform={`translateX(${indicator.left}px)`}
          pointerEvents="none"
          transition={indicator.isPlaced ? `transform ${SLIDE}, width ${SLIDE}` : 'none'}
          sx={{ '@media (prefers-reduced-motion: reduce)': { transition: 'none' } }}
        />
      )}
      {options.map((opt) => {
        const isActive = opt.value === value
        const segment = (
          <Flex
            key={String(opt.value)}
            data-segment={String(opt.value)}
            position="relative"
            as="button"
            type="button"
            role="tab"
            align="center"
            justify="center"
            flex={isFullWidth ? 1 : undefined}
            // The pill behind carries the active look; painting it here too
            // would jump ahead of the slide. Until it is measured, the
            // segment paints it itself.
            data-lifted={isActive && !indicator ? '' : undefined}
            sx={styles.segment}
            onClick={() => !opt.isDisabled && onChange(opt.value)}
            aria-selected={isActive}
            aria-disabled={opt.isDisabled || undefined}
            aria-label={opt.ariaLabel}
          >
            {opt.icon && (
              <Flex as="span" align="center" flexShrink={0} color="inherit">
                {opt.icon}
              </Flex>
            )}
            {opt.label !== '' && opt.label !== undefined && (
              <Text
                as="span"
                sx={styles.label}
                color="inherit"
                letterSpacing="-0.005em"
                lineHeight="1"
                width="max-content"
                // Holds the bold width either way, so turning bold moves
                // nothing beside it while the pill slides.
                data-label={typeof opt.label === 'string' ? opt.label : undefined}
                display="inline-flex"
                flexDirection="column"
                _after={
                  typeof opt.label === 'string'
                    ? {
                        content: 'attr(data-label)',
                        fontWeight: 600,
                        height: 0,
                        visibility: 'hidden',
                        overflow: 'hidden',
                      }
                    : undefined
                }
              >
                {opt.label}
              </Text>
            )}
          </Flex>
        )
        const tooltipLabel =
          opt.tooltip ?? (typeof opt.label === 'string' && opt.label === '' ? opt.ariaLabel : undefined)
        return tooltipLabel ? (
          <Tooltip key={String(opt.value)} label={tooltipLabel} openDelay={400}>
            {segment}
          </Tooltip>
        ) : (
          segment
        )
      })}
    </Flex>
  )
}
