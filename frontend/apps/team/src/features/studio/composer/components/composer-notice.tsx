import type { ReactNode } from 'react'
import { Box, Flex } from '@chakra-ui/react'
import { OrbitLoader, Text } from '@blacksmith/ui-kit'
import type { LucideIcon } from 'lucide-react'
import { enterMotion } from '@/shared/utils/enter-motion'

interface Props {
  icon: LucideIcon
  title: ReactNode
  /** One quiet fact at the title's end, such as how far along it is. */
  detail?: ReactNode
  /** Still under way: a loader takes the icon's place. */
  isLive?: boolean
  children: ReactNode
  /** What the reader can do about it, at the box's foot. */
  footer?: ReactNode
}

/** A quiet box over the composer, as Claude keeps one: an icon and a title, then what the reader should know. */
export function ComposerNotice({ icon: Icon, title, detail, isLive = false, children, footer }: Props) {
  return (
    <Box
      role="status"
      borderWidth="1px"
      borderColor="border.subtle"
      borderRadius="md"
      w="full"
      maxW="448px"
      px="14px"
      py="12px"
      animation={enterMotion.rise}
    >
      <Flex align="center" gap="10px" color="ink.muted" minW={0}>
        <Flex w="14px" justify="center" flexShrink={0}>
          {isLive ? <OrbitLoader size="sm" /> : <Icon size={14} aria-hidden />}
        </Flex>
        <Text fontSize="sm" color="ink" noOfLines={1} minW={0}>
          {title}
        </Text>
        {detail && (
          <Text fontSize="13px" color="ink.faint" ml="auto" flexShrink={0}>
            {detail}
          </Text>
        )}
      </Flex>
      <Box mt="sm">{children}</Box>
      {footer && (
        <Flex align="center" gap="xs" wrap="wrap" mt="md">
          {footer}
        </Flex>
      )}
    </Box>
  )
}
