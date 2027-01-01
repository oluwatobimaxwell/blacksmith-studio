/** What archiving says: what it does, and who may. */
export function archiveCopy(name: string): { description: string; hint: string } {
  return {
    description: `Hides ${name} and locks everyone out. Its members, invoices and history are kept.`,
    hint: 'Only the owner can do this. Undoing it takes support.',
  }
}
