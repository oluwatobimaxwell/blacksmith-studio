/** The path, under `ui/`, of the built script a page loads. */
export function scriptSrcOf(html: string): string {
  return /src="\.\/([^"]+\.js)"/.exec(html)?.[1] ?? ''
}
