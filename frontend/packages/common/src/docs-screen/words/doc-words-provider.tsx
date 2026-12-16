import { createContext, useContext, type ReactNode } from 'react'
import { DOC_WORDS, type DocWords } from './doc-words'

const DocWordsContext = createContext<DocWords>(DOC_WORDS)

/** Declares, once at the app's root, what its copy calls the project's docs. `words` must not change between renders. */
export function DocWordsProvider({ words, children }: { words: DocWords; children: ReactNode }) {
  return <DocWordsContext.Provider value={words}>{children}</DocWordsContext.Provider>
}

/** What this app calls the project's docs; doc and document with no provider. */
export const useDocWords = (): DocWords => useContext(DocWordsContext)
