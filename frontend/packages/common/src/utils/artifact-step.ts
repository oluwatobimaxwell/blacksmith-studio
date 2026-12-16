import type { DocWords } from '../docs-screen/words/doc-words'
import { parseStepRecord, stepText } from './step-record'

/** The tools that write the project's artifacts, each drawn as a card of the artifact. */
export const ARTIFACT_TOOLS = [
  'write_document',
  'update_document',
  'write_page',
  'write_whiteboard',
  'write_board',
] as const
export type ArtifactTool = (typeof ARTIFACT_TOOLS)[number]

/** An artifact the agent wrote or changed, as its tool call carried it: never its body. */
export interface ArtifactStep {
  tool: ArtifactTool
  /** As written; empty for a change that left the title. */
  title: string
  /** The artifact changed; empty for a new one, whose id is in what the call answered. */
  documentId: string
}

/** The step kept on an `artifact` step, or null when the line is not one. */
export function parseArtifactStep(line: string): ArtifactStep | null {
  const called = parseStepRecord(line)
  const tool = ARTIFACT_TOOLS.find((each) => each === called?.tool)
  return tool ? { tool, title: stepText(called?.title), documentId: stepText(called?.document_id) } : null
}

/** What each artifact tool writes: the type of artifact, and whether it only ever changes one (it never makes one). A
 *  tool added to `ARTIFACT_TOOLS` must say both here. */
const TOOL_WRITES: Record<ArtifactTool, { format: string; isChangeOnly: boolean }> = {
  write_document: { format: 'doc', isChangeOnly: false },
  update_document: { format: 'doc', isChangeOnly: true },
  write_page: { format: 'page', isChangeOnly: false },
  write_whiteboard: { format: 'whiteboard', isChangeOnly: false },
  write_board: { format: 'whiteboard', isChangeOnly: false },
}

/** Whether the call made a new artifact: one from a tool that can make them, not naming one it changes. */
export function isNewArtifact(step: ArtifactStep): boolean {
  return !TOOL_WRITES[step.tool].isChangeOnly && !step.documentId
}

/** The type of artifact the call writes, as its tool says, before the artifact itself has loaded. */
export function artifactStepFormat(step: ArtifactStep): string {
  return TOOL_WRITES[step.tool].format
}

/** What it did, in a few words, for a line of the activity log. */
export function artifactStepText(step: ArtifactStep, words: DocWords): string {
  const verb = isNewArtifact(step) ? 'Wrote' : 'Changed'
  return step.title ? `${verb} "${step.title}"` : `${verb} ${words.aDoc}`
}
