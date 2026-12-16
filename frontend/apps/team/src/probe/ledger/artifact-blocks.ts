/** A doc's block as the editor keeps it, with an id of its own so a comment can point at it. Only the kinds the
 *  probe's docs use; the editor fills in every other property. */
export interface ProbeBlock {
  id: string
  type: 'heading' | 'paragraph' | 'bulletListItem'
  props?: { level: 2 }
  content: { type: 'text'; text: string; styles: Record<string, true> }[]
  children: []
}

/** A block of one run of plain text. */
export function textBlock(id: string, type: ProbeBlock['type'], text: string): ProbeBlock {
  return {
    id,
    type,
    ...(type === 'heading' ? { props: { level: 2 as const } } : {}),
    content: [{ type: 'text', text, styles: {} }],
    children: [],
  }
}
