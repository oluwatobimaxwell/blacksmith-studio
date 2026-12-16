import { Outlet } from 'react-router-dom'
import { Users } from 'lucide-react'
import { Button, Flex, SettingsSectionPage } from '@blacksmith/ui-kit'
import { useOrgMembersSurface } from '@blacksmith/common'
import { PageEmpty } from '@blacksmith/common/page-empty'
import { ListToolbar } from '@/shared/components/list-toolbar'
import { PagedRecordList } from '@/shared/components/paged-record-list'
import { useOrgContext } from '../../components/org-context'
import { DisciplinesDrawer } from './disciplines'
import { MemberWorkRow } from './components/member-work-row'
import { useMembersPage } from './hooks/use-members-page'

/**
 * Everybody in the workspace, their role, their discipline and what they are working on, in its settings: who needs someone first, then
 * the rest, each with the task they are on, what they do, where, and their week. A member opens over this list, and
 * the disciplines people pick open in a drawer beside it.
 */
export default function MembersSection() {
  const { workspaceId } = useOrgContext()
  const page = useMembersPage(workspaceId)
  const surface = useOrgMembersSurface(workspaceId, { inviteRoles: page.inviteRoles, moreItems: page.moreItems })
  const invite = (
    <Button variant="primary" onClick={surface.openInvite}>
      Invite a member
    </Button>
  )

  if (page.isPageEmpty) {
    return (
      <SettingsSectionPage title="Members" actions={page.moreItems && surface.inviteButton}>
        <PageEmpty isFramed icon={<Users />} {...page.empty} action={invite} />
        {surface.modals}
        <DisciplinesDrawer
          workspaceId={workspaceId}
          isOpen={page.disciplinesDrawer.isOpen}
          onClose={page.disciplinesDrawer.onClose}
        />
      </SettingsSectionPage>
    )
  }

  return (
    <SettingsSectionPage
      title="Members"
      description="Everyone in this workspace, their role, their discipline, and what they are working on."
      actions={surface.inviteButton}
    >
      <Flex direction="column" gap="md">
        <ListToolbar
          options={page.tabs}
          value={page.tab}
          onChange={page.setTab}
          ariaLabel="Which members to show"
          search={page.search}
          onSearchChange={page.setSearch}
          placeholder="Search members"
        />
        <PagedRecordList
          items={page.items}
          getItemKey={(member) => member.member_id}
          renderItem={(member) => (
            <MemberWorkRow
              member={member}
              href={page.memberHref(member.member_id)}
              linkState={page.linkState}
              disciplineLabels={page.disciplineLabels}
            />
          )}
          isLoading={page.isLoading}
          errorMessage={page.errorMessage}
          errorTitle="Couldn't load the members"
          page={page.page}
          pageCount={page.pageCount}
          pageSize={page.pageSize}
          total={page.total}
          onPageChange={page.setPage}
          empty={{
            icon: <Users />,
            ...page.empty,
            action: page.offersInvite ? invite : undefined,
          }}
        />
      </Flex>
      {surface.modals}
      <DisciplinesDrawer
        workspaceId={workspaceId}
        isOpen={page.disciplinesDrawer.isOpen}
        onClose={page.disciplinesDrawer.onClose}
      />
      {/* The open member, as a modal over this list. */}
      <Outlet />
    </SettingsSectionPage>
  )
}
