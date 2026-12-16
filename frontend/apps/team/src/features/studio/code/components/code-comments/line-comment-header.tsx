import { MessageSquarePlus } from 'lucide-react'
import { FileIcon } from '@blacksmith/common/codebase-explorer'
import { Flex, PickHeader, Text } from '@blacksmith/ui-kit'
import { lineRangeLabel, type LinePick } from '../../../composer/utils/code-references'
import { splitPath } from '../../../utils/split-path'

interface Props {
  pick: LinePick
  onClose: () => void
}

/** What a comment is on, above its box: the lines and their file, and the way out. */
export function LineCommentHeader({ pick, onClose }: Props) {
  const { name } = splitPath(pick.path)
  return (
    <PickHeader
      icon={<MessageSquarePlus size={15} aria-hidden />}
      title={`Comment on ${lineRangeLabel(pick.start, pick.end)}`}
      tag={
        <>
          <Flex flexShrink={0}>
            <FileIcon name={pick.path} />
          </Flex>
          <Text
            as="span"
            fontSize="11.5px"
            fontFamily="mono"
            color="ink.muted"
            noOfLines={1}
            minW={0}
            title={pick.path}
          >
            {name}
          </Text>
        </>
      }
      aside={
        pick.side === 'old' && (
          <Text as="span" fontSize="11.5px" color="ink.faint" flexShrink={0}>
            before the change
          </Text>
        )
      }
      closeLabel="Cancel the comment"
      onClose={onClose}
    />
  )
}
