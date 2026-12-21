/** A header from a plain header object, whatever case it is written in; '' for none. */
export function headerOf(headers: Record<string, string>, name: string): string {
  return Object.entries(headers).find(([key]) => key.toLowerCase() === name)?.[1] ?? ''
}
