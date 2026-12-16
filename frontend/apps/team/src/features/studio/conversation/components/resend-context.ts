import { createContext } from 'react'

/** Sends a message of the developer's again, as it was written; null where they cannot write to the chat. */
export const ResendContext = createContext<((body: string) => void) | null>(null)
