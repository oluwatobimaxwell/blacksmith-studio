import { Wrap, WrapItem } from '@chakra-ui/react'
import { AttachmentTile } from '../attachment'
import type { ConversationAttachment } from '../types'

export function AttachmentStrip({
  attachments,
  isOwn,
  hasFollowingText,
}: {
  attachments: ConversationAttachment[]
  isOwn: boolean
  hasFollowingText: boolean
}) {
  return (
    <Wrap spacing="8px" mb={hasFollowingText ? '10px' : '0'}>
      {attachments.map((a) => (
        <WrapItem key={a.id}>
          <AttachmentTile attachment={a} isOwn={isOwn} />
        </WrapItem>
      ))}
    </Wrap>
  )
}
