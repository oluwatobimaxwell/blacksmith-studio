import { createContext } from 'react'
import { NO_FLOW_ROOM, type FlowRoom } from '../utils/flow-room'

/** Where the open Flow board's tickets wait for room. Nothing off a Flow board. */
export const FlowRoomContext = createContext<FlowRoom>(NO_FLOW_ROOM)
