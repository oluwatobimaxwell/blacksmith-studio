/** An address the way people read it: without the scheme. */
export function displayAddress(url: string): string {
  return url.replace(/^https?:\/\//, '')
}
