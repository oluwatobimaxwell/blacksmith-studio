import { createContext } from 'react'

/** The tickets on the open Flow board done with their stage while the next one is full. Empty off a Flow board. */
export const FlowRoomContext = createContext<ReadonlySet<string>>(new Set())
