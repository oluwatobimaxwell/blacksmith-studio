import { Flex } from '@chakra-ui/react'
import { LiveDot } from '../../atoms/live-dot'
import { Text } from '../../atoms/text'
import type { BadgeIntent } from '../../atoms/badge'
import { NOTICE_BG, NOTICE_DOT } from './utils/notice-tone'
import { STATUS_COLOR } from './utils/status-color'

export interface ChatCardNoticeProps {
  label: string
  intent?: BadgeIntent
}

/** Above a chat card that needs the reader, or did: a soft pill with a dot, "Needs your input". */
export function ChatCardNotice({ label, intent = 'warning' }: ChatCardNoticeProps) {
  return (
    <Flex align="center" gap="6px" px="sm" py="3px" borderRadius="full" bg={NOTICE_BG[intent]}>
      <LiveDot intent={NOTICE_DOT[intent]} size="sm" />
      <Text as="span" fontSize="12px" fontWeight={500} color={STATUS_COLOR[intent]}>
        {label}
      </Text>
    </Flex>
  )
}
