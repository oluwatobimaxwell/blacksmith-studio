import { Link as RouterLink } from 'react-router-dom'
import { Flex, Text } from '@blacksmith/ui-kit'
import type { ProjectDocument } from '@blacksmith/api'
import { formatRelativeTime } from '@blacksmith/common'
import { DocMark, DocUnreadDot } from '@blacksmith/common/docs-screen'

/** One doc changed lately: what it is, who changed it and when, and a dot if the reader has not seen the change. */
export function RecentDocRow({ doc, href }: { doc: ProjectDocument; href: string }) {
  return (
    <Flex as="li" borderTopWidth="1px" borderColor="border.subtle" _first={{ borderTopWidth: 0 }}>
      <Flex
        as={RouterLink}
        to={href}
        align="center"
        gap="md"
        py="sm"
        flex={1}
        minW={0}
        _hover={{ '& .doc-title': { color: 'ink' } }}
      >
        <DocMark doc={doc} />
        <Flex direction="column" gap="2px" flex={1} minW={0}>
          <Text
            as="span"
            className="doc-title"
            fontSize="13px"
            fontWeight={500}
            color="ink.subtle"
            noOfLines={1}
            title={doc.title}
          >
            {doc.title}
          </Text>
          <Text as="span" fontSize="11.5px" color="ink.faint" noOfLines={1}>
            {[doc.author?.name, formatRelativeTime(doc.updated_at)].filter(Boolean).join(' · ')}
          </Text>
        </Flex>
        {!doc.is_read && <DocUnreadDot />}
      </Flex>
    </Flex>
  )
}
