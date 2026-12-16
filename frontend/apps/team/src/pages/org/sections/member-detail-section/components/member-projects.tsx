import { Box, Flex } from '@chakra-ui/react'
import { ConfirmModal, RecordList, Text } from '@blacksmith/ui-kit'
import type { MemberProjectAdding } from '../hooks/use-member-project-adding'
import type { MemberProjectDisciplines } from '../hooks/use-member-project-disciplines'
import type { MemberProjectsList } from '../hooks/use-member-projects-list'
import { AddToProjectMenu } from './add-to-project-menu'
import { MemberProjectDiscipline } from './member-project-discipline'
import { removeFromProjectCopy } from '../utils/remove-from-project-copy'
import { MemberProjectRow } from './member-project-row'

/** How many projects a page shows. */
const PAGE_SIZE = 5

/** The projects they are on, a page at a time, with their discipline on each, putting them on another, and a confirm
 *  before taking them off one. */
export function MemberProjects({
  list,
  disciplines,
  adding,
}: {
  list: MemberProjectsList
  disciplines: MemberProjectDisciplines
  adding: MemberProjectAdding
}) {
  return (
    <Box>
      <Flex align="center" justify="space-between" mb="sm" minH="28px">
        <Flex align="baseline" gap="sm">
          <Text variant="eyebrow" color="ink.muted">
            Projects
          </Text>
          {list.projects.length > 0 && (
            <Text fontSize="12px" color="ink.faint" sx={{ fontVariantNumeric: 'tabular-nums' }}>
              {list.projects.length}
            </Text>
          )}
        </Flex>
        {adding.canAdd && <AddToProjectMenu adding={adding} />}
      </Flex>
      <RecordList
        items={list.projects}
        isLoading={list.isLoading}
        skeletonRows={2}
        pageSize={PAGE_SIZE}
        paging="pages"
        getItemKey={(project) => project.project_id}
        renderItem={(project) => (
          <MemberProjectRow
            project={project}
            disciplineLabel={disciplines.labelOf(project)}
            discipline={<MemberProjectDiscipline project={project} disciplines={disciplines} />}
            isOpen={list.isExpanded(project.project_id)}
            onToggle={() => list.toggle(project.project_id)}
            onOpen={() => list.openProject(project.project_id)}
            onRemove={() => list.askToRemove(project)}
          />
        )}
        frameEmpty={false}
        emptyState={
          <Text variant="muted" fontSize="13px">
            Not on a project yet.
          </Text>
        }
      />
      <ConfirmModal
        isOpen={list.leaving !== null}
        onClose={list.cancelRemove}
        onConfirm={list.confirmRemove}
        isLoading={list.isRemoving}
        intent="danger"
        {...removeFromProjectCopy(list.leaving)}
        confirmLabel="Remove"
      />
    </Box>
  )
}
