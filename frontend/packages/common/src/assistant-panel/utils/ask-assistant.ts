/** The way into the assistant, named for them once they have loaded. */
export function askAssistant(name?: string): string {
  return name ? `Ask ${name}` : 'Ask AI'
}
