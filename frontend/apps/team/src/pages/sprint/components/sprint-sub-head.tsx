import type { ReactNode } from 'react'
import { HStack, VStack } from '@chakra-ui/react'
import type { Sprint } from '@blacksmith/api'
import { RouteTabs } from '@blacksmith/common/route-tabs'
import { Flex, Heading, Text } from '@blacksmith/ui-kit'
import type { SprintWorkspace } from '../hooks'
import { boardTaskCount, sprintPageTabs } from '../utils'
import { BoardControls } from './board-controls'
import { SprintFacts } from './sprint-facts'

/** A sprint's head inside another page, under that page's own: its name and its one grey line, the sprint's menu at the
 *  end, then its tasks or its dashboard as tabs with the board's filters on their row. */
export function SprintSubHead({ sprint, ws, menu }: { sprint: Sprint; ws: SprintWorkspace; menu: ReactNode }) {
  return (
    <VStack align="stretch" spacing="md">
      <Flex align="flex-start" justify="space-between" gap="md">
        <VStack align="stretch" spacing="2px" minW={0}>
          <Heading as="h2" fontSize="17px" fontWeight={500} letterSpacing="-0.01em" noOfLines={1}>
            {sprint.name}
          </Heading>
          <Text as="div" variant="muted" fontSize="14px">
            <SprintFacts sprint={sprint} />
          </Text>
        </VStack>
        {menu}
      </Flex>
      <Flex align="center" justify="space-between" gap="md" wrap="wrap">
        <RouteTabs
          tabs={sprintPageTabs(boardTaskCount(sprint.task_counts))}
          ariaLabel="Sprint view"
          active={ws.view}
          onChange={ws.setView}
          isInHead
        />
        {ws.view === 'tasks' && (
          <HStack spacing="xs">
            <BoardControls board={ws.board} layout={ws.layout} onLayoutChange={ws.setLayout} />
          </HStack>
        )}
      </Flex>
    </VStack>
  )
}
