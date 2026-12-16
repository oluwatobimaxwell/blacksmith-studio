import { parseStepRecord, stepText } from './step-record'

/** The tools of getting the work showing in Previews, each drawn as a card of its own. */
export const PREVIEW_TOOLS = ['deploy_branch', 'watch_deploy', 'server_health', 'check_preview'] as const
export type PreviewTool = (typeof PREVIEW_TOOLS)[number]

/** A step of getting the work showing in Previews, as its tool call carried it. */
export interface PreviewStep {
  tool: PreviewTool
  /** The deploy it watches: `watch_deploy`'s alone. */
  deploymentId: string
}

/** What each step does, in a few words, for a line of the activity log. */
const DONE: Record<PreviewTool, string> = {
  deploy_branch: 'Deployed the branch',
  watch_deploy: 'Watched a deploy',
  server_health: "Checked the project's servers",
  check_preview: 'Checked the preview',
}

/** The step kept on a `preview` step, or null when the line is not one. */
export function parsePreviewStep(line: string): PreviewStep | null {
  const called = parseStepRecord(line)
  const tool = PREVIEW_TOOLS.find((each) => each === called?.tool)
  return tool ? { tool, deploymentId: stepText(called?.deployment_id) } : null
}

export function previewStepText(step: PreviewStep): string {
  return DONE[step.tool]
}
