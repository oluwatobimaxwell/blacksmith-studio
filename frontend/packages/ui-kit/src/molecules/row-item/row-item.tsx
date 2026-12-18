import { Box, HStack, VStack, type StackProps, type TextProps as ChakraTextProps } from '@chakra-ui/react'
import { forwardRef, type ReactNode } from 'react'
import { Text } from '../../atoms/text'

export interface RowItemProps extends Omit<StackProps, 'children' | 'title'> {
  /** Primary text. Top line of the left-hand stack. */
  title: ReactNode
  /** Secondary text rendered immediately below `title`. */
  subtitle?: ReactNode
  /** Element rendered flush against the row's right edge — usually
   * a chip, button, badge, or small icon. Vertically centred. */
  end?: ReactNode
  /** Font size for the title. Defaults to `'13px'`. */
  titleSize?: ChakraTextProps['fontSize']
  /** Font size for the subtitle. Defaults to `'11px'`. */
  subtitleSize?: ChakraTextProps['fontSize']
  /** Lets the subtitle wrap over as many lines as it needs, for a sentence rather than a label. */
  isSubtitleWrapped?: boolean
  /** Convenience for `as={Link} to={...}`-style navigation rows.
   * Pass `as={Link}` via Chakra's polymorphic prop when using this. */
  to?: string
  /** Plain anchor href for non-router rows. */
  href?: string
}

/**
 * A compact "title over subtitle" list row with a slot pinned to the
 * far right end. The two columns are space-between and vertically
 * centred, so the right slot reads as an action / status whatever
 * the height of the left stack.
 *
 *   <RowItem
 *     title="Sprint planning"
 *     subtitle="2h ago · 12 min"
 *     end={<Badge>Done</Badge>}
 *   />
 */
export const RowItem = forwardRef<HTMLDivElement, RowItemProps>(function RowItem(
  { title, subtitle, end, titleSize = '13px', subtitleSize = '11px', isSubtitleWrapped = false, ...rest },
  ref,
) {
  return (
    <HStack ref={ref} align="center" justify="space-between" spacing="md" {...rest}>
      <VStack align="flex-start" spacing="sm" flex={1} minW={0}>
        <Text fontSize={titleSize} fontWeight={600} color="ink" noOfLines={1} maxW="full">
          {title}
        </Text>
        {subtitle && (
          <Text fontSize={subtitleSize} color="ink.muted" noOfLines={isSubtitleWrapped ? undefined : 1} maxW="full">
            {subtitle}
          </Text>
        )}
      </VStack>
      {end && <Box flexShrink={0}>{end}</Box>}
    </HStack>
  )
})
