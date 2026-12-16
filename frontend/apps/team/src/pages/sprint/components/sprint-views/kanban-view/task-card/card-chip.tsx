import type { ComponentType, ReactNode } from 'react'
import { Flex, Text, Tooltip, useLayerStyle } from '@blacksmith/ui-kit'

interface CardChipProps {
  icon: ComponentType<{ size?: number; 'aria-hidden'?: boolean }>
  /** Semantic colour token. Applied to the wrapper AND the label — see
   *  below; this is the whole reason the component exists. */
  tone: string
  label: ReactNode
  /** Plain English, for someone meeting the word for the first time.
   *  Omit for a chip whose label is self-evident. */
  tooltip?: ReactNode
  /** Bolder when the reader has something to do about it. */
  isActionable?: boolean
}

/**
 * One marker in a board card's footer.
 *
 * The tone goes on the `Text` as well as the wrapper, and that is not
 * belt-and-braces: the kit's `Text` sets its own colour, so a colour on
 * the parent reaches the icon (via `currentColor`) and not the label.
 * Getting it wrong leaves a coloured glyph beside a plain white word,
 * which is what every one of these chips used to look like. It was
 * fixed once, in `ReviewChip`, and then copied by hand into each new
 * chip — so the next one written from scratch would have regressed it.
 * Stated here instead, once.
 */
export function CardChip({ icon: Icon, tone, label, tooltip, isActionable = false }: CardChipProps) {
  const chipStyle = useLayerStyle('boardChip')
  const chip = (
    <Flex align="center" gap="sm" color={tone} cursor={tooltip ? 'help' : undefined} data-tone={tone} sx={chipStyle}>
      <Icon size={11} aria-hidden />
      <Text as="span" color={tone} fontWeight={isActionable ? 600 : 500}>
        {label}
      </Text>
    </Flex>
  )

  if (!tooltip) return chip
  return (
    <Tooltip label={tooltip} placement="top" openDelay={200}>
      {chip}
    </Tooltip>
  )
}
