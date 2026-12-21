import { parseStepRecord, stepText } from './step-record'

/** The kind of a step on a Studio app: drawn on the app's card. */
export const APP_STEP_KIND = 'app'

/** Making an app, opening its tab, offering Publish, and any step in its folder. */
export const APP_STEP_TOOLS = ['start_app', 'open_app', 'offer_publish', 'work'] as const
export type AppStepTool = (typeof APP_STEP_TOOLS)[number]

/** A step on one of the chat's Studio apps, as its call carried it. */
export interface AppStep {
  tool: AppStepTool
  /** The app's manifest id. */
  id: string
  /** The name it was made with; '' for any other step. */
  name: string
  /** What a step in its folder did, as a step's line reads; '' for making or opening it. */
  line: string
}

/** The step kept on an `app` step, or null when the line is not one. */
export function parseAppStep(line: string): AppStep | null {
  const called = parseStepRecord(line)
  const tool = APP_STEP_TOOLS.find((each) => each === called?.tool)
  const id = stepText(called?.id)
  return tool && id ? { tool, id, name: stepText(called?.name), line: stepText(called?.line) } : null
}

/** What it did, in a few words, for a line of the activity log. A call is kept before it answers, so making or
 *  opening an app reads as tried, never as done. */
export function appStepText(step: AppStep): string {
  if (step.tool === 'start_app') return `Making the app ${step.name || step.id}`
  if (step.tool === 'open_app') return `Opening ${step.id}`
  if (step.tool === 'offer_publish') return `Offering to publish ${step.id}`
  return step.line
}
