import type { ReactNode } from 'react'
import { Link as RouterLink } from 'react-router-dom'
import { ArrowRight, type LucideIcon } from 'lucide-react'
import { Box, type FlexProps } from '@chakra-ui/react'
import { Flex, LiveDot, Text, type LiveDotIntent } from '@blacksmith/ui-kit'
import { CARD_TONES, type CardTone } from '../utils/card-tones'

interface Props extends Omit<FlexProps, 'children' | 'title'> {
  /** The page it opens, or what opens it in place. */
  href: string | (() => void)
  icon: LucideIcon
  title: string
  subtitle: string
  /** A dot before the subtitle, coloured by how what it names stands. */
  status?: LiveDotIntent | null
  /** The icon's colour: the brand's, or how what it names stands. */
  tone?: CardTone
  /** The page it opens is the one open. */
  isActive?: boolean
  /** Beneath a line, such as who is at work there now. */
  footer?: ReactNode
}

/** A way into another page, at the foot of a rail page's sidebar: its icon beside what it is, then a footer beneath a
 *  line. The whole card opens it, its title's link stretched over it, so a footer can hold a control of its own above
 *  that (`position: relative` and a z-index); its edge lights on hover and while that page is open, and the arrow
 *  leans in. A warning or danger tone colours its edge too. */
export function InnerSidebarCard({
  href,
  icon: Icon,
  title,
  subtitle,
  status,
  tone = 'brand',
  isActive = false,
  footer,
  ...rest
}: Props) {
  const colors = CARD_TONES[tone]
  const opener = {
    'aria-current': isActive ? ('page' as const) : undefined,
    minW: 0,
    _focusVisible: { outline: 'none' },
    _after: { content: '""', position: 'absolute', inset: 0, borderRadius: 'lg' },
  } as const
  const name = (
    <Text as="span" fontSize="13px" fontWeight={600} color="ink" lineHeight="1.3" noOfLines={1}>
      {title}
    </Text>
  )
  return (
    <Flex
      position="relative"
      role="group"
      direction="column"
      gap="sm"
      p="sm"
      borderRadius="lg"
      borderWidth="1px"
      borderColor={isActive ? 'brand.line' : (colors.edge ?? 'border.subtle')}
      bg={isActive ? 'surface.subtle' : 'surface'}
      boxShadow="xs"
      transition="border-color 0.16s ease, box-shadow 0.16s ease"
      _hover={{ borderColor: 'brand.line', boxShadow: 'sm' }}
      _focusWithin={{ outline: '2px solid', outlineColor: 'focus', outlineOffset: '2px' }}
      {...rest}
    >
      <Flex align="center" gap="sm">
        <Flex
          align="center"
          justify="center"
          w="36px"
          h="36px"
          flexShrink={0}
          borderRadius="md"
          borderWidth="1px"
          borderColor={colors.borderColor}
          bg={colors.bg}
          color={colors.color}
        >
          <Icon size={18} strokeWidth={1.75} aria-hidden />
        </Flex>
        <Flex direction="column" flex={1} minW={0}>
          {typeof href === 'string' ? (
            <Box as={RouterLink} to={href} {...opener}>
              {name}
            </Box>
          ) : (
            <Box as="button" type="button" onClick={href} textAlign="left" {...opener}>
              {name}
            </Box>
          )}
          <Flex align="center" gap="xs">
            {status && <LiveDot intent={status} size="sm" pulse={false} />}
            <Text as="span" fontSize="11.5px" color="ink.muted" lineHeight="1.35" noOfLines={2}>
              {subtitle}
            </Text>
          </Flex>
        </Flex>
        <Box
          color="ink.faint"
          flexShrink={0}
          transition="transform 0.16s ease, color 0.16s ease"
          _groupHover={{ color: 'ink', transform: 'translateX(2px)' }}
        >
          <ArrowRight size={14} aria-hidden />
        </Box>
      </Flex>
      {footer && (
        <Flex direction="column" gap="xs" pt="sm" borderTopWidth="1px" borderColor="border.subtle">
          {footer}
        </Flex>
      )}
    </Flex>
  )
}
