import { ToolCardFrame } from '../../tool-cards'
import { useWritingPresence } from '../hooks/use-writing-presence'
import type { DocumentWriteToolCopy } from '../types'

/** A write the assistant has under way: its card says what they are writing, and the document marks where. */
export function DocumentWritingCard({ copy, callId }: { copy: DocumentWriteToolCopy; callId: string }) {
  useWritingPresence(callId, copy.section)
  return <ToolCardFrame title={copy.working} state="working" />
}
