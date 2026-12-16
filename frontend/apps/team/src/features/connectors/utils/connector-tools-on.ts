import pluralize from 'pluralize'

/** How many of a connector's tools the agent may call: "2 of 5 tools on". */
export function connectorToolsOn(on: number, total: number): string {
  return `${on} of ${pluralize('tool', total, true)} on`
}
