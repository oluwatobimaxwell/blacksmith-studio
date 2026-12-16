import { useLocalStorage } from '@blacksmith/ui-kit'
import { referenceKey, type CodeReference } from '../utils/code-references'

const NONE: CodeReference[] = []

/** The code the next message points at, kept with the draft so a reload keeps both. Pointing at the same thing again
 *  replaces it, so lines commented on twice keep the latest words. */
export function useCodeReferences(taskId: string) {
  const [references, setReferences] = useLocalStorage<CodeReference[]>(`studio:${taskId}:references`, NONE)
  return {
    references,
    addReference: (reference: CodeReference) =>
      setReferences((was) => [...was.filter((each) => referenceKey(each) !== referenceKey(reference)), reference]),
    removeReference: (key: string) => setReferences((was) => was.filter((each) => referenceKey(each) !== key)),
    clearReferences: () => setReferences(NONE),
  }
}
