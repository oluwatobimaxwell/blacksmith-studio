import type { ToolCardView } from '../../tool-cards'
import { DocumentWriteCard } from '../components/document-write-card'
import { DocumentWritingCard } from '../components/document-writing-card'
import type { DocumentWrite, DocumentWriteToolCopy } from '../types'

/** The cards an assistant's writing leaves in the thread beside a document, by tool: under way, the part it is
 *  writing; written, a line on what it wrote and the way to put it back in the page. */
export function writingCardViews<W extends DocumentWrite>(
  tools: Readonly<Record<string, DocumentWriteToolCopy>>,
  line: (write: W) => string,
  putBackLabel: string,
): Readonly<Record<string, ToolCardView>> {
  return Object.fromEntries(
    Object.entries(tools).map(([tool, copy]) => [
      tool,
      {
        working: copy.working,
        failed: "Couldn't write that",
        render: (card, callId) => (
          <DocumentWriteCard card={card} callId={callId} line={line} putBackLabel={putBackLabel} />
        ),
        renderWorking: (_, callId) => <DocumentWritingCard copy={copy} callId={callId} />,
      },
    ]),
  )
}
