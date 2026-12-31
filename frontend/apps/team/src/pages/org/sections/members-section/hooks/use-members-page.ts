import { useCallback, useMemo } from 'react'
import { useLocation } from 'react-router-dom'
import { useMembersWork, useMemberSummary, useOrgCapabilities, type MemberState } from '@/api/hooks/organizations'
import { useDisciplines } from '@/api/hooks/disciplines'
import { Path } from '@/router/paths'
import { useBuildPath } from '@/shared/hooks/use-build-path'
import { useDisclosure } from '@blacksmith/ui-kit'
import { useCurrentWorkspace } from '@/shared/hooks'
import { usePagedSearch } from '@/shared/hooks/use-paged-search'
import { pagedResult } from '@/shared/utils/paged-result'
import { roleChoices } from '../../../utils/team-roles'
import { disciplineLabels } from '../../../utils/discipline-labels'
import { manageDisciplinesItem, memberTabs, membersEmptyCopy } from '../utils'

const PAGE_SIZE = 20
/** The window the week's numbers cover. */
const DAYS = 7

/** The Members page: a page of the members in one slice, searched by name or email, each with their work and what
 *  they do; how many each slice holds; where a member opens; and whether its disciplines may be managed from here. */
export function useMembersPage(orgId: string) {
  const location = useLocation()
  const p = useBuildPath()
  const list = usePagedSearch<MemberState>('show', 'all')
  const result = pagedResult(
    useMembersWork(orgId, { state: list.tab, search: list.term, page: list.page, pageSize: PAGE_SIZE, days: DAYS }),
  )
  const summary = useMemberSummary(orgId, { days: DAYS })
  const { workspace } = useCurrentWorkspace()
  const disciplineList = useDisciplines(orgId)
  const { canManageOrgSettings } = useOrgCapabilities(orgId)
  const disciplinesDrawer = useDisclosure()

  return {
    ...list,
    ...result,
    pageSize: PAGE_SIZE,
    tabs: memberTabs({
      all: summary.summary?.members ?? 0,
      attention: summary.summary?.attention ?? 0,
      working: summary.summary?.working ?? 0,
    }),
    empty: membersEmptyCopy(list.tab, list.term),
    /** Nobody in the workspace at all: the page is its empty state alone. */
    isPageEmpty: !summary.isLoading && (summary.summary?.members ?? 0) === 0,
    /** The empty list offers an invite only where nobody is filtered out. */
    offersInvite: list.tab === 'all' && !list.term,
    /** The roles an invite from this person may give. */
    inviteRoles: roleChoices(workspace?.role),
    /** The disciplines by key, to say what each member does. */
    disciplineLabels: useMemo(() => disciplineLabels(disciplineList.data), [disciplineList.data]),
    /** The disciplines drawer, open beside the list. */
    disciplinesDrawer,
    /** The header menu's items past the invites: managing disciplines, for whoever runs the workspace's settings. */
    moreItems: useMemo(
      () => (canManageOrgSettings ? [manageDisciplinesItem(disciplinesDrawer.onOpen)] : undefined),
      [canManageOrgSettings, disciplinesDrawer.onOpen],
    ),
    memberHref: useCallback((memberId: string) => p.build(Path.OrgMemberDetail, { memberId }), [p]),
    /** A member opens over this list, so closing them comes back here. */
    linkState: useMemo(() => ({ backgroundLocation: location }), [location]),
  }
}
