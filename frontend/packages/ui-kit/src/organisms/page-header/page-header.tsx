import { type ReactNode } from 'react'
import { Box, Flex, Stack, VStack, type BoxProps } from '@chakra-ui/react'
import { Heading } from '../../atoms/heading'
import { Text } from '../../atoms/text'
import { MetaRow } from '../../molecules/meta-row'

export interface PageHeaderProps extends Omit<BoxProps, 'children' | 'title'> {
  eyebrow?: ReactNode
  title: ReactNode
  description?: ReactNode
  meta?: ReactNode[]
  /** One control at the end of the meta row. For something that
   *  belongs to the facts rather than to the page — a way to open the
   *  detail behind them — where `actions` would put it up beside the
   *  title and read as a page-level command. */
  metaAction?: ReactNode
  actions?: ReactNode
  children?: ReactNode
}

export function PageHeader({
  eyebrow,
  title,
  description,
  meta,
  metaAction,
  actions,
  children,
  ...rest
}: PageHeaderProps) {
  return (
    <Box as="header" pb="32px" {...rest}>
      {eyebrow && (
        <Text variant="eyebrow" mb="sm">
          {eyebrow}
        </Text>
      )}
      {/* Actions drop under the title on a phone. Beside it they hold
          their width while the title takes what is left, so a title of
          any length is squeezed into a third of the screen and wraps
          to four lines next to two icon buttons. */}
      <Stack
        direction={{ base: 'column', sm: 'row' }}
        justify="space-between"
        align={{ base: 'flex-start', sm: 'flex-start' }}
        gap="md"
      >
        <VStack align="flex-start" spacing="sm" flex={1} minW={0}>
          <Heading size="xl">{title}</Heading>
          {description && <Text variant="body">{description}</Text>}
        </VStack>
        {actions && <Box flexShrink={0}>{actions}</Box>}
      </Stack>
      {meta && (
        <Box mt="md" pt="md" borderTop="1px solid" borderColor="border.subtle">
          <Flex align="center" gap="md">
            <Box flex={1} minW={0}>
              <MetaRow items={meta} />
            </Box>
            {metaAction && <Box flexShrink={0}>{metaAction}</Box>}
          </Flex>
        </Box>
      )}
      {children && <Box mt="md">{children}</Box>}
    </Box>
  )
}
