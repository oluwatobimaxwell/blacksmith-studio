/** What archiving says: what it does, and who may. */
export function archiveCopy(name: string): { description: string; hint: string } {
  return {
    description: `Hides ${name} from the workspace picker and locks its managers out. Members, invoices and history stay, for the record.`,
    hint: 'Only the owner can archive it, and undoing it takes support.',
  }
}
