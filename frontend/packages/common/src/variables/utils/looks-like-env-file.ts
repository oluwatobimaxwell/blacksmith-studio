/** Whether pasted text is a `.env` file rather than one name: two or more `KEY=value` lines. */
export function looksLikeEnvFile(text: string): boolean {
  const assignments = text.split(/\r?\n/).filter((line) => /^\s*(export\s+)?[A-Za-z_][A-Za-z0-9_]*\s*=/.test(line))
  return assignments.length >= 2
}
