import type { ReactNode } from 'react'
import { Info, TriangleAlert } from 'lucide-react'
import { Flex, Text } from '@blacksmith/ui-kit'

interface DocumentNoticeProps {
  tone?: 'info' | 'danger'
  children: ReactNode
}

/** A line about the document as a whole, across the top of the page under the header. */
export function DocumentNotice({ tone = 'info', children }: DocumentNoticeProps) {
  const isDanger = tone === 'danger'
  return (
    <Flex
      role={isDanger ? 'alert' : 'status'}
      align="center"
      justify="center"
      gap="sm"
      px="md"
      py="sm"
      bg={isDanger ? 'danger.soft' : 'accent.soft'}
      color={isDanger ? 'danger' : 'accent.text'}
      borderBottom="1px solid"
      borderColor={isDanger ? 'danger.line' : 'accent.line'}
      flexShrink={0}
    >
      {isDanger ? <TriangleAlert size={14} aria-hidden /> : <Info size={14} aria-hidden />}
      <Text fontSize="13px" color="inherit">
        {children}
      </Text>
    </Flex>
  )
}
