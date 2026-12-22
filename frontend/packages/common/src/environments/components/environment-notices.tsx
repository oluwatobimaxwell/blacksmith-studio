import { createElement } from 'react'
import { VStack } from '@chakra-ui/react'
import { Flex, Text } from '@blacksmith/ui-kit'
import type { EnvironmentNotice } from '../utils/environment-notice'
import { NOTICE_LOOK } from '../utils/notice-look'

/** What to see beside an environment's status, one line each, most urgent first; inline, so it sits in a row's grey
 *  line. */
export function EnvironmentNotices({ notices }: { notices: EnvironmentNotice[] }) {
  if (notices.length === 0) return null
  return (
    <VStack as="span" display="flex" align="stretch" spacing="2px" pt="2px">
      {notices.map((notice) => {
        const look = NOTICE_LOOK[notice.tone]
        return (
          <Flex as="span" key={notice.kind} align="flex-start" gap="6px" color={look.color}>
            <Flex as="span" mt="3px" flexShrink={0}>
              {createElement(look.icon, { size: 13, 'aria-hidden': true })}
            </Flex>
            <Text as="span" fontSize="13px" color="inherit">
              {notice.text}
            </Text>
          </Flex>
        )
      })}
    </VStack>
  )
}
