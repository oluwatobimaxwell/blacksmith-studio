/** A sentence's first letter made small, for it to read mid-line: "By Ada" as "by Ada". */
export function lowerFirst(text: string): string {
  return text.charAt(0).toLowerCase() + text.slice(1)
}
