import { createContext, useContext } from 'react'
import { NO_FILES, type BoardFiles } from './board-files'

export const BoardFilesContext = createContext<BoardFiles>(NO_FILES)

/** The open board's pictures: their links, and adding new ones. */
export const useBoardFiles = () => useContext(BoardFilesContext)
