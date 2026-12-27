import { memo, useContext } from 'react'
import { timeOfDay } from '../../utils/time-of-day'
import type { SentMessage } from '../utils/sent-message'
import { OwnerBubble } from './owner-bubble'
import { FlowAskedMessage } from './flow-asked-message'
import { ResendContext } from './resend-context'

interface Props {
  message: SentMessage
  isMine: boolean
}

/** Something the developer said to the teammate; their own can be sent again. One Flow sent in their name shows as
 *  what it asked. */
export const OwnerMessage = memo(function OwnerMessage({ message, isMine }: Props) {
  const author = isMine ? 'You' : (message.authorName ?? 'The developer')
  const resend = useContext(ResendContext)
  if (message.flow) return <FlowAskedMessage flow={message.flow} body={message.body} time={timeOfDay(message.sentAt)} />
  return (
    <OwnerBubble
      label={`${author} · ${timeOfDay(message.sentAt)}`}
      body={message.body}
      attachments={message.attachments}
      onResend={isMine && resend ? () => resend(message.body) : undefined}
    />
  )
})
