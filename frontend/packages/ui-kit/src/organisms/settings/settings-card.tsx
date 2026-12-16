import type { ReactNode } from 'react'
import { Box, Center, HStack, VStack } from '@chakra-ui/react'
import { Surface } from '../../atoms/surface'
import { Text } from '../../atoms/text'

export interface SettingsCardProps {
  /** A glyph on a small tile before the title, for a page of cards that each stand for something. */
  icon?: ReactNode
  title?: ReactNode
  description?: ReactNode
  /** Right of the title, e.g. a link to see more. */
  action?: ReactNode
  /** A strip below the body: a hint on the left, buttons on the right. */
  footer?: ReactNode
  tone?: 'default' | 'danger'
  /** Body without padding, for lists that run edge to edge. */
  flush?: boolean
  children?: ReactNode
}

/**
 * One topic of a settings page, boxed: a heading, what it controls, and
 * a footer strip for its actions. The danger tone is for things that
 * cannot be undone.
 */
export function SettingsCard({
  icon,
  title,
  description,
  action,
  footer,
  tone = 'default',
  flush,
  children,
}: SettingsCardProps) {
  const isDanger = tone === 'danger'
  return (
    <Surface borderColor={isDanger ? 'danger.line' : undefined} borderRadius="lg" p={0}>
      {(title || description) && (
        <HStack
          align="flex-start"
          justify="space-between"
          spacing="md"
          flexWrap="wrap"
          rowGap="sm"
          px="lg"
          pt="lg"
          pb={flush || !children ? 'lg' : 0}
        >
          <HStack align="flex-start" spacing="md" minW={0} flex={1}>
            {icon && (
              <Center
                w="32px"
                h="32px"
                borderRadius="md"
                bg={isDanger ? 'danger.soft' : 'surface.subtle'}
                color={isDanger ? 'danger' : 'ink.muted'}
                flexShrink={0}
              >
                {icon}
              </Center>
            )}
            <VStack align="flex-start" spacing="xs" minW={0}>
              {title && (
                <Text fontSize="15px" fontWeight={600} color="ink">
                  {title}
                </Text>
              )}
              {description && (
                <Text fontSize="13px" color="ink.muted" lineHeight="1.55">
                  {description}
                </Text>
              )}
            </VStack>
          </HStack>
          {action}
        </HStack>
      )}
      {children && <Box p={flush ? 0 : 'lg'}>{children}</Box>}
      {footer && (
        <HStack
          justify="space-between"
          spacing="md"
          flexWrap="wrap"
          rowGap="sm"
          px="lg"
          py="sm"
          minH="52px"
          borderTop="1px solid"
          borderColor={isDanger ? 'danger.line' : 'border.subtle'}
          bg={isDanger ? 'danger.soft' : 'surface.canvas'}
        >
          {footer}
        </HStack>
      )}
    </Surface>
  )
}
