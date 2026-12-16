/** A stored file's text, read straight from its signed link. */
export async function fetchText(url: string): Promise<string> {
  const response = await fetch(url)
  if (!response.ok) throw new Error('The file could not be read. Try it again.')
  return response.text()
}
