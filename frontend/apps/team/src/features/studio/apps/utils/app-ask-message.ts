/** What is sent to the chat's agent when the person asks for a change from an app's tab: the app named, so the agent
 *  knows which folder it is about. */
export function appAskMessage(app: { name: string; key: string }, request: string): string {
  return `In the app ${app.name} (\`${app.key}\`): ${request}`
}
