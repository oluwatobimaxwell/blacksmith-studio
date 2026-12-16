/** Whether a drag is carrying files from the desktop. */
export const carriesFiles = (types: readonly string[]) => types.includes('Files')
