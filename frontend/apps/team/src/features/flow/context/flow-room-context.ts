import { createContext } from 'react'
import { NO_FLOW_ROOM, type FlowRoom } from '../utils/flow-room'

/** Where the project's tickets wait for room (`FlowRoomProvider`). Nothing off Flow. */
export const FlowRoomContext = createContext<FlowRoom>(NO_FLOW_ROOM)
