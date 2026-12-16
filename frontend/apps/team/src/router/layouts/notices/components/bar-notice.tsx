import type { ReactNode } from 'react'
import { Box, HStack } from '@chakra-ui/react'
import { BANNER_VARIANTS, Text, type BannerVariant } from '@blacksmith/ui-kit'
import { BarNoticeChip } from './bar-notice-chip'

export interface BarNoticeProps {
  variant: BannerVariant
  /** A face, a stack of faces or an icon. */
  leading: ReactNode
  title: string
  /** Beside the title, such as the typing dots while somebody is working. */
  titleAddon?: ReactNode
  description?: string
  actions: ReactNode
  /** After the actions while the notice is shown whole, such as search, whose place in the bar it took. */
  addon?: ReactNode
  /** Folded to its face or icon, opening to the rest, while the bar's middle holds a page's title. */
  isCompact?: boolean
}

/** A notice in the project's bar: a banner folded to the bar's height, in its colours, in the middle where search
 *  was. The description gives way first as the bar narrows. */
export function BarNotice({
  variant,
  leading,
  title,
  titleAddon,
  description,
  actions,
  addon,
  isCompact,
}: BarNoticeProps) {
  if (isCompact) {
    return (
      <BarNoticeChip variant={variant} leading={leading} title={title} description={description} actions={actions} />
    )
  }
  const tone = BANNER_VARIANTS[variant]
  return (
    <HStack
      role="status"
      h="40px"
      minW={0}
      maxW="full"
      spacing="sm"
      pl="6px"
      pr="4px"
      borderRadius="full"
      border="1px solid"
      borderColor={tone.border}
      bg={tone.bg}
    >
      <Box flexShrink={0} display="flex" alignItems="center" color={tone.iconColor}>
        {leading}
      </Box>
      <HStack spacing="6px" flexShrink={0} minW={0}>
        <Text fontSize="13px" fontWeight={600} whiteSpace="nowrap">
          {title}
        </Text>
        {titleAddon}
      </HStack>
      {description && (
        <Text
          fontSize="13px"
          color="ink.muted"
          minW={0}
          flex={1}
          whiteSpace="nowrap"
          overflow="hidden"
          textOverflow="ellipsis"
          display={{ base: 'none', xl: 'block' }}
        >
          {description}
        </Text>
      )}
      <HStack spacing="xs" flexShrink={0}>
        {actions}
        {addon}
      </HStack>
    </HStack>
  )
}
