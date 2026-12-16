import { ListTodo, MessageSquareCode } from 'lucide-react'
import { Box, HStack } from '@chakra-ui/react'
import { SprintStatusEnum } from '@blacksmith/api'
import { artifactMark } from '@blacksmith/common/docs-screen'
import { formatRelativeTime } from '@blacksmith/common/utils'
import type { AddTabPicks } from '../../../hooks/use-add-tab-picks'
import { LauncherKind as Kind } from './launcher-kind'
import { LauncherRecentRow } from './launcher-recent-row'
import { TypeTile } from './type-tile'

/** The artifacts worth going back to, a plain chat's code chats, then the project's recent sprints, as one list to pick up again, each saying what it is;
 *  `onPicked` after one opens. */
export function LauncherRecentList({ picks, onPicked }: { picks: AddTabPicks; onPicked?: () => void }) {
  return (
    <Box>
      {picks.artifacts.map((each) => {
        const mark = artifactMark(each.format)
        return (
          <LauncherRecentRow
            key={each.key}
            tile={
              <TypeTile color={mark.color} size={26}>
                <Box as={mark.icon} boxSize="14px" />
              </TypeTile>
            }
            title={each.title}
            kind={<Kind>{mark.label}</Kind>}
            onOpen={() => {
              each.onOpen()
              onPicked?.()
            }}
          />
        )
      })}
      {picks.codeChats.map((chat) => (
        <LauncherRecentRow
          key={chat.id}
          tile={
            <TypeTile color="ink.muted" size={26}>
              <MessageSquareCode size={14} />
            </TypeTile>
          }
          title={chat.title}
          kind={<Kind>{`Code chat · ${formatRelativeTime(chat.startedAt)}`}</Kind>}
          onOpen={() => {
            chat.onOpen()
            onPicked?.()
          }}
        />
      ))}
      {picks.sprints.map((sprint) => (
        <LauncherRecentRow
          key={sprint.id}
          tile={
            <TypeTile color="ink.muted" size={26}>
              <ListTodo size={14} />
            </TypeTile>
          }
          title={sprint.title}
          kind={
            <HStack spacing="xs">
              {sprint.status === SprintStatusEnum.ACTIVE && <Box boxSize="6px" borderRadius="full" bg="success" />}
              <Kind>{sprint.code || 'Sprint'}</Kind>
            </HStack>
          }
          onOpen={() => {
            sprint.onOpen()
            onPicked?.()
          }}
        />
      ))}
    </Box>
  )
}
