import { createElement } from 'react'
import { VStack } from '@chakra-ui/react'
import { Flex, Text } from '@blacksmith/ui-kit'
import type { EnvironmentNotice } from '../utils/environment-notice'
import { NOTICE_LOOK } from '../utils/notice-look'

/** What to see beside an environment's status, one line each, most urgent first. */
export function EnvironmentNotices({ notices }: { notices: EnvironmentNotice[] }) {
  if (notices.length === 0) return null
  return (
    <VStack as="ul" align="stretch" spacing="xs" listStyleType="none">
      {notices.map((notice) => {
        const look = NOTICE_LOOK[notice.tone]
        return (
          <Flex as="li" key={notice.kind} align="flex-start" gap="6px" color={look.color}>
            <Flex mt="2px" flexShrink={0}>
              {createElement(look.icon, { size: 13, 'aria-hidden': true })}
            </Flex>
            <Text as="span" fontSize="12px" color="inherit">
              {notice.text}
            </Text>
          </Flex>
        )
      })}
    </VStack>
  )
}
