/** Whether something written at `writtenAt` came after the document was last saved, both on the server's clock. */
export function isNewerThanSave(writtenAt: string, savedAt: string): boolean {
  return Date.parse(writtenAt) > Date.parse(savedAt)
}
