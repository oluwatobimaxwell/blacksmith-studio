import { createContext, useContext } from 'react'
import type { CodeComments } from '../../hooks/use-code-comments'

/** Commenting on the code from the studio's pages; null where the reader cannot chat. */
export const CodeCommentsContext = createContext<CodeComments | null>(null)

export const useCodeCommentsContext = () => useContext(CodeCommentsContext)
