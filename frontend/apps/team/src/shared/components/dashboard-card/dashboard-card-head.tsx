import type { ReactNode } from 'react'
import { Box, type FlexProps } from '@chakra-ui/react'
import { Flex, Text } from '@blacksmith/ui-kit'

interface Props extends FlexProps {
  title: string
  /** 13px lucide glyph before the title. */
  icon: ReactNode
  /** On the right, such as a link to more. */
  action?: ReactNode
}

/** A dashboard block's heading: its icon, its name, and what sits on its right. Heads a card, or tiles with no card. */
export function DashboardCardHead({ title, icon, action, ...rest }: Props) {
  return (
    <Flex align="center" gap="sm" {...rest}>
      <Box color="ink.muted" lineHeight={0} aria-hidden>
        {icon}
      </Box>
      <Text as="h2" fontSize="13px" fontWeight={600} color="ink" flex={1} noOfLines={1}>
        {title}
      </Text>
      {action}
    </Flex>
  )
}
