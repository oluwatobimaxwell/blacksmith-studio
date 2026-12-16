/** What was typed, as UTF-8 in base64, the way the terminal's socket carries it. */
export function encodeTerminalInput(text: string): string {
  let binary = ''
  for (const byte of new TextEncoder().encode(text)) binary += String.fromCharCode(byte)
  return btoa(binary)
}

/** What the shell printed, from base64 back to its bytes, for the terminal to draw. */
export function decodeTerminalOutput(data: string): Uint8Array {
  return Uint8Array.from(atob(data), (char) => char.charCodeAt(0))
}
