import { ArrowDownToLine } from 'lucide-react'
import type { ConversationToolCard } from '@blacksmith/ui-kit'
import { ChatCardAction } from '@blacksmith/ui-kit'
import { ToolCardFrame, useSetupCard } from '../../tool-cards'
import { useDocumentWritingTarget } from '../context/document-writing-target'
import type { DocumentWrite } from '../types'
import { writeFromCard } from '../utils/write-from-card'

interface DocumentWriteCardProps<W extends DocumentWrite> {
  card: ConversationToolCard
  callId: string
  /** What was written, in a line. */
  line: (write: W) => string
  putBackLabel: string
}

/** What the assistant wrote in the document, in a line, and the way to put it back there. */
export function DocumentWriteCard<W extends DocumentWrite>({
  card,
  callId,
  line,
  putBackLabel,
}: DocumentWriteCardProps<W>) {
  const write = writeFromCard<W>(card)
  const document = useSetupCard<DocumentWrite>(useDocumentWritingTarget(), callId, write)
  return (
    <ToolCardFrame
      title={line(write)}
      footer={
        document.hasTarget && (
          <ChatCardAction leftIcon={<ArrowDownToLine size={12} aria-hidden />} onClick={document.putBack}>
            {putBackLabel}
          </ChatCardAction>
        )
      }
    />
  )
}
