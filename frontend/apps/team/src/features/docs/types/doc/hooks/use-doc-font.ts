import { useState } from 'react'
import type { DocumentFontEnum, ProjectDocument } from '@blacksmith/api'
import { useUpdateProjectDoc } from '@blacksmith/common/queries/project-docs'
import { useToast } from '@blacksmith/ui-kit'

/** The typeface a doc is read in: changed at once on screen, and saved for everyone. */
export function useDocFont(doc: ProjectDocument) {
  const toast = useToast()
  const update = useUpdateProjectDoc()
  const [picked, setPicked] = useState<DocumentFontEnum | null>(null)
  const setFont = (font: DocumentFontEnum) => {
    setPicked(font)
    update.mutate(
      { docId: doc.id, font },
      {
        onError: () => toast({ intent: 'danger', title: "Couldn't change the font" }),
        onSettled: () => setPicked(null),
      },
    )
  }
  return { font: picked ?? doc.font ?? 'sans', setFont }
}
