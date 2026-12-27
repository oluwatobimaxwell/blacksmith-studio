import { ListTodo, MessageSquareCode } from 'lucide-react'
import { Box } from '@chakra-ui/react'
import { artifactMark } from '@blacksmith/common/docs-screen'
import type { AddTabPicks } from '../../../hooks/use-add-tab-picks'
import { LauncherMenuRow } from './launcher-menu-row'

/** The artifacts worth going back to, a plain chat's code chats, then the project's recent sprints, as one list of
 *  lines, each marked by what it is; `onPicked` after one opens. */
export function LauncherRecentList({ picks, onPicked }: { picks: AddTabPicks; onPicked?: () => void }) {
  const opened = (onOpen: () => void) => () => {
    onOpen()
    onPicked?.()
  }
  return (
    <>
      {picks.artifacts.map((each) => {
        const mark = artifactMark(each.format)
        return (
          <LauncherMenuRow
            key={each.key}
            icon={<Box as={mark.icon} boxSize="15px" color={mark.color} />}
            label={each.title}
            onClick={opened(each.onOpen)}
          />
        )
      })}
      {picks.codeChats.map((chat) => (
        <LauncherMenuRow
          key={chat.id}
          icon={<MessageSquareCode size={15} />}
          label={chat.title}
          onClick={opened(chat.onOpen)}
        />
      ))}
      {picks.sprints.map((sprint) => (
        <LauncherMenuRow
          key={sprint.id}
          icon={<ListTodo size={15} />}
          label={sprint.title}
          onClick={opened(sprint.onOpen)}
        />
      ))}
    </>
  )
}
