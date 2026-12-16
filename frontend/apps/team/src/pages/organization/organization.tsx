import { Button, ConfirmModal, Flex, Page, PageHeader, Skeleton } from '@blacksmith/ui-kit'
import { Plus } from 'lucide-react'
import { useAuth } from '@blacksmith/auth'
import { InviteMemberModal, OrgMemberList } from '@blacksmith/common'
import { CreateOrgCard } from './components/create-org-card'
import { useOrganizationPage } from './hooks/use-organization-page'

const DESCRIPTION =
  'Your team. Invite people here once — then assign them to any of ' + "your projects from that project's settings."

export default function OrganizationPage() {
  const { user } = useAuth()
  const page = useOrganizationPage()

  return (
    <Page
      header={
        <PageHeader
          eyebrow="Team"
          title={page.organization?.name ?? 'Organisation'}
          description={DESCRIPTION}
          actions={
            page.organization && (
              <Button variant="primary" leftIcon={<Plus size={14} aria-hidden />} onClick={page.inviteModal.onOpen}>
                Invite member
              </Button>
            )
          }
        />
      }
    >
      {page.isLoadingOrg ? (
        <Flex direction="column" gap="md">
          <Skeleton height="72px" borderRadius="lg" />
          <Skeleton height="72px" borderRadius="lg" />
        </Flex>
      ) : !page.organization ? (
        <CreateOrgCard
          onCreate={page.onCreateOrg}
          isCreating={page.isCreatingOrg}
          defaultBillingEmail={user?.email ?? ''}
        />
      ) : (
        <OrgMemberList
          members={page.members}
          isLoading={page.isLoadingMembers}
          errorMessage={page.membersError}
          canManage
          onRevoke={page.requestRevoke}
          onResend={page.onResend}
        />
      )}

      <InviteMemberModal
        isOpen={page.inviteModal.isOpen}
        onClose={page.inviteModal.onClose}
        onInvite={page.onInvite}
        isSubmitting={page.isInviting}
      />
      <ConfirmModal
        isOpen={page.confirmRevoke.isOpen}
        onClose={page.confirmRevoke.onClose}
        onConfirm={page.onConfirmRevoke}
        isLoading={page.isRevoking}
        title={page.pendingRevoke?.status === 'invited' ? 'Revoke this invite?' : 'Remove this member?'}
        description={
          page.pendingRevoke?.status === 'invited'
            ? 'The invite link stops working immediately.'
            : 'They lose access to your organisation and its projects. Project history is kept.'
        }
        confirmLabel={page.pendingRevoke?.status === 'invited' ? 'Revoke invite' : 'Remove member'}
      />
    </Page>
  )
}
