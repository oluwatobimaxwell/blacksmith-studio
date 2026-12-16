import { ServerCommandStateEnum, type ServerCommand } from '@blacksmith/api'
import type { ChannelMessage } from '@blacksmith/common/realtime'
import type { ServerCommandEvent } from '../types'
import { liveByStage } from './live-by-stage'

/** How far along a command is. */
const STAGE: Record<ServerCommand['state'], number> = {
  [ServerCommandStateEnum.WAITING]: 0,
  [ServerCommandStateEnum.RUNNING]: 1,
  [ServerCommandStateEnum.DECLINED]: 2,
  [ServerCommandStateEnum.EXPIRED]: 2,
  [ServerCommandStateEnum.SUCCEEDED]: 2,
  [ServerCommandStateEnum.FAILED]: 2,
}

/** The chat's commands, newest first, with each change the socket sent. */
export function liveServerCommands(
  fetched: readonly ServerCommand[],
  messages: readonly ChannelMessage<ServerCommandEvent>[],
): readonly ServerCommand[] {
  return liveByStage(
    fetched,
    messages.map(({ data }) => data.command),
    (each) => STAGE[each.state],
  )
}
