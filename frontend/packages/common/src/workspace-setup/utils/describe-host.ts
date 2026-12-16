/** "team.blacksmithexp.dev" for its full address, or the address as given when it does not parse. */
export function describeHost(url: string): string {
  try {
    return new URL(url).host
  } catch {
    return url
  }
}
