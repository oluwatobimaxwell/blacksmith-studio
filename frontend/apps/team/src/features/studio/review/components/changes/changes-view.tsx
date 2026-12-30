import type { ReactNode } from 'react'
import { Layers } from 'lucide-react'
import { Box } from '@chakra-ui/react'
import { TreeRow } from '@blacksmith/common/codebase-explorer'
import type { Task } from '@blacksmith/api'
import { Flex, Skeleton } from '@blacksmith/ui-kit'
import { useChangesView } from '../../hooks/use-changes-view'
import { useQuickActionsRequestContext } from '../../../composer/components/quick-actions-request-context'
import type { StudioBranch } from '../../../utils/studio-branch'
import { useCodeCommentsContext } from '../../../code/components/code-comments/code-comments-context'
import { InnerPanelLayout } from '../../../screen/components/layout/inner-panel-layout'
import { StudioCode } from '../../../run/components/studio-code'
import { ChangedFilesList } from './changed-files-list'
import { ChangesEmpty } from './changes-empty'
import { CodeReviewCard } from './code-review-card'
import { TurnBanner } from './turn-banner'
import { TurnPicker } from './turn-picker'
import { ViewedProgress } from './viewed-progress'

interface Props {
  work: StudioBranch
  /** The ticket, whose code review shows at the foot of the files; none in a chat with no ticket. */
  task?: Task | null
  /** At the top of the files: the branch shown, when the chat works on more than one. */
  top?: ReactNode
}

/**
 * The change on a ticket's or a chat's branch: the whole branch, or what one turn pushed, picked at the top of the files down
 * the left with how many of them have been read; beside them every diff, or the one picked on its own, each with its
 * "Viewed" tick. A turn shown on its own can be undone. A ticket's code review stands at the foot of the files. With
 * nothing on the branch yet, asking for it to be built; both in the chat beside the page. A chat that works on more
 * than one branch picks the one shown at the top of the files.
 */
export function ChangesView({ work, task = null, top }: Props) {
  const teammateName = useCodeCommentsContext()?.teammate.name ?? null
  const view = useChangesView(work, teammateName ?? 'the agent')
  const actions = useQuickActionsRequestContext()
  const ask = (query: string) => actions?.open(query)
  if (view.isEmpty) {
    return (
      <Flex direction="column" flex={1} minH={0}>
        {top && (
          <Box px="md" pt="md" w="280px" maxW="full">
            {top}
          </Box>
        )}
        <ChangesEmpty teammateName={teammateName ?? 'The agent'} onBuild={() => ask('build')} />
      </Flex>
    )
  }
  const list = view.isLoading ? (
    <Skeleton h="15px" w="60%" m="sm" borderRadius="sm" />
  ) : (
    <>
      <TreeRow
        depth={0}
        onClick={() => view.show(null)}
        icon={<Box w="15px" />}
        secondaryIcon={<Layers size={15} aria-hidden />}
        label="All files"
        isActive={view.path === null}
      />
      <ChangedFilesList
        files={view.files}
        activePath={view.path}
        onOpenFile={view.show}
        isViewed={view.viewed.isViewed}
      />
    </>
  )
  return (
    <InnerPanelLayout
      list={
        <Flex direction="column" gap="sm" flex={1}>
          {top}
          {view.turns.length > 0 && <TurnPicker turns={view.turns} turn={view.turn} onPick={view.showTurn} />}
          <ViewedProgress count={view.viewed.count} total={view.viewed.total} />
          <Box>{list}</Box>
          {task && (
            <Box mt="auto" pt="md" px="xs">
              <CodeReviewCard task={task} onAsk={ask} />
            </Box>
          )}
        </Flex>
      }
      persistWidthKey="task-studio:changes-list-width"
    >
      <Flex direction="column" flex={1} minH={0} p="lg" gap="md">
        {view.turn && <TurnBanner turn={view.turn} undo={view.undo} teammateName={teammateName} />}
        <StudioCode work={work} onlyPath={view.path} push={view.turn?.id ?? null} viewed={view.viewed} />
      </Flex>
    </InnerPanelLayout>
  )
}
