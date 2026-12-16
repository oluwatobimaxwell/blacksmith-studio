import { createContext, useContext } from 'react'
import type { DesignNotesToChat } from '../../hooks/use-design-notes-to-chat'

/** Passing design notes to the teammate's chat; null where the reader cannot chat. */
export const DesignNotesChatContext = createContext<DesignNotesToChat | null>(null)

export const useDesignNotesChat = () => useContext(DesignNotesChatContext)
