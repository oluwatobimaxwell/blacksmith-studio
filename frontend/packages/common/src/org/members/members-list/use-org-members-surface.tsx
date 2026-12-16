import { type ReactNode } from 'react'
import { ActionMenu, Button, useDisclosure, type ActionMenuItem } from '@blacksmith/ui-kit'
import { ChevronDown, Plus, Upload, UserPlus, Users } from 'lucide-react'
import type { Enrollment } from '@blacksmith/api'
import { usePlanNeededGuard } from '../../../billing/plan-needed'
import { OrgMemberBulkInviteModal } from './org-member-bulk-invite-modal'
import type { InviteRoleOption } from './invite-role-option'
import { OrgMemberInviteModal } from './org-member-invite-modal'
import { OrgMembersList } from './org-members-list'

export interface UseOrgMembersSurfaceOptions {
  /** Optional row click — usually navigates to a member-detail page.
   *  When omitted, the row is a static card (action menu still fires). */
  onRowClick?: (member: Enrollment) => void
  /** The roles an invite may give, first the default; none for a workspace without roles. */
  inviteRoles?: readonly InviteRoleOption[]
  /** More ways to manage the members, after the invites; the menu is then called Manage rather than Invite. */
  moreItems?: ActionMenuItem[]
}

export interface OrgMembersSurface {
  /** "Invite" action menu, or "Manage" when it holds more than invites — meant for a page-level actions slot. */
  inviteButton: ReactNode
  /** List body: members, per-row actions, empty state, both invite modals. */
  body: ReactNode
  /** Both invite dialogs on their own, for a surface that brings its
   *  own list and only wants the button to have somewhere to lead. */
  modals: ReactNode
  /** Opens the single-email dialog — for an empty state that offers
   *  the first invite. */
  openInvite: () => void
}

/**
 * Composes the shared members surface — the list body plus a
 * single "Invite" ActionMenu (single-email + CSV) — around one
 * shared pair of modal disclosures. Callers drop `inviteButton`
 * into their page-header actions slot and render `body` in the
 * page content.
 */
export function useOrgMembersSurface(
  orgId: string,
  { onRowClick, inviteRoles, moreItems }: UseOrgMembersSurfaceOptions = {},
): OrgMembersSurface {
  const inviteModal = useDisclosure()
  const bulkModal = useDisclosure()
  // An ended trial or an overdue payment is said on the click, not
  // after the invite form is filled in and refused.
  const plan = usePlanNeededGuard(orgId, 'invite people')
  const openInvite = plan.guard(inviteModal.onOpen)
  const openBulk = plan.guard(bulkModal.onOpen)

  const items: ActionMenuItem[] = [
    {
      icon: <Plus size={14} aria-hidden />,
      label: 'Invite a member',
      onClick: openInvite,
    },
    {
      icon: <Upload size={14} aria-hidden />,
      label: 'Invite from CSV',
      onClick: openBulk,
    },
    ...(moreItems?.length ? [{ divider: true as const }, ...moreItems] : []),
  ]

  const inviteButton = (
    <ActionMenu
      placement="bottom-end"
      trigger={
        <Button
          variant="subtle"
          leftIcon={moreItems?.length ? <Users size={14} aria-hidden /> : <UserPlus size={14} aria-hidden />}
          rightIcon={<ChevronDown size={14} aria-hidden />}
        >
          {moreItems?.length ? 'Manage' : 'Invite'}
        </Button>
      }
      items={items}
      listProps={{ minW: '220px' }}
    />
  )

  const modals = (
    <>
      <OrgMemberInviteModal
        isOpen={inviteModal.isOpen}
        onClose={inviteModal.onClose}
        orgId={orgId}
        roles={inviteRoles}
      />
      <OrgMemberBulkInviteModal isOpen={bulkModal.isOpen} onClose={bulkModal.onClose} orgId={orgId} />
      {plan.dialog}
    </>
  )

  const body = (
    <>
      <OrgMembersList orgId={orgId} onInviteEmpty={openInvite} onBulkInviteEmpty={openBulk} onRowClick={onRowClick} />
      {modals}
    </>
  )

  return { inviteButton, body, modals, openInvite }
}
