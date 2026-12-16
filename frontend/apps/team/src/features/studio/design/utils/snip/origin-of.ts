/** The origin of an address, or '' when it is not one. */
export function originOf(address: string): string {
  try {
    return new URL(address).origin
  } catch {
    return ''
  }
}
