import { useMarkdownValue, useDisclosure } from '@blacksmith/ui-kit'

/** A rich field in the document: its editor held to the caller's markdown, and the big editor it opens into. Both
 *  editors are held to the same value, so what is written in one is in the other. */
export function useDocumentRichField(value: string, onChange: (markdown: string) => void) {
  const editor = useMarkdownValue(value, onChange)
  const expanded = useDisclosure()
  return { editor, expanded }
}
