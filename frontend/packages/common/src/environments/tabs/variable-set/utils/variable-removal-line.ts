/** Who stops getting a variable once it is removed: every environment for a shared one, else the set's own reader. */
export function variableRemovalLine(isShared: boolean, name: string): string {
  return `${isShared ? 'Every environment' : name} stops getting it from its next deploy.`
}
