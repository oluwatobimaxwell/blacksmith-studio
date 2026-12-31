import type { AppScreenError } from '@blacksmith/apps-sdk/protocol'

/** What the agent is asked when a screen hit an error: the error as the screen threw it, and to find why and fix it. */
export function crashFixRequest(error: AppScreenError): string {
  const thrown = error.stack || error.message
  return `its screen hit this error:\n\n\`\`\`\n${thrown}\n\`\`\`\n\nFind the cause and fix it.`
}
