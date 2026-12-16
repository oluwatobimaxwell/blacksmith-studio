import { createContext } from 'react'

/** The id of an artifact a chat message names, read from where it opens, so the chat can show the artifact's type on
 *  its card; an app that gives none leaves the cards as docs. */
export const MessageDocIdContext = createContext<(doc: { to?: string }) => string>(() => '')
