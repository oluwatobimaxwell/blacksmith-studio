/** How a figure stands: good, worth a look, or trouble. */
export type NoteTone = 'success' | 'warning' | 'danger'

/** A note in the colour of how it stands when that is trouble, else quiet: good says enough with its dot. */
export function toneNoteColor(tone: NoteTone | undefined): string {
  return tone === 'warning' || tone === 'danger' ? tone : 'ink.faint'
}
