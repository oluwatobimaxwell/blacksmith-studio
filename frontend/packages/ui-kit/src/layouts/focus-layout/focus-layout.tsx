import { Box, HStack, type BoxProps } from '@chakra-ui/react'
import { X } from 'lucide-react'
import { type ReactNode } from 'react'
import { IconButton } from '../../atoms/icon-button'
import { Text } from '../../atoms/text'

export interface FocusLayoutProps extends Omit<BoxProps, 'title'> {
  /** Left-most slot in the header — typically a `BrandLockup`. */
  brand?: ReactNode
  /** Slot between brand and eyebrow — breadcrumb, project name, or path. */
  title?: ReactNode
  /** Small accent label after the title (e.g. "Setup", "Welcome"). */
  eyebrow?: ReactNode
  /** Custom right-side actions. Replaces the default close button when set. */
  actions?: ReactNode
  /** Convenience: renders a `×` icon button on the right. Ignored when
   *  `actions` is provided. */
  onClose?: () => void
  children: ReactNode
}

/**
 * Full-bleed layout for focused, no-distractions surfaces (setup
 * interview, post-create welcome, embedded wizards). Full-width sticky
 * header on top, flexible main area below.
 *
 * The default height is one screen (`screen` — `100dvh` where the
 * browser supports it, `100vh` where it does not, so mobile chrome
 * does not crop the bottom). Pass `h` (or `height`) to override for
 * embedded previews or inline usage.
 */
export function FocusLayout({ brand, title, eyebrow, actions, onClose, children, ...rest }: FocusLayoutProps) {
  const hasHeader = brand || title || eyebrow || actions || onClose
  return (
    <Box h="screen" position="relative" display="flex" flexDirection="column" {...rest}>
      {hasHeader && (
        <Box as="header" flexShrink={0} borderBottom="1px solid" borderColor="border.subtle">
          <HStack w="full" px="lg" py="md" justify="space-between" align="center" gap="md">
            <HStack gap="md" align="center" minW={0} flex={1}>
              {brand}
              {title && (
                <>
                  <Text as="span" fontSize="14px" color="ink.faint" flexShrink={0}>
                    /
                  </Text>
                  <Box minW={0}>{title}</Box>
                </>
              )}
              {eyebrow && (
                <Text as="span" variant="eyebrow" color="accent.text" ml="sm" flexShrink={0}>
                  {eyebrow}
                </Text>
              )}
            </HStack>
            {actions ??
              (onClose && (
                <IconButton aria-label="Close" icon={<X size={16} />} variant="ghost" size="sm" onClick={onClose} />
              ))}
          </HStack>
        </Box>
      )}
      <Box as="main" flex={1} minH={0} display="flex" flexDirection="column">
        {children}
      </Box>
    </Box>
  )
}
