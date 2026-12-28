import type { RouteObject } from 'react-router-dom'
import { Path } from '@/router/paths'
import { ticketAddressLoader } from './utils/ticket-address-loader'
import { ticketChatLoader } from './utils/ticket-chat-loader'

/** A ticket's old address, opening it in the drawer, and its studio ones, going on to the chat it is worked in. */
export const taskStudioRoutes: RouteObject[] = [
  { path: Path.TaskDetail, loader: ticketAddressLoader },
  ...[Path.TaskStudio, Path.TaskStudioView].map((path) => ({ path, loader: ticketChatLoader })),
]
