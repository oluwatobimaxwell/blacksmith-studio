import type { RouteObject } from 'react-router-dom'
import { Path } from '@/router/paths'
import { ticketChatLoader } from './utils/ticket-chat-loader'

/** A ticket's own address and its old studio ones, each going on to the chat the ticket is worked in. */
export const taskStudioRoutes: RouteObject[] = [Path.TaskDetail, Path.TaskStudio, Path.TaskStudioView].map((path) => ({
  path,
  loader: ticketChatLoader,
}))
