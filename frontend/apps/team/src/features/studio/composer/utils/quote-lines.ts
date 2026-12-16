/** Text as a markdown quote, line by line, blank lines kept inside it. */
export function quoteLines(text: string): string[] {
  const said = text.trim()
  return said ? said.split('\n').map((line) => (line ? `> ${line}` : '>')) : []
}
