import {
  Card as ChakraCard,
  CardHeader,
  CardBody,
  CardFooter,
  Box,
  HStack,
  VStack,
  type BoxProps,
  type CardProps as ChakraCardProps,
  type CardHeaderProps,
  type CardBodyProps,
  type CardFooterProps,
  type HeadingProps,
  type TextProps as ChakraTextProps,
} from '@chakra-ui/react'
import { type ReactNode } from 'react'
import { Heading } from '../heading'
import { Text } from '../text'

export interface CardProps extends Omit<ChakraCardProps, 'title'> {
  eyebrow?: ReactNode
  title?: ReactNode
  /** Heading size token for the title. Defaults to `'md'`. Accepts
   * the same scale as `Heading.size` (`xs` … `4xl`). */
  titleSize?: HeadingProps['size']
  subtitle?: ReactNode
  /** Font-size token for the subtitle. When omitted, the subtitle
   * uses its default styling from `Text variant="muted"`. */
  subtitleSize?: ChakraTextProps['fontSize']
  meta?: ReactNode
  footer?: ReactNode
  to?: string
  /** Escape hatch — props forwarded directly to the inner `CardBody`.
   * Use when you need to tune the body separately from the outer
   * card (e.g. a specific `display`). Padding props on `Card` itself
   * already forward to the body, so most cases don't need this. */
  bodyProps?: CardBodyProps
}

// Padding shorthands that Chakra v2's Card variants set on the inner
// sections (`CardBody` / `CardHeader` / `CardFooter`) rather than the
// outer container. Passing `p={0}` on the outer card has no visible
// effect, which is surprising — we route these through to the body.
const PADDING_KEYS = [
  'p',
  'padding',
  'px',
  'paddingX',
  'paddingInline',
  'py',
  'paddingY',
  'paddingBlock',
  'pt',
  'paddingTop',
  'paddingBlockStart',
  'pb',
  'paddingBottom',
  'paddingBlockEnd',
  'pl',
  'paddingLeft',
  'paddingInlineStart',
  'pr',
  'paddingRight',
  'paddingInlineEnd',
  'ps',
  'paddingStart',
  'pe',
  'paddingEnd',
] as const

type PaddingKey = (typeof PADDING_KEYS)[number]

function splitPaddingProps(props: Record<string, unknown>): {
  paddingProps: Partial<Record<PaddingKey, unknown>>
  rest: Record<string, unknown>
} {
  const paddingProps: Partial<Record<PaddingKey, unknown>> = {}
  const rest: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(props)) {
    if ((PADDING_KEYS as readonly string[]).includes(key)) {
      paddingProps[key as PaddingKey] = value
    } else {
      rest[key] = value
    }
  }
  return { paddingProps, rest }
}

export function Card({
  eyebrow,
  title,
  titleSize = 'md',
  subtitle,
  subtitleSize,
  meta,
  footer,
  children,
  bodyProps,
  ...rest
}: CardProps) {
  const hasHeader = eyebrow || title || subtitle || meta
  const { paddingProps, rest: outerProps } = splitPaddingProps(rest as Record<string, unknown>)

  return (
    <ChakraCard {...(outerProps as ChakraCardProps)}>
      {hasHeader && (
        <CardHeader>
          <HStack justify="space-between" align="baseline" spacing="md">
            <VStack align="flex-start" spacing="xs">
              {eyebrow && <Text variant="eyebrow">{eyebrow}</Text>}
              {title && <Heading size={titleSize}>{title}</Heading>}
              {subtitle && (
                <Text variant="muted" fontSize={subtitleSize}>
                  {subtitle}
                </Text>
              )}
            </VStack>
            {meta && <Box flexShrink={0}>{meta}</Box>}
          </HStack>
        </CardHeader>
      )}
      {children !== undefined &&
        children !== null &&
        children !== false &&
        (hasHeader || footer ? (
          // With a header or footer present we need `CardBody` so the
          // theme can size and separate the parts. Padding from the
          // outer `Card` is forwarded via `sx` (highest priority in
          // Chakra v2's multi-part style cascade), with caller-supplied
          // `bodyProps.sx` layered on top.
          <CardBody
            flex={1}
            {...bodyProps}
            sx={{
              ...(paddingProps as Record<string, unknown>),
              ...((bodyProps?.sx as Record<string, unknown> | undefined) ?? {}),
            }}
          >
            {children}
          </CardBody>
        ) : (
          // No header/footer → skip `CardBody` entirely. The theme's
          // baseStyle.body padding is applied via `__css`, which can
          // outrank style props in multi-part components; rendering a
          // plain `Box` instead avoids the override war and lets
          // `<Card p="0">` mean exactly what it says.
          <Box flex={1} px="22px" py="18px" {...(paddingProps as BoxProps)} {...(bodyProps as BoxProps | undefined)}>
            {children}
          </Box>
        ))}
      {footer && <CardFooter>{footer}</CardFooter>}
    </ChakraCard>
  )
}

export { CardHeader, CardBody, CardFooter }
export type { CardHeaderProps, CardBodyProps, CardFooterProps }
